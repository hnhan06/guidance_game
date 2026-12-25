import { NextRequest, NextResponse } from "next/server";
import {
  listTopServerCohort,
  submitPlayerProfileToCohort,
  type TopServerFilters,
} from "@/backend/top-server-service";
import type { ClassBranchSlug, PlayerLoadout, PowerAuditInput, SpendTier } from "@/database/types";

const VALID_CLASSES = new Set<ClassBranchSlug>(["sorcerer", "sage", "duelist", "knight"]);
const VALID_TIERS = new Set<SpendTier>(["f2p", "light", "mid", "whale"]);

const REQUIRED_NUMBERS = [
  "level",
  "combatPower",
  "serverDay",
  "totalClassLevel",
  "t2ClassLevel",
  "playerSpd",
  "bossSpd",
  "critRatePct",
  "blockRatePct",
  "accuracyPct",
  "elementalMasteryPct",
  "stellatie",
  "skillTickets",
  "dawnium",
  "fateFruits",
  "petCrystals",
  "aurodrasilEnergy",
  "spareGearShards",
  "relicRollPct",
] as const;

const OPTIONAL_NUMBERS = [
  "atkFlat",
  "defFlat",
  "hpFlat",
  "critDmgPct",
  "critResPct",
  "blockDmgResPct",
  "buffDmgPct",
  "dmgResPct",
  "healBuffPct",
  "monsterDmgPct",
  "monsterDmgResPct",
  "effectHitFlat",
  "effectResFlat",
  "elementalMasteryFlat",
  "elementalResFlat",
  "physicalMasteryFlat",
  "physicalResFlat",
  "harmonyWind",
  "harmonyWater",
  "harmonyFire",
  "harmonyLight",
  "harmonyDark",
] as const;

function safeStr(val: unknown, maxLen: number): string {
  return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
}

function sanitizeSlugList(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim().slice(0, 80))
    .filter((v) => v.length > 0)
    .slice(0, 4);
}

function sanitizeLoadout(val: unknown): PlayerLoadout | undefined {
  if (!val || typeof val !== "object" || Array.isArray(val)) return undefined;
  const raw = val as Record<string, unknown>;
  const main = safeStr(raw.mainFantomonId, 60);
  return {
    techniques: sanitizeSlugList(raw.techniques),
    arcana: sanitizeSlugList(raw.arcana),
    ...(main ? { mainFantomonId: main } : {}),
  };
}

/**
 * Strict sanitizer: keeps negative numbers intact (so the plausibility gate can
 * reject them) and only drops non-finite / wrongly typed values.
 */
function sanitizeInput(raw: unknown): { input?: PowerAuditInput; errorsVi: string[] } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { errorsVi: ["Thiếu hồ sơ nhân vật (input)."] };
  }
  const b = raw as Record<string, unknown>;
  const errorsVi: string[] = [];

  if (typeof b.classBranch !== "string" || !VALID_CLASSES.has(b.classBranch as ClassBranchSlug)) {
    errorsVi.push("Hệ phái không hợp lệ.");
  }
  if (typeof b.budget !== "string" || !VALID_TIERS.has(b.budget as SpendTier)) {
    errorsVi.push("Mức nạp (budget) không hợp lệ.");
  }

  const numbers: Record<string, number> = {};
  for (const key of REQUIRED_NUMBERS) {
    const v = b[key];
    if (v === undefined) {
      if (key === "level" || key === "combatPower") errorsVi.push(`Thiếu chỉ số bắt buộc: ${key}.`);
      numbers[key] = 0;
    } else if (typeof v !== "number" || !Number.isFinite(v)) {
      errorsVi.push(`Chỉ số ${key} phải là số hợp lệ.`);
      numbers[key] = 0;
    } else {
      numbers[key] = v;
    }
  }
  for (const key of OPTIONAL_NUMBERS) {
    const v = b[key];
    if (v === undefined) continue;
    if (typeof v !== "number" || !Number.isFinite(v)) {
      errorsVi.push(`Chỉ số ${key} phải là số hợp lệ.`);
    } else {
      numbers[key] = v;
    }
  }

  if (errorsVi.length > 0) return { errorsVi };

  const loadout = sanitizeLoadout(b.equippedLoadout);
  const targetBossId = safeStr(b.targetBossId, 60);

  const input = {
    ...numbers,
    classBranch: b.classBranch as ClassBranchSlug,
    budget: b.budget as SpendTier,
    currentMap: safeStr(b.currentMap, 120),
    equipmentNote: safeStr(b.equipmentNote, 300),
    relicNote: safeStr(b.relicNote, 300),
    equippedSkillsNote: safeStr(b.equippedSkillsNote, 300),
    fantomonTeamNote: safeStr(b.fantomonTeamNote, 300),
    ...(loadout ? { equippedLoadout: loadout } : {}),
    ...(targetBossId ? { targetBossId } : {}),
  } as unknown as PowerAuditInput;

  return { input, errorsVi: [] };
}

function clientIpOf(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const filters: TopServerFilters = {};

  const classBranch = params.get("classBranch");
  if (classBranch && VALID_CLASSES.has(classBranch as ClassBranchSlug)) {
    filters.classBranch = classBranch as ClassBranchSlug;
  }
  const spendTier = params.get("spendTier");
  if (spendTier && VALID_TIERS.has(spendTier as SpendTier)) {
    filters.spendTier = spendTier as SpendTier;
  }
  const serverTag = params.get("serverTag");
  if (serverTag && /^S[1-9][0-9]{0,3}$/.test(serverTag)) {
    filters.serverTag = serverTag;
  }

  const { profiles, source } = await listTopServerCohort(filters);
  return NextResponse.json({ source, profiles }, { status: 200 });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Không thể đọc JSON từ yêu cầu." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  const sanitized = sanitizeInput(b.input);
  if (!sanitized.input) {
    return NextResponse.json(
      { error: "Hồ sơ nhân vật không hợp lệ.", errorsVi: sanitized.errorsVi },
      { status: 400 }
    );
  }

  const result = await submitPlayerProfileToCohort(
    {
      deviceToken: typeof b.deviceToken === "string" ? b.deviceToken : "",
      characterName: typeof b.characterName === "string" ? b.characterName : "",
      serverTag: typeof b.serverTag === "string" ? b.serverTag : "",
      input: sanitized.input,
    },
    clientIpOf(req)
  );

  if (!result.ok) {
    return NextResponse.json(
      { error: "Không thể lưu hồ sơ.", errorsVi: result.errorsVi },
      { status: result.status }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      profile: result.profile,
      persistedToCloud: result.persistedToCloud,
      evaluation: result.evaluation,
    },
    { status: 200 }
  );
}
