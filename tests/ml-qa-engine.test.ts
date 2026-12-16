import { describe, it, expect } from "vitest";
import {
  classifyIntent,
  cosineSimilarity,
  fuseRankingsRRF,
  composeMlAnswer,
} from "@/backend/ml-qa-engine";
import { getKnowledgeCorpus } from "@/backend/knowledge-rag";
import { analyzeCurrentPower } from "@/extensions/power-audit";
import type { PowerAuditInput } from "@/database/types";

describe("ml-qa-engine", () => {
  describe("classifyIntent", () => {
    it("classifies build/combo queries as build_combo", () => {
      expect(classifyIntent("combo skill thuat si t3")).toBe("build_combo");
    });

    it("classifies giftcode queries as codes", () => {
      expect(classifyIntent("code moi nhat hom nay")).toBe("codes");
    });

    it("classifies tier list / strongest pet queries as tier_list", () => {
      expect(classifyIntent("ao thu nao manh nhat tier s")).toBe("tier_list");
    });

    it("classifies equipment/stat queries as equipment_stats", () => {
      expect(classifyIntent("mu nen chon khang nguyen to hay vat ly")).toBe(
        "equipment_stats"
      );
    });

    it("classifies gacha/resource queries as gacha_resource", () => {
      expect(classifyIntent("nen tich tinh le hay quay pet")).toBe(
        "gacha_resource"
      );
    });

    it("classifies personal account queries as profile_advice", () => {
      expect(classifyIntent("acc minh cap 75 lc 1.2m nen lam gi")).toBe(
        "profile_advice"
      );
    });

    it("falls back to general for generic or blank queries", () => {
      expect(classifyIntent("")).toBe("general");
      expect(classifyIntent("   ")).toBe("general");
      expect(classifyIntent("xin chao wiki")).toBe("general");
    });
  });

  describe("cosineSimilarity", () => {
    it("returns 1 for identical unit vectors", () => {
      expect(cosineSimilarity([1, 0], [1, 0])).toBe(1);
    });

    it("returns 0 for orthogonal vectors", () => {
      expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    });

    it("returns 0 (no NaN) for zero vectors", () => {
      const score = cosineSimilarity([0, 0], [1, 0]);
      expect(score).toBe(0);
      expect(Number.isNaN(score)).toBe(false);

      const bothZero = cosineSimilarity([0, 0], [0, 0]);
      expect(bothZero).toBe(0);
      expect(Number.isNaN(bothZero)).toBe(false);
    });

    it("returns 0 for mismatched vector lengths or empty vectors", () => {
      expect(cosineSimilarity([1, 0, 1], [1, 0])).toBe(0);
      expect(cosineSimilarity([], [])).toBe(0);
    });

    it("supports TypedArrays (ArrayLike<number>)", () => {
      const a = new Float32Array([3, 4]);
      const b = new Float32Array([3, 4]);
      expect(cosineSimilarity(a, b)).toBeCloseTo(1, 6);
    });
  });

  describe("fuseRankingsRRF", () => {
    it("ranks dual-source items (a, b) above single-source items (c, d)", () => {
      const fused = fuseRankingsRRF(
        ["a", "b", "c"],
        [
          { id: "b", score: 0.9 },
          { id: "d", score: 0.85 },
          { id: "a", score: 0.8 },
        ]
      );

      expect(fused.length).toBe(4);
      const topTwoIds = fused.slice(0, 2).map((item) => item.id);
      const bottomTwoIds = fused.slice(2).map((item) => item.id);

      expect(topTwoIds).toContain("a");
      expect(topTwoIds).toContain("b");
      expect(bottomTwoIds).toContain("c");
      expect(bottomTwoIds).toContain("d");
      expect(fused[0].rrfScore).toBeGreaterThan(fused[2].rrfScore);
      expect(fused[1].rrfScore).toBeGreaterThan(fused[2].rrfScore);
    });

    it("preserves semanticScore for matched docs and defaults to 0 for lexical-only docs", () => {
      const fused = fuseRankingsRRF(
        ["a", "c"],
        [{ id: "a", score: 0.82 }]
      );

      const itemA = fused.find((x) => x.id === "a");
      const itemC = fused.find((x) => x.id === "c");
      expect(itemA?.semanticScore).toBeCloseTo(0.82, 6);
      expect(itemC?.semanticScore).toBe(0);
    });
  });

  describe("composeMlAnswer", () => {
    it("returns onnx_hybrid mode with answerMarkdown, citations, matchedDocIds, and 3 relatedQuestions when semanticScores are provided", () => {
      const corpus = getKnowledgeCorpus();
      const equipDoc = corpus.find((d) => d.id === "equip-helmet") ?? corpus[0];
      const secondDoc = corpus[1];

      const res = composeMlAnswer({
        question: "mu nen chon khang nguyen to hay vat ly",
        semanticScores: [
          { id: equipDoc.id, score: 0.91 },
          { id: secondDoc.id, score: 0.72 },
        ],
        latencyMs: 42,
      });

      expect(res.mode).toBe("onnx_hybrid");
      expect(res.intent).toBe("equipment_stats");
      expect(res.answerMarkdown.trim().length).toBeGreaterThan(0);
      expect(res.citations.length).toBeGreaterThan(0);
      expect(res.citations[0].href).toBeTruthy();
      expect(res.matchedDocIds.length).toBeGreaterThan(0);
      expect(res.matchedDocIds).toContain(equipDoc.id);
      expect(res.relatedQuestions).toHaveLength(3);
      expect(res.latencyMs).toBe(42);
    });

    it("returns bm25_instant mode cleanly without semanticScores", () => {
      const res = composeMlAnswer({
        question: "code moi nhat hom nay",
      });

      expect(res.mode).toBe("bm25_instant");
      expect(res.intent).toBe("codes");
      expect(res.answerMarkdown.trim().length).toBeGreaterThan(0);
      expect(res.citations.length).toBeGreaterThan(0);
      expect(res.matchedDocIds.length).toBeGreaterThan(0);
      expect(res.relatedQuestions).toHaveLength(3);
    });

    it("handles empty or whitespace query with helpful guidance without throwing", () => {
      const res = composeMlAnswer({ question: "   " });

      expect(res.mode).toBe("bm25_instant");
      expect(res.intent).toBe("general");
      expect(res.answerMarkdown.trim().length).toBeGreaterThan(0);
      expect(res.citations).toEqual([]);
      expect(res.matchedDocIds).toEqual([]);
      expect(res.relatedQuestions).toHaveLength(3);
    });

    it("injects deterministic Rule Engine lcVerdictSummary and top action when profile + personal query are provided", () => {
      const profile: Partial<PowerAuditInput> = {
        level: 75,
        combatPower: 1200000,
        serverDay: 30,
        classBranch: "sorcerer",
        budget: "f2p",
        currentMap: "Forest 8",
        totalClassLevel: 50,
        t2ClassLevel: 18,
        playerSpd: 1800,
        bossSpd: 1500,
        critRatePct: 20,
        blockRatePct: 5,
        accuracyPct: 18,
        elementalMasteryPct: 80,
        stellatie: 1200,
        skillTickets: 40,
        dawnium: 3500,
        fateFruits: 220,
        petCrystals: 65,
        aurodrasilEnergy: 1500,
        spareGearShards: 12,
        relicRollPct: 55,
      };

      const expectedReport = analyzeCurrentPower(profile as PowerAuditInput);

      const res = composeMlAnswer({
        question: "acc minh cap 75 lc 1.2m nen lam gi",
        profile,
      });

      expect(res.intent).toBe("profile_advice");
      expect(res.answerMarkdown).toContain(expectedReport.lcVerdictSummary);
      expect(res.answerMarkdown).toContain(expectedReport.realPowerActions[0]);
      expect(res.relatedQuestions).toHaveLength(3);
    });
  });
});
