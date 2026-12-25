import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as aiAdvisorPost } from "@/app/api/ai-advisor/route";
import { POST as chatPost } from "@/app/api/chat/route";
import { GET as topServerGet, POST as topServerPostRoute } from "@/app/api/top-server/route";
import { runLocalPowerAudit } from "@/backend/audit-service";
import {
  hashDeviceToken,
  listTopServerCohort,
  resetTopServerRateLimitForTests,
  submitPlayerProfileToCohort,
  type TopServerDbPort,
  type TopServerDbRow,
  type TopServerUpsertRow,
} from "@/backend/top-server-service";
import type { PowerAuditInput } from "@/database/types";
import { validateProfilePlausibility } from "@/extensions/outlier-gate";

const validLv100Sorcerer: PowerAuditInput = {
  level: 100,
  combatPower: 2_350_000,
  serverDay: 44,
  classBranch: "sorcerer",
  budget: "whale",
  currentMap: "Aqualis XII",
  totalClassLevel: 76,
  t2ClassLevel: 25,
  atkFlat: 65_000,
  defFlat: 29_500,
  hpFlat: 680_000,
  playerSpd: 21_500,
  bossSpd: 14_200,
  critRatePct: 56,
  critDmgPct: 145,
  critResPct: 18,
  blockRatePct: 12,
  blockDmgResPct: 100,
  accuracyPct: 28,
  buffDmgPct: 16,
  dmgResPct: 14,
  healBuffPct: 0,
  monsterDmgPct: 18,
  monsterDmgResPct: 12,
  effectHitFlat: 1200,
  effectResFlat: 950,
  elementalMasteryFlat: 4500,
  elementalMasteryPct: 41,
  elementalResFlat: 2400,
  physicalMasteryFlat: 400,
  physicalResFlat: 2200,
  harmonyLight: 2600,
  harmonyWind: 650,
  harmonyWater: 500,
  harmonyFire: 480,
  harmonyDark: 420,
  equippedLoadout: {
    techniques: [
      "sam-set-than",
      "thuat-rong-nuoc",
      "lua-thien-thach",
      "con-gio-hoan-hy",
    ],
    arcana: [
      "thi-trien-tuc-thi",
      "bi-thuat-sam-set",
      "hao-quang-bat-on",
      "ma-luc-tuon-trao",
    ],
    mainFantomonId: "zeioletus",
  },
  stellatie: 0,
  skillTickets: 0,
  dawnium: 4200,
  fateFruits: 260,
  petCrystals: 80,
  aurodrasilEnergy: 3400,
  spareGearShards: 0,
  relicRollPct: 75,
};

function makeTopServerGet(query = ""): NextRequest {
  return new NextRequest(`http://localhost:3000/api/top-server${query}`, {
    method: "GET",
  });
}

