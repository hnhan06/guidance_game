import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { SEED_TOP_SERVER_PROFILES } from "@/database/top-server-seed";
import type {
  ClassBranchSlug,
  MlPowerOptimizationReport,
  PlayerLoadout,
  PowerAuditInput,
  SpendTier,
  TopServerProfile,
} from "@/database/types";
import { detectTierFromLevel, runMlPowerOptimization } from "@/extensions/ml-power-optimizer";
import { validateProfilePlausibility } from "@/extensions/outlier-gate";

/* ---------------------------------- Types --------------------------------- */

export interface TopServerFilters {
  classBranch?: ClassBranchSlug;
  serverTag?: string;
  spendTier?: SpendTier;
}

/** Row shape readable by clients (never includes the device hash). */
export interface TopServerDbRow {
  id: string;
  character_name: string;
  server_tag: string;
  class_branch: ClassBranchSlug;
  spend_tier: SpendTier;
  level: number;
  server_day: number;
  combat_power: number;
  stats: PowerAuditInput;
  loadout: PlayerLoadout;
  effective_dps_score: number;
  cp_efficiency_score: number;
  is_verified: boolean;
  updated_at: string;
}

/** Row written by the server only. */
export interface TopServerUpsertRow extends Omit<TopServerDbRow, "id"> {
  device_token_hash: string;
}

interface DbResult<T> {
  data: T | null;
  error: { message: string } | null;
}

/** Injectable persistence port so tests never touch a real database. */
export interface TopServerDbPort {
  listVerifiedProfiles(filters?: TopServerFilters): Promise<DbResult<TopServerDbRow[]>>;
  upsertProfile(
    row: TopServerUpsertRow,
    options: { onConflict: string }
  ): Promise<DbResult<TopServerDbRow>>;
}

export type CohortSource = "supabase_hybrid" | "seed_fallback";

export interface SubmitPayload {
  deviceToken: string;
  characterName: string;
  serverTag: string;
  input: PowerAuditInput;
}

export type SubmitResult =
  | {
      ok: true;
      profile: TopServerProfile;
      persistedToCloud: boolean;
      evaluation: MlPowerOptimizationReport;
    }
  | { ok: false; status: 400 | 422 | 429; errorsVi: string[] };

/* -------------------------------- Constants -------------------------------- */

const READ_COLUMNS =
  "id,character_name,server_tag,class_branch,spend_tier,level,server_day,combat_power,stats,loadout,effective_dps_score,cp_efficiency_score,is_verified,updated_at";
const UPSERT_CONFLICT = "device_token_hash,server_tag,class_branch";
const DEV_FALLBACK_SALT = "sxs-dev-only-salt";
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const COHORT_LIMIT = 500;

/* ------------------------------- Rate limiter ------------------------------ */

const writeLog = new Map<string, number[]>();

export function resetTopServerRateLimitForTests(): void {
  writeLog.clear();
}

function consumeRateLimit(clientIp: string, now = Date.now()): boolean {
  const recent = (writeLog.get(clientIp) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    writeLog.set(clientIp, recent);
    return false;
  }
  recent.push(now);
  writeLog.set(clientIp, recent);
  return true;
}

/* --------------------------------- Hashing --------------------------------- */

export function hashDeviceToken(
  deviceToken: string,
  salt: string = process.env.DEVICE_TOKEN_SALT || DEV_FALLBACK_SALT
): string {
  return createHash("sha256").update(`${salt}:${deviceToken}`).digest("hex");
}

/* ------------------------------ Supabase port ------------------------------ */

let cachedDefaultPort: { key: string; port: TopServerDbPort } | null = null;

function getDefaultPort(): TopServerDbPort | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) return null;

  const cacheKey = `${url}|${secretKey.length}`;
  if (cachedDefaultPort?.key === cacheKey) return cachedDefaultPort.port;

  const client = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const port: TopServerDbPort = {
    async listVerifiedProfiles(filters) {
      let query = client
        .from("public_leaderboard_profiles")
        .select(READ_COLUMNS)
        .eq("is_verified", true);
      if (filters?.classBranch) query = query.eq("class_branch", filters.classBranch);
      if (filters?.serverTag) query = query.eq("server_tag", filters.serverTag);
      if (filters?.spendTier) query = query.eq("spend_tier", filters.spendTier);
      const { data, error } = await query
        .order("effective_dps_score", { ascending: false })
        .limit(COHORT_LIMIT);
      return {
        data: (data as unknown as TopServerDbRow[] | null) ?? null,
        error: error ? { message: error.message } : null,
      };
    },
    async upsertProfile(row, options) {
      const { data, error } = await client
        .from("top_server_profiles")
        .upsert(row, { onConflict: options.onConflict })
        .select(READ_COLUMNS)
        .single();
      return {
        data: (data as unknown as TopServerDbRow | null) ?? null,
        error: error ? { message: error.message } : null,
      };
    },
  };

  cachedDefaultPort = { key: cacheKey, port };
  return port;
}

