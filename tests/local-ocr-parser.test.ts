import { describe, it, expect } from "vitest";
import {
  OCR_SLOTS,
  parseStatsFromOcrText,
  matchSkillsFromOcrText,
  matchFantomonFromOcrText,
  mergeSevenSlotOcrResults,
} from "@/extensions/local-ocr-parser";

describe("local-ocr-parser", () => {
  it("defines exact 7 ordered OCR slots", () => {
    expect(OCR_SLOTS).toEqual([
      "stats_top",
      "stats_bottom",
      "tech_1",
      "tech_2",
      "arcana_1",
      "arcana_2",
      "fantomon",
    ]);
  });

  describe("parseStatsFromOcrText", () => {
    it("parses noisy Vietnamese top & bottom stat screenshots", () => {
      const topText = `
        Cấp 100
        Lực Chiến 2.1M
        Tấn Công 62,500
        Phòng Thủ 28,000
        Sinh Lực 640,000
        Tốc Độ 19,800
        Tỷ Lệ Chí Mạng 48.5%
        ST Chí Mạng 142%
        Chính Xác 26%
        Tỷ Lệ Chặn 12%
      `;
      const bottomText = `
        Tinh Thông Nguyên Tố 4,200
        Tinh Thông Vật Lý 350
        Kháng Nguyên Tố 1,800
        Kháng Vật Lý 1,700
        Hòa Hợp Ánh Sáng 1,800
        Hòa Hợp Bóng Tối 950
        Hòa Hợp Lửa 400
        Hòa Hợp Nước 300
        Hòa Hợp Gió 250
        BUFF ST 35.5%
        Kháng ST 18%
      `;

      const top = parseStatsFromOcrText(topText);
      expect(top.level).toBe(100);
      expect(top.combatPower).toBe(2_100_000);
      expect(top.atkFlat).toBe(62_500);
      expect(top.defFlat).toBe(28_000);
      expect(top.hpFlat).toBe(640_000);
      expect(top.playerSpd).toBe(19_800);
      expect(top.critRatePct).toBe(48.5);
      expect(top.critDmgPct).toBe(142);
      expect(top.accuracyPct).toBe(26);
      expect(top.blockRatePct).toBe(12);

      const bottom = parseStatsFromOcrText(bottomText);
      expect(bottom.elementalMasteryFlat).toBe(4_200);
      expect(bottom.physicalMasteryFlat).toBe(350);
      expect(bottom.elementalResFlat).toBe(1_800);
      expect(bottom.physicalResFlat).toBe(1_700);
      expect(bottom.harmonyLight).toBe(1_800);
      expect(bottom.harmonyDark).toBe(950);
      expect(bottom.harmonyFire).toBe(400);
      expect(bottom.harmonyWater).toBe(300);
      expect(bottom.harmonyWind).toBe(250);
      expect(bottom.buffDmgPct).toBe(35.5);
      expect(bottom.dmgResPct).toBe(18);
    });

    it("parses English and K/M abbreviated stat lines with missing diacritics", () => {
      const enText = `
        Lv. 95
        Combat Power 1.45M
        ATK 62.5K
        DEF 18.2K
        HP 510K
        SPD 14,200
        Crit Rate 41%
        Crit DMG 135%
        Accuracy 22%
        Block Rate 15%
        Elemental Mastery 3,100
        Light Harmony 1,250
      `;

      const parsed = parseStatsFromOcrText(enText);
      expect(parsed.level).toBe(95);
      expect(parsed.combatPower).toBe(1_450_000);
      expect(parsed.atkFlat).toBe(62_500);
      expect(parsed.defFlat).toBe(18_200);
      expect(parsed.hpFlat).toBe(510_000);
      expect(parsed.playerSpd).toBe(14_200);
      expect(parsed.critRatePct).toBe(41);
      expect(parsed.critDmgPct).toBe(135);
      expect(parsed.accuracyPct).toBe(22);
      expect(parsed.blockRatePct).toBe(15);
      expect(parsed.elementalMasteryFlat).toBe(3_100);
      expect(parsed.harmonyLight).toBe(1_250);
    });
  });

  describe("matchSkillsFromOcrText", () => {
    it("fuzzy matches noisy OCR technique text (missing diacritics & typos) to catalog slugs", () => {
      const noisyTechText = `
        Ky Thuat Dang Trang Bi
        Thuat Rong Nuoc
        Lien Tram Su Tuu
      `;
      const matched = matchSkillsFromOcrText(noisyTechText, "technique");
      expect(matched).toContain("thuat-rong-nuoc-10003");
      expect(matched).toContain("lien-tram-su-tu-10011");
    });

    it("fuzzy matches noisy OCR arcana text with classBranch filter", () => {
      const noisyArcanaText = `
        Tam Nhan Thau Suot
        Loi Lua Boc Pha
      `;
      const duelistMatches = matchSkillsFromOcrText(noisyArcanaText, "arcana", "duelist");
      expect(duelistMatches).toContain("tam-nhan-thau-suot-10500");
      expect(duelistMatches).not.toContain("loi-lua-boc-pha-10503");

      const allMatches = matchSkillsFromOcrText(noisyArcanaText, "arcana");
      expect(allMatches).toContain("tam-nhan-thau-suot-10500");
      expect(allMatches).toContain("loi-lua-boc-pha-10503");
    });
  });

  describe("matchFantomonFromOcrText", () => {
    it("fuzzy matches noisy OCR fantomon text with 1-2 char typos", () => {
      expect(matchFantomonFromOcrText("Huyễn Thú Chính: Nyxarchon Lv 108")).toBe("nyxarchon");
      expect(matchFantomonFromOcrText("Fantomon: Pandaril UR")).toBe("pandarial");
      expect(matchFantomonFromOcrText("Zeioletus - Lv 90")).toBe("zeioletus");
    });

    it("returns undefined when no fantomon matches", () => {
      expect(matchFantomonFromOcrText("random unrelated text 12345")).toBeUndefined();
    });
  });

  describe("mergeSevenSlotOcrResults", () => {
    it("merges partial 2/7 slots cleanly and reports missingSlots", () => {
      const result = mergeSevenSlotOcrResults({
        stats_top: "Cấp 100\nLực Chiến 2.1M\nTấn Công 62,500\nTốc Độ 19,800",
        fantomon: "Nyxarchon",
      });

      expect(result.stats.level).toBe(100);
      expect(result.stats.combatPower).toBe(2_100_000);
      expect(result.stats.atkFlat).toBe(62_500);
      expect(result.stats.playerSpd).toBe(19_800);
      expect(result.stats.equippedLoadout?.mainFantomonId).toBe("nyxarchon");
      expect(result.detectedFieldsCount).toBeGreaterThanOrEqual(5);
      expect(result.missingSlots).toEqual([
        "stats_bottom",
        "tech_1",
        "tech_2",
        "arcana_1",
        "arcana_2",
      ]);
    });

    it("merges full 7-slot texts into complete stats and deduplicated equippedLoadout", () => {
      const result = mergeSevenSlotOcrResults({
        stats_top: "Cấp 105\nLực Chiến 3.2M\nTấn Công 85,000\nPhòng Thủ 31,000\nSinh Lực 800,000\nTốc Độ 22,500",
        stats_bottom: "Tinh Thông Nguyên Tố 5,400\nHòa Hợp Ánh Sáng 2,100",
        tech_1: "Thuat Rong Nuoc\nWater Assault",
        tech_2: "Don Dap Manh",
        arcana_1: "Tam Nhan Thau Suot",
        arcana_2: "Loi Lua Boc Pha\nKhien Ap Suat Gio",
        fantomon: "Pandarial",
      });

      expect(result.missingSlots).toEqual([]);
      expect(result.stats.level).toBe(105);
      expect(result.stats.elementalMasteryFlat).toBe(5_400);
      expect(result.stats.harmonyLight).toBe(2_100);
      expect(result.stats.equippedLoadout?.techniques).toContain("thuat-rong-nuoc-10003");
      expect(result.stats.equippedLoadout?.techniques).toContain("don-dap-manh-10009");
      // Deduplicated
      expect(
        result.stats.equippedLoadout?.techniques.filter((s) => s === "thuat-rong-nuoc-10003").length
      ).toBe(1);
      expect(result.stats.equippedLoadout?.arcana).toContain("tam-nhan-thau-suot-10500");
      expect(result.stats.equippedLoadout?.arcana).toContain("loi-lua-boc-pha-10503");
      expect(result.stats.equippedLoadout?.arcana).toContain("khien-ap-suat-gio-10513");
      expect(result.stats.equippedLoadout?.mainFantomonId).toBe("pandarial");
    });
  });
});