function makeTopServerPost(body: unknown, ip = "203.0.113.10"): NextRequest {
  return new NextRequest("http://localhost:3000/api/top-server", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function topServerPost(body: unknown, ip?: string) {
  return topServerPostRoute(makeTopServerPost(body, ip));
}

function createFakeDbPort(): {
  port: TopServerDbPort;
  upserts: Array<{ row: TopServerUpsertRow; onConflict: string }>;
  storedRows: TopServerDbRow[];
} {
  const upserts: Array<{ row: TopServerUpsertRow; onConflict: string }> = [];
  const storedRows: TopServerDbRow[] = [];

  const port: TopServerDbPort = {
    async listVerifiedProfiles(filters) {
      const filtered = storedRows.filter((r) => {
        if (filters?.classBranch && r.class_branch !== filters.classBranch) return false;
        if (filters?.serverTag && r.server_tag !== filters.serverTag) return false;
        if (filters?.spendTier && r.spend_tier !== filters.spendTier) return false;
        return r.is_verified !== false;
      });
      return { data: filtered, error: null };
    },
    async upsertProfile(row, options) {
      upserts.push({ row, onConflict: options.onConflict });
      const dbRow: TopServerDbRow = {
        id: `cloud-${upserts.length}`,
        character_name: row.character_name,
        server_tag: row.server_tag,
        class_branch: row.class_branch,
        spend_tier: row.spend_tier,
        level: row.level,
        server_day: row.server_day,
        combat_power: row.combat_power,
        stats: row.stats,
        loadout: row.loadout,
        effective_dps_score: row.effective_dps_score,
        cp_efficiency_score: row.cp_efficiency_score,
        is_verified: row.is_verified,
        updated_at: row.updated_at,
      };
      const existingIdx = storedRows.findIndex(
        (r) =>
          r.server_tag === row.server_tag &&
          r.class_branch === row.class_branch &&
          r.character_name === row.character_name
      );
      if (existingIdx >= 0) {
        storedRows[existingIdx] = dbRow;
      } else {
        storedRows.push(dbRow);
      }
      return { data: dbRow, error: null };
    },
  };

  return { port, upserts, storedRows };
}

describe("Task 5 — Hybrid Supabase Top-Server API, RLS Migration & Seed Fallback", () => {
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origKey = process.env.SUPABASE_SECRET_KEY;
  const origSalt = process.env.DEVICE_TOKEN_SALT;

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;
    delete process.env.DEVICE_TOKEN_SALT;
    resetTopServerRateLimitForTests();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (origUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (origKey !== undefined) process.env.SUPABASE_SECRET_KEY = origKey;
    else delete process.env.SUPABASE_SECRET_KEY;
    if (origSalt !== undefined) process.env.DEVICE_TOKEN_SALT = origSalt;
    else delete process.env.DEVICE_TOKEN_SALT;
  });

  it("1. Review Focus #5: GET /api/top-server falls back to 80 calibrated seed profiles with source=seed_fallback and zero device_token_hash", async () => {
    const res = await topServerGet(makeTopServerGet());
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.source).toBe("seed_fallback");
    expect(json.profiles).toHaveLength(80);

    const serialized = JSON.stringify(json);
    expect(serialized).not.toContain("device_token_hash");
    expect(serialized).not.toContain("deviceTokenHash");

    const filteredRes = await topServerGet(
      makeTopServerGet("?classBranch=sorcerer&spendTier=whale")
    );
    expect(filteredRes.status).toBe(200);
    const filteredJson = await filteredRes.json();
    expect(filteredJson.source).toBe("seed_fallback");
    expect(filteredJson.profiles.length).toBeGreaterThan(0);
    expect(
      filteredJson.profiles.every(
        (p: { classBranch: string; spendTier: string }) =>
          p.classBranch === "sorcerer" && p.spendTier === "whale"
      )
    ).toBe(true);
  });

  it("2. Review Focus #2: POST /api/top-server rejects impossible troll stats with 422 Vietnamese errors and never calls DB upsert", async () => {
    const { port, upserts } = createFakeDbPort();

    const trollResult1 = await submitPlayerProfileToCohort(
      {
        deviceToken: "device-troll-1",
        characterName: "TrollLv20",
        serverTag: "S1",
        input: { ...validLv100Sorcerer, level: 20, combatPower: 99_000_000 },
      },
      "203.0.113.11",
      port
    );
    expect(trollResult1.ok).toBe(false);
    if (!trollResult1.ok) {
      expect(trollResult1.status).toBe(422);
      expect(trollResult1.errorsVi.length).toBeGreaterThan(0);
    }
    expect(upserts).toHaveLength(0);

    const trollRes = await topServerPost(
      {
        deviceToken: "device-troll-2",
        characterName: "CritHacker",
        serverTag: "S2",
        input: { ...validLv100Sorcerer, critRatePct: 250 },
      },
      "203.0.113.12"
    );
    expect(trollRes.status).toBe(422);
    const trollJson = await trollRes.json();
    expect(Array.isArray(trollJson.errorsVi)).toBe(true);
    expect(trollJson.errorsVi.some((e: string) => /Chí Mạng/i.test(e))).toBe(true);
  });

  it("3. Validates secondary combat fields (rejects negatives and enforces upper bounds like monsterDmgPct <= 250)", async () => {
    const negSecondary = validateProfilePlausibility(
      {
        ...validLv100Sorcerer,
        monsterDmgPct: -5,
        effectHitFlat: -10,
        elementalResFlat: -1,
      },
      "NegSecondary",
      "S5"
    );
    expect(negSecondary.valid).toBe(false);
    expect(negSecondary.errorsVi.length).toBeGreaterThanOrEqual(3);

    const overCapMonster = validateProfilePlausibility(
      { ...validLv100Sorcerer, monsterDmgPct: 300 },
      "OverMonster",
      "S5"
    );
    expect(overCapMonster.valid).toBe(false);
    expect(overCapMonster.errorsVi.some((e) => /Quái/i.test(e))).toBe(true);

    const overCapOtherSecondary = validateProfilePlausibility(
      {
        ...validLv100Sorcerer,
        monsterDmgResPct: 120,
        critResPct: 200,
        blockDmgResPct: 300,
        elementalResFlat: 999_999,
        physicalResFlat: 999_999,
        effectHitFlat: 999_999,
        effectResFlat: 999_999,
        elementalMasteryPct: 800,
      },
      "OverAllSec",
      "S5"
    );
    expect(overCapOtherSecondary.valid).toBe(false);
    expect(overCapOtherSecondary.errorsVi.length).toBeGreaterThanOrEqual(8);

    const negApiRes = await topServerPost(
      {
        deviceToken: "device-neg-sec",
        characterName: "NegMonster",
        serverTag: "S5",
        input: { ...validLv100Sorcerer, monsterDmgPct: -12 },
      },
      "203.0.113.13"
    );
    expect(negApiRes.status).toBe(422);
  });

  it("4. Valid submit hashes deviceToken via SHA-256, upserts on device_token_hash,server_tag,class_branch, returns evaluation, and merges in supabase_hybrid", async () => {
    process.env.DEVICE_TOKEN_SALT = "unit-test-salt-2026";
    const { port, upserts } = createFakeDbPort();

    const rawToken = "client-uuid-abc-999";
    const expectedHash = createHash("sha256")
      .update(`unit-test-salt-2026:${rawToken}`)
      .digest("hex");

    expect(hashDeviceToken(rawToken)).toBe(expectedHash);

    const res = await submitPlayerProfileToCohort(
      {
        deviceToken: rawToken,
        characterName: "QuangLôiTop1",
        serverTag: "S15",
        input: validLv100Sorcerer,
      },
      "203.0.113.20",
      port
    );

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.persistedToCloud).toBe(true);
    expect(res.profile.characterName).toBe("QuangLôiTop1");
    expect(res.profile.serverTag).toBe("S15");
    expect(res.evaluation.bossEvaluation.effectiveDps).toBeGreaterThan(0);
    expect(res.evaluation.topServerEvaluation.radarAxes).toHaveLength(6);

    expect(upserts).toHaveLength(1);
    expect(upserts[0].onConflict).toBe("device_token_hash,server_tag,class_branch");
    expect(upserts[0].row.device_token_hash).toBe(expectedHash);
    expect(upserts[0].row.device_token_hash).not.toBe(rawToken);
    expect(JSON.stringify(res)).not.toContain(rawToken);
    expect(JSON.stringify(res)).not.toContain(expectedHash);

    const hybridCohort = await listTopServerCohort(undefined, port);
    expect(hybridCohort.source).toBe("supabase_hybrid");
    expect(hybridCohort.profiles.length).toBe(81);
    expect(
      hybridCohort.profiles.some((p) => p.characterName === "QuangLôiTop1")
    ).toBe(true);
    expect(JSON.stringify(hybridCohort)).not.toContain(expectedHash);
  });

  it("5. Rate limiter returns 429 on the 11th write from the same IP within 10 minutes", async () => {
    const ip = "203.0.113.77";
    for (let i = 1; i <= 10; i++) {
      const res = await topServerPost(
        {
          deviceToken: `rate-device-${i}`,
          characterName: `Player${i}`,
          serverTag: "S1",
          input: validLv100Sorcerer,
        },
        ip
      );
      expect(res.status).toBe(200);
    }

    const eleventhRes = await topServerPost(
      {
        deviceToken: "rate-device-11",
        characterName: "Player11",
        serverTag: "S1",
        input: validLv100Sorcerer,
      },
      ip
    );
    expect(eleventhRes.status).toBe(429);

    // Different IP is still allowed
    const otherIpRes = await topServerPost(
      {
        deviceToken: "rate-device-other",
        characterName: "OtherIpPlayer",
        serverTag: "S1",
        input: validLv100Sorcerer,
      },
      "203.0.113.78"
    );
    expect(otherIpRes.status).toBe(200);
  });

  it("6. SQL migration enforces RLS, security_invoker = true public view, omits device_token_hash, and blocks anon writes", () => {
    const sqlPath = path.resolve(
      process.cwd(),
      "supabase/migrations/20261223000000_top_server_profiles.sql"
    );
    expect(fs.existsSync(sqlPath)).toBe(true);

    const sql = fs.readFileSync(sqlPath, "utf8");
    const lower = sql.toLowerCase();

    expect(lower).toContain("enable row level security");
    expect(lower).toContain("security_invoker = true");
    expect(lower).toContain("unique (device_token_hash, server_tag, class_branch)");
    expect(lower).toContain("to anon, authenticated");
    expect(lower).toContain("is_verified = true");
    expect(lower).toContain("public.public_leaderboard_profiles");

    // Extract view definition and verify device_token_hash is NOT selected in the public view
    const viewMatch = lower.match(
      /create\s+(?:or\s+replace\s+)?view\s+public\.public_leaderboard_profiles[\s\S]*?;/
    );
    expect(viewMatch).not.toBeNull();
    expect(viewMatch![0]).not.toContain("device_token_hash");
    expect(lower).not.toMatch(/grant\s+insert[^;]*to\s+anon/);
    expect(lower).not.toMatch(/grant\s+update[^;]*to\s+anon/);
    expect(lower).not.toMatch(/grant\s+delete[^;]*to\s+anon/);
  });

  it("7. .env.example documents Supabase & salt env vars and removes obsolete Gemini-only notice", () => {
    const envPath = path.resolve(process.cwd(), ".env.example");
    const content = fs.readFileSync(envPath, "utf8");

    expect(content).toContain("NEXT_PUBLIC_SUPABASE_URL=");
    expect(content).toContain("SUPABASE_SECRET_KEY=");
    expect(content).toContain("DEVICE_TOKEN_SALT=");
    expect(content).not.toContain("NEXT_PUBLIC_SUPABASE_SECRET_KEY");
    expect(content).not.toContain("NEXT_PUBLIC_DEVICE_TOKEN_SALT");
    expect(content).not.toContain("Screenshot OCR");
  });

  it("8. Supports 'whale' budget in /api/ai-advisor & /api/chat and includes mlOptimization in audit-service", async () => {
    const audit = runLocalPowerAudit(validLv100Sorcerer);
    expect(audit.mlOptimization).toBeDefined();
    expect(audit.mlOptimization.bossEvaluation.effectiveDps).toBeGreaterThan(0);
    expect(audit.mlOptimization.topServerEvaluation.radarAxes).toHaveLength(6);
    expect(audit.mlOptimization.counterfactualUpgrades).toHaveLength(5);

    const advisorRes = await aiAdvisorPost(
      new NextRequest("http://localhost:3000/api/ai-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validLv100Sorcerer),
      })
    );
    expect(advisorRes.status).toBe(200);
    const advisorJson = await advisorRes.json();
    expect(advisorJson.mlOptimization).toBeDefined();

    const chatRes = await chatPost(
      new Request("http://localhost:3000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: "Tối ưu chỉ số đánh Thánh Thú?",
          profile: {
            level: 100,
            combatPower: 2_350_000,
            classBranch: "sorcerer",
            budget: "whale",
          },
        }),
      })
    );
    expect(chatRes.status).toBe(200);
  });
});