/* ------------------------------- Conversions ------------------------------- */

function rowToProfile(row: TopServerDbRow): TopServerProfile {
  return {
    id: row.id,
    characterName: row.character_name,
    serverTag: row.server_tag,
    classBranch: row.class_branch,
    spendTier: row.spend_tier,
    tier: detectTierFromLevel(row.level),
    level: row.level,
    serverDay: row.server_day,
    combatPower: Number(row.combat_power),
    stats: row.stats,
    loadout: row.loadout ?? { techniques: [], arcana: [] },
    effectiveDpsScore: row.effective_dps_score,
    cpEfficiencyScore: row.cp_efficiency_score,
    updatedAt: row.updated_at,
  };
}

function matchesFilters(profile: TopServerProfile, filters?: TopServerFilters): boolean {
  if (filters?.classBranch && profile.classBranch !== filters.classBranch) return false;
  if (filters?.serverTag && profile.serverTag !== filters.serverTag) return false;
  if (filters?.spendTier && profile.spendTier !== filters.spendTier) return false;
  return true;
}

/* --------------------------------- Cohort ---------------------------------- */

export async function listTopServerCohort(
  filters?: TopServerFilters,
  clientOverride?: TopServerDbPort
): Promise<{ profiles: TopServerProfile[]; source: CohortSource }> {
  const seed = SEED_TOP_SERVER_PROFILES.filter((p) => matchesFilters(p, filters));
  const port = clientOverride ?? getDefaultPort();
  if (!port) return { profiles: seed, source: "seed_fallback" };

  try {
    const { data, error } = await port.listVerifiedProfiles(filters);
    if (error || !data) return { profiles: seed, source: "seed_fallback" };
    const cloud = data.filter((r) => r.is_verified !== false).map(rowToProfile);
    return { profiles: [...seed, ...cloud], source: "supabase_hybrid" };
  } catch {
    return { profiles: seed, source: "seed_fallback" };
  }
}

/* --------------------------------- Submit ---------------------------------- */

export async function submitPlayerProfileToCohort(
  payload: SubmitPayload,
  clientIp: string,
  clientOverride?: TopServerDbPort
): Promise<SubmitResult> {
  if (!consumeRateLimit(clientIp)) {
    return {
      ok: false,
      status: 429,
      errorsVi: ["Bạn gửi hồ sơ quá nhiều lần. Vui lòng thử lại sau ít phút."],
    };
  }

  const token = typeof payload.deviceToken === "string" ? payload.deviceToken.trim() : "";
  if (token.length < 8 || token.length > 128) {
    return {
      ok: false,
      status: 400,
      errorsVi: ["Mã thiết bị ẩn danh không hợp lệ."],
    };
  }

  const port = clientOverride ?? getDefaultPort();
  const cohort = (await listTopServerCohort(undefined, port ?? undefined)).profiles;

  const characterName = typeof payload.characterName === "string" ? payload.characterName.trim() : "";
  const serverTag = typeof payload.serverTag === "string" ? payload.serverTag.trim() : "";

  const validation = validateProfilePlausibility(payload.input, characterName, serverTag, cohort);
  if (!validation.valid) {
    return { ok: false, status: 422, errorsVi: validation.errorsVi };
  }

  const input = payload.input;
  const evaluation = runMlPowerOptimization(input, cohort, { bossId: input.targetBossId });
  const nowIso = new Date().toISOString();
  const loadout: PlayerLoadout = input.equippedLoadout ?? { techniques: [], arcana: [] };

  const profile: TopServerProfile = {
    id: randomUUID(),
    characterName,
    serverTag,
    classBranch: input.classBranch,
    spendTier: input.budget,
    tier: detectTierFromLevel(input.level),
    level: input.level,
    serverDay: input.serverDay,
    combatPower: input.combatPower,
    stats: input,
    loadout,
    effectiveDpsScore: validation.computedEffectiveDps,
    cpEfficiencyScore: validation.computedCpEfficiency,
    updatedAt: nowIso,
  };

  let persistedToCloud = false;
  if (port) {
    try {
      const { data, error } = await port.upsertProfile(
        {
          device_token_hash: hashDeviceToken(token),
          character_name: characterName,
          server_tag: serverTag,
          class_branch: input.classBranch,
          spend_tier: input.budget,
          level: input.level,
          server_day: input.serverDay,
          combat_power: Math.round(input.combatPower),
          stats: input,
          loadout,
          effective_dps_score: validation.computedEffectiveDps,
          cp_efficiency_score: validation.computedCpEfficiency,
          is_verified: true,
          updated_at: nowIso,
        },
        { onConflict: UPSERT_CONFLICT }
      );
      if (!error && data) {
        persistedToCloud = true;
        profile.id = data.id;
      }
    } catch {
      persistedToCloud = false;
    }
  }

  return { ok: true, profile, persistedToCloud, evaluation };
}
