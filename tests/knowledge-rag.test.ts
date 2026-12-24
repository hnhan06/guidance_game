import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  normalizeQuestionKey,
  retrieveKnowledge,
  findDirectKnowledgeMatch,
  isCacheableGeneralQuestion,
  getServerCachedAnswer,
  setServerCachedAnswer,
  clearServerCache,
  getKnowledgeCorpus,
  KB_VERSION,
} from "@/backend/knowledge-rag";
import {
  GIFT_CODES,
  CODE_REDEEM_STEPS,
  EQUIPMENT_SLOTS,
} from "@/database";

describe("knowledge-rag", () => {
  beforeEach(() => {
    clearServerCache();
  });

  describe("normalizeQuestionKey", () => {
    it("strips Vietnamese diacritics, đ/Đ, punctuation, and collapses spaces", () => {
      expect(normalizeQuestionKey("  Nên đổi Nyxarchon hay Pandarial?!  ")).toBe(
        "nen doi nyxarchon hay pandarial"
      );
      expect(normalizeQuestionKey("Đá Ước Nguyện — T3 Lv.82?")).toBe(
        "da uoc nguyen t3 lv 82"
      );
    });
  });

  describe("retrieveKnowledge", () => {
    it("returns attack resolution chunk as rank #1 for Vietnamese accent-insensitive query", () => {
      const results = retrieveKnowledge("chinh xac chong boss chan the nao", 5);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].id).toBe("kb-attack-resolution-order");
      expect(results[0].content).toContain("Né");
      expect(results[0].content).toContain("Chặn");
      expect(results[0].content).toContain("Chí Mạng");
    });

    it("returns attack resolution chunk as rank #1 for bilingual English query", () => {
      const results = retrieveKnowledge("accuracy vs block crit", 5);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].id).toBe("kb-attack-resolution-order");
      expect(results[0].title).toContain("Né → Chặn → Chí Mạng");
      expect(results[0].content).toContain("Né (Dodge) → Chặn (Block) → Chí Mạng (Crit)");
    });

    it("expands bilingual synonyms for fantomon/pet and relic/co vat", () => {
      const petResults = retrieveKnowledge("pet mythic nyxarchon", 5);
      expect(petResults.length).toBeGreaterThan(0);
      expect(
        petResults.some(
          (r) =>
            r.id === "kb-fantomon-passive-mythic" ||
            r.id.includes("nyxarchon")
        )
      ).toBe(true);

      const relicResults = retrieveKnowledge("relic resonance 1 nguyen to", 5);
      expect(relicResults.length).toBeGreaterThan(0);
      expect(relicResults[0].id).toBe("kb-relic-single-element");
    });

    it("returns empty array for blank query", () => {
      expect(retrieveKnowledge("")).toEqual([]);
      expect(retrieveKnowledge("   ")).toEqual([]);
    });

    it("ranks giftcode doc in top 2 for giftcode query", () => {
      const results = retrieveKnowledge("code moi nhat nhap o dau", 5);
      expect(results.length).toBeGreaterThan(0);
      expect(results.slice(0, 2).some((r) => r.id.startsWith("code-"))).toBe(true);
    });

    it("ranks helmet equipment doc in top 2 for helmet elemental vs physical res query", () => {
      const results = retrieveKnowledge("mu nen chon khang nguyen to hay vat ly", 5);
      expect(results.length).toBeGreaterThan(0);
      expect(results.slice(0, 2).some((r) => r.id === "equip-helmet")).toBe(true);
    });

    it("ranks kb-atk-vs-mastery-holy-beast as #1 for Orochi ATK vs Mastery query", () => {
      const results = retrieveKnowledge("danh orochi nen dung atk hay tinh thong", 5);
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].id).toBe("kb-atk-vs-mastery-holy-beast");
    });

    it("retrieves the 4 additional Task 3 verified chunks", () => {
      expect(
        retrieveKnowledge("20 o trung bay co vat thuc tinh", 5).some(
          (r) => r.id === "kb-relic-20-display-awakening"
        )
      ).toBe(true);
      expect(
        retrieveKnowledge("ky si khien linh quang ho 36% chan 64%", 5).some(
          (r) => r.id === "kb-knight-shield-block-36"
        )
      ).toBe(true);
      expect(
        retrieveKnowledge("quy tac an thuc an 10 lan giam dan", 5).some(
          (r) => r.id === "kb-food-10-eat-rule"
        )
      ).toBe(true);
      expect(
        retrieveKnowledge("khe uoc tinh khong primostar s1 100 s2 27", 5).some(
          (r) => r.id === "kb-primostar-s1-s2"
        )
      ).toBe(true);
    });
  });

  describe("getKnowledgeCorpus and KB_VERSION", () => {
    it("indexes >= 880 docs including code- and equip- docs with deterministic KB_VERSION", () => {
      const corpus = getKnowledgeCorpus();
      expect(corpus.length).toBeGreaterThanOrEqual(880);
      expect(typeof KB_VERSION).toBe("string");
      expect(KB_VERSION.trim().length).toBeGreaterThan(0);

      const codeDocs = corpus.filter((d) => d.id.startsWith("code-"));
      const equipDocs = corpus.filter((d) => d.id.startsWith("equip-"));
      expect(codeDocs.length).toBeGreaterThan(0);
      expect(equipDocs.length).toBe(5);

      for (const doc of [...codeDocs, ...equipDocs]) {
        expect(doc.passageText.trim().length).toBeGreaterThan(0);
        expect(doc.href.trim().length).toBeGreaterThan(0);
      }
    });

    it("has valid precomputed public/ml/kb-manifest.json and kb-vectors.bin matching KB_VERSION", () => {
      const manifestPath = path.resolve(process.cwd(), "public/ml/kb-manifest.json");
      const vectorsPath = path.resolve(process.cwd(), "public/ml/kb-vectors.bin");

      expect(fs.existsSync(manifestPath)).toBe(true);
      expect(fs.existsSync(vectorsPath)).toBe(true);

      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
        version: string;
        dims: number;
        count: number;
        docIds: string[];
      };
      const corpus = getKnowledgeCorpus();

      expect(manifest.version).toBe(KB_VERSION);
      expect(manifest.dims).toBe(384);
      expect(manifest.count).toBe(corpus.length);
      expect(manifest.docIds).toEqual(corpus.map((d) => d.id));

      const stat = fs.statSync(vectorsPath);
      expect(stat.size).toBe(manifest.count * 384);
    });
  });

  describe("findDirectKnowledgeMatch", () => {
    it("matches fantomon slot passive ratio question with Prydwen source", () => {
      const match = findDirectKnowledgeMatch(
        "ảo thú nên xếp ô chính phụ thế nào"
      );
      expect(match).not.toBeNull();
      expect(match!.answer).toContain("100%");
      expect(match!.answer).toContain("50%");
      expect(match!.answer).toContain("20%");
      expect(match!.source.toLowerCase()).toContain("prydwen");
    });

    it("matches attack resolution order question directly", () => {
      const match = findDirectKnowledgeMatch(
        "thứ tự tính sát thương né chặn chí mạng"
      );
      expect(match).not.toBeNull();
      expect(match!.title).toContain("Né → Chặn → Chí Mạng");
      expect(match!.answer).toContain("Né (Dodge) → Chặn (Block) → Chí Mạng (Crit)");
    });

    it("returns null for personal account stat questions", () => {
      const match = findDirectKnowledgeMatch(
        "mình cấp 55 lực chiến 195k nên làm gì"
      );
      expect(match).toBeNull();
    });

    it("returns null for unrelated or unknown questions", () => {
      expect(
        findDirectKnowledgeMatch("thời tiết hôm nay ở Hà Nội thế nào")
      ).toBeNull();
    });
  });

  describe("isCacheableGeneralQuestion", () => {
    it("rejects requests with images", () => {
      expect(
        isCacheableGeneralQuestion(
          "Nên đổi Nyxarchon hay Pandarial trước?",
          true
        )
      ).toBe(false);
    });

    it("rejects too short or too long questions", () => {
      expect(isCacheableGeneralQuestion("ngắn?", false)).toBe(false);
      expect(isCacheableGeneralQuestion("a".repeat(261), false)).toBe(false);
    });

    it("rejects personal stats and account-specific cues", () => {
      expect(isCacheableGeneralQuestion("mình cấp 55 195k", false)).toBe(false);
      expect(isCacheableGeneralQuestion("so sánh 2 món này", false)).toBe(
        false
      );
      expect(
        isCacheableGeneralQuestion("acc của tôi lực chiến 1.2m nên build gì", false)
      ).toBe(false);
      expect(
        isCacheableGeneralQuestion("hình này chỉ số có ổn không", false)
      ).toBe(false);
      expect(
        isCacheableGeneralQuestion("nhân vật lv 60 15000 cong có yếu không", false)
      ).toBe(false);
      expect(
        isCacheableGeneralQuestion(
          "Cách kéo lực chiến nhanh nhất ở cấp này?",
          false
        )
      ).toBe(false);
      expect(
        isCacheableGeneralQuestion(
          "Phân tích hồ sơ hiện tại và gợi ý tăng sát thương",
          false
        )
      ).toBe(false);
    });

    it("accepts clean general game questions", () => {
      expect(
        isCacheableGeneralQuestion(
          "Nên đổi Nyxarchon hay Pandarial trước?",
          false
        )
      ).toBe(true);
      expect(
        isCacheableGeneralQuestion(
          "Chính xác chống Boss chặn đòn thế nào?",
          false
        )
      ).toBe(true);
    });
  });

  describe("server RAM cache", () => {
    it("normalizes accents, case, and punctuation for cache hits", () => {
      setServerCachedAnswer(
        "Nên đổi Nyxarchon hay Pandarial?",
        "Ưu tiên Nyxarchon trước cho DPS."
      );

      const hit = getServerCachedAnswer("nen doi nyxarchon hay pandarial");
      expect(hit).not.toBeNull();
      expect(hit!.answer).toBe("Ưu tiên Nyxarchon trước cho DPS.");
      expect(typeof hit!.createdAt).toBe("number");
    });

    it("ignores empty key or empty answer", () => {
      setServerCachedAnswer("   ", "valid answer");
      setServerCachedAnswer("valid question here", "   ");
      expect(getServerCachedAnswer("   ")).toBeNull();
      expect(getServerCachedAnswer("valid question here")).toBeNull();
    });

    it("enforces 100-entry LRU cap and evicts least-recently-used entries", () => {
      for (let i = 1; i <= 100; i++) {
        setServerCachedAnswer(`cau hoi chung thu ${i}`, `tra loi ${i}`);
      }

      // Touch entry #1 so entry #2 becomes the least-recently-used entry
      expect(getServerCachedAnswer("cau hoi chung thu 1")?.answer).toBe(
        "tra loi 1"
      );

      // Adding entry #101 should evict entry #2, keeping entry #1 and #101
      setServerCachedAnswer("cau hoi chung thu 101", "tra loi 101");

      expect(getServerCachedAnswer("cau hoi chung thu 2")).toBeNull();
      expect(getServerCachedAnswer("cau hoi chung thu 1")?.answer).toBe(
        "tra loi 1"
      );
      expect(getServerCachedAnswer("cau hoi chung thu 101")?.answer).toBe(
        "tra loi 101"
      );
    });
  });

  describe("database codes & equipment guides", () => {
    it("exports GIFT_CODES with >= 3 valid gift code entries", () => {
      expect(GIFT_CODES.length).toBeGreaterThanOrEqual(3);
      for (const item of GIFT_CODES) {
        expect(item.id.trim().length).toBeGreaterThan(0);
        expect(item.code.trim().length).toBeGreaterThan(0);
        expect(item.rewards.trim().length).toBeGreaterThan(0);
        expect(["active", "expired"]).toContain(item.status);
        expect(item.updatedAt.trim().length).toBeGreaterThan(0);
      }
    });

    it("exports CODE_REDEEM_STEPS with >= 3 non-empty steps", () => {
      expect(CODE_REDEEM_STEPS.length).toBeGreaterThanOrEqual(3);
      for (const step of CODE_REDEEM_STEPS) {
        expect(step.trim().length).toBeGreaterThan(0);
      }
    });

    it("exports 5 EQUIPMENT_SLOTS covering Vũ khí, Vũ khí phụ, Giày, Mũ, Áo with expected core stats", () => {
      expect(EQUIPMENT_SLOTS).toHaveLength(5);

      const slotsByVi = EQUIPMENT_SLOTS.map((s) => s.slotVi.toLowerCase());
      expect(slotsByVi.some((s) => s.includes("vũ khí") && !s.includes("phụ"))).toBe(true);
      expect(slotsByVi.some((s) => s.includes("vũ khí phụ"))).toBe(true);
      expect(slotsByVi.some((s) => s.includes("giày"))).toBe(true);
      expect(slotsByVi.some((s) => s.includes("mũ"))).toBe(true);
      expect(slotsByVi.some((s) => s.includes("áo"))).toBe(true);

      const offensiveSlots = EQUIPMENT_SLOTS.filter((s) => s.role === "offensive");
      expect(offensiveSlots).toHaveLength(3);
      for (const slot of offensiveSlots) {
        expect(slot.coreStat.toLowerCase()).toContain("tinh thông");
      }

      const helm = EQUIPMENT_SLOTS.find((s) => s.slotVi.toLowerCase().includes("mũ"));
      expect(helm?.role).toBe("defensive");
      expect(helm?.coreStat.toLowerCase()).toContain("kháng nguyên tố");

      const armor = EQUIPMENT_SLOTS.find((s) => s.slotVi.toLowerCase().includes("áo"));
      expect(armor?.role).toBe("defensive");
      expect(armor?.coreStat.toLowerCase()).toContain("kháng vật lý");
    });
  });
});
