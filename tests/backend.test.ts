import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildSearchIndex,
  normalizeText,
  searchAll,
  searchWiki,
} from "@/backend/search-engine";
import {
  composeMlAnswer,
  cosineSimilarity,
  dotProductInt8Similarity,
  quantizeVectorInt8,
} from "@/backend/ml-qa-engine";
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

  it("indexes >= 880 full-catalog documents with /database/[category]/[slug] deep links and categoryFilter", () => {
    const allDocs = buildSearchIndex();
    expect(allDocs.length).toBeGreaterThanOrEqual(880);

    const skillResults = searchAll("Sấm Sét Thần");
    expect(skillResults.length).toBeGreaterThan(0);
    expect(skillResults[0]?.href).toMatch(/^\/database\/skills\//);

    const monsterResults = searchAll("Yamata no Orochi");
    expect(monsterResults.length).toBeGreaterThan(0);
    expect(monsterResults[0]?.href).toMatch(/^\/database\/monsters\//);

    const filteredSkills = searchAll("", 10, "skills");
    expect(filteredSkills.length).toBeGreaterThan(0);
    expect(filteredSkills.every((d) => d.type === "skill")).toBe(true);
  });

  it("quantizeVectorInt8 + dotProductInt8Similarity approximates float cosine similarity within 0.02", () => {
    const dims = 384;
    const makeUnitVec = (seed: number): Float32Array => {
      const vec = new Float32Array(dims);
      let sumSq = 0;
      for (let i = 0; i < dims; i++) {
        const val = Math.sin(seed * 13.37 + i * 0.71) + Math.cos(seed * 3.1 - i * 0.29);
        vec[i] = val;
        sumSq += val * val;
      }
      const norm = Math.sqrt(sumSq);
      for (let i = 0; i < dims; i++) vec[i] /= norm;
      return vec;
    };

    const doc0 = makeUnitVec(1);
    const doc1 = makeUnitVec(2);
    const query = makeUnitVec(1.15);

    const q0 = quantizeVectorInt8(doc0);
    const q1 = quantizeVectorInt8(doc1);
    expect(q0).toBeInstanceOf(Int8Array);
    expect(q0.length).toBe(dims);

    const matrix = new Int8Array(dims * 2);
    matrix.set(q0, 0);
    matrix.set(q1, dims);

    const expected0 = cosineSimilarity(query, doc0);
    const expected1 = cosineSimilarity(query, doc1);
    const approx0 = dotProductInt8Similarity(query, matrix, 0, dims);
    const approx1 = dotProductInt8Similarity(query, matrix, 1, dims);

    expect(Math.abs(approx0 - expected0)).toBeLessThan(0.02);
    expect(Math.abs(approx1 - expected1)).toBeLessThan(0.02);

    // Edge cases: zero vector and out-of-bounds index should return 0 without NaN
    const zeroInt8 = quantizeVectorInt8(new Float32Array(dims));
    expect(Array.from(zeroInt8).every((v) => v === 0)).toBe(true);
    expect(dotProductInt8Similarity(query, matrix, 99, dims)).toBe(0);
  });

  it("composeMlAnswer without semanticScores falls back cleanly to bm25_instant mode", () => {
    const res = composeMlAnswer({
      question: "Sấm Sét Thần",
    });

    expect(res.mode).toBe("bm25_instant");
    expect(res.answerMarkdown.trim().length).toBeGreaterThan(0);
    expect(res.citations.length).toBeGreaterThan(0);
    expect(res.matchedDocIds.length).toBeGreaterThan(0);
  });
});
