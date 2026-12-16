import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeText, searchAll, searchWiki } from "@/backend/search-engine";
import {
  runLocalPowerAudit,
  runPowerAuditWithAI,
} from "@/backend/audit-service";
import type { PowerAuditInput } from "@/database/types";

const sampleInput: PowerAuditInput = {
  level: 55,
  combatPower: 195000,
  serverDay: 7,
  classBranch: "sorcerer",
  budget: "light",
  currentMap: "Cinder Ridge V",
  totalClassLevel: 48,
  t2ClassLevel: 16,
  elementalMasteryPct: 105,
  blockRatePct: 10,
  critRatePct: 35,
  accuracyPct: 20,
  playerSpd: 7200,
  bossSpd: 5000,
  stellatie: 100,
  skillTickets: 20,
  dawnium: 3200,
  fateFruits: 220,
  petCrystals: 60,
  aurodrasilEnergy: 3240,
  spareGearShards: 12,
  relicRollPct: 55,
};

describe("Backend Layer — Bilingual Search & Local ML Audit Service", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("normalizes Vietnamese diacritics & đ/Đ and matches bilingual queries (Review Focus #2)", () => {
    expect(normalizeText("Đá Ước Nguyện (Stellatie)")).toBe("da uoc nguyen stellatie");
    expect(searchAll("thuat si")[0]?.id).toContain("sorcerer");
    expect(searchAll("Nyxarchon")[0]?.id).toContain("nyxarchon");
    expect(searchAll("stellatie").some((d) => d.id.includes("stellatie"))).toBe(true);
    expect(searchAll("bi bao").length).toBeGreaterThan(0);
  });

  it("indexes giftcodes and equipment slots linking to 4-hub routes", () => {
    const codeResults = searchWiki("giftcode");
    expect(codeResults.length).toBeGreaterThan(0);
    expect(codeResults.some((d) => d.href === "/database?tab=codes")).toBe(true);

    const equipResults = searchWiki("vu khi tinh thong");
    expect(equipResults.length).toBeGreaterThan(0);
    expect(equipResults[0]?.href).toBe("/database?tab=equipment");
  });

  it("runs local power audit synchronously with zero external fetch calls and returns ranked nextBestActions", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = runLocalPowerAudit(sampleInput);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.aiMode).toBe("local_ml");
    expect(res.ruleReport.detectedTier).toBe("T2");
    expect(res.ruleReport.inventoryVerdicts.length).toBeGreaterThan(0);
    expect(res.nextBestActions.length).toBeGreaterThanOrEqual(3);
    expect(res.nextBestActions.length).toBeLessThanOrEqual(5);
    expect(res.summaryAdvice).toContain("48/16");
  });

  it("keeps runPowerAuditWithAI as a zero-network local alias", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await runPowerAuditWithAI(sampleInput);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.aiMode).toBe("local_ml");
    expect(res.ruleReport.detectedTier).toBe("T2");
    expect(res.nextBestActions.length).toBeGreaterThanOrEqual(3);
  });
});
