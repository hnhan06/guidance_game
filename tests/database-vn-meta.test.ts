import { describe, expect, it } from "vitest";
import {
  ASTRAL_PACT_MILESTONES,
  BOSS_BENCHMARKS,
  CLASS_BRANCHES,
  ENDGAME_DUNGEONS,
  ENDGAME_GEAR_SETS,
  EQUIPMENT_SLOTS,
  FANTOMONS,
  FOOD_DIMINISHING_BRACKETS,
  GEM_FURNACE_RATES,
  GEM_SOCKET_UNLOCK_LEVELS,
  GEMS,
  MILA_INHERITANCE_STONE_COSTS,
  PRIMOSTAR_UPGRADE_CURVES,
  REFORGE_STONE_COSTS,
  RELIC_STAR_MULTIPLIERS,
  SEASON_STAR_COSTS,
  SECRET_REALM_LADDERS,
  STAMINA_YIELD_RATES,
  VN_SEASON2_ANCHOR_ISO,
  getElementCounterMultiplier,
  getVnServerStatus,
  normalizeToGameRarity,
} from "@/database";
import type {
  BudgetTier,
  ElementType,
  EncyclopediaCategory,
  GameRarity,
  SearchDocument,
  SpendTier,
  VerificationTag,
} from "@/database/types";

describe("Task 1 — Core Type System & Funtap VN Database Overhaul", () => {
  it("normalizes legacy Rarity and Funtap VN GameRarity values cleanly", () => {
    expect(normalizeToGameRarity("rare")).toBe("R");
    expect(normalizeToGameRarity("epic")).toBe("SR");
    expect(normalizeToGameRarity("legendary")).toBe("SSR");
    expect(normalizeToGameRarity("mythic")).toBe("UR");
    expect(normalizeToGameRarity("N")).toBe("N");
    expect(normalizeToGameRarity("MR")).toBe("MR");
    expect(normalizeToGameRarity("LR")).toBe("LR");

    const spend: SpendTier = "whale";
    const budget: BudgetTier = spend;
    const elem: ElementType = "wind";
    const trueElem: ElementType = "true";
    const cat: EncyclopediaCategory = "skills";
    const vTag: VerificationTag = "tested";
    const docType: SearchDocument["type"] = "skill";

    expect(budget).toBe("whale");
    expect(elem).toBe("wind");
    expect(trueElem).toBe("true");
    expect(cat).toBe("skills");
    expect(vTag).toBe("tested");
    expect(docType).toBe("skill");
    expect(SECRET_REALM_LADDERS.some((l) => l.budget === "whale")).toBe(true);
  });

  it("expands FANTOMONS to 18 entries (4 UR [120 shards], 10 SSR [60 shards], 4 SR [30 shards]) with Lv 108 Thực Thể Hóa skills", () => {
    expect(FANTOMONS).toHaveLength(18);

    const ids = new Set(FANTOMONS.map((f) => f.id));
    expect(ids.size).toBe(18);

    const urPets = FANTOMONS.filter((f) => normalizeToGameRarity(f.gameRarity ?? f.rarity) === "UR");
    const ssrPets = FANTOMONS.filter((f) => normalizeToGameRarity(f.gameRarity ?? f.rarity) === "SSR");
    const srPets = FANTOMONS.filter((f) => normalizeToGameRarity(f.gameRarity ?? f.rarity) === "SR");

    expect(urPets).toHaveLength(4);
    expect(ssrPets).toHaveLength(10);
    expect(srPets).toHaveLength(4);

    const urIds = urPets.map((f) => f.id);
    expect(urIds).toEqual(expect.arrayContaining(["nyxarchon", "aegiswing", "pandarial", "prismora"]));

    for (const pet of urPets) {
      expect(pet.synthesisShards).toBe(120);
    }
    for (const pet of ssrPets) {
      expect(pet.synthesisShards).toBe(60);
    }
    for (const pet of srPets) {
      expect(pet.synthesisShards).toBe(30);
    }

    for (const pet of FANTOMONS) {
      expect(pet.nameVi.trim().length).toBeGreaterThan(0);
      expect(pet.nameEn.trim().length).toBeGreaterThan(0);
      expect(pet.materializeSkillVi.trim().length).toBeGreaterThan(10);
      expect(pet.skills.length).toBeGreaterThanOrEqual(2);
      expect(pet.bestFor.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("exports 8 Funtap VN GEMS (4 standard 17.5% + 4 rare dual-stat 7.5%), R1–R15 scaling, and socket unlock levels [1, 130, 160, 190]", () => {
    expect(GEMS).toHaveLength(8);
    expect(GEM_SOCKET_UNLOCK_LEVELS).toEqual([1, 130, 160, 190]);
    expect(GEM_FURNACE_RATES.length).toBeGreaterThanOrEqual(10);

    const expectedNames = [
      "Hồng Ngọc",
      "Ngọc Lục Bảo",
      "Ngọc Lam",
      "Thạch Anh Vàng",
      "Đá Hắc Diệu",
      "Thạch Anh Tím",
      "Đá Mặt Trăng",
      "Hổ Phách",
    ];
    expect(GEMS.map((g) => g.nameVi)).toEqual(expect.arrayContaining(expectedNames));

    const standardGems = GEMS.filter((g) => g.category === "standard");
    const rareDualGems = GEMS.filter((g) => g.category === "rare_dual");
    expect(standardGems).toHaveLength(4);
    expect(rareDualGems).toHaveLength(4);

    for (const g of standardGems) {
      expect(g.dropWeightPct).toBe(17.5);
    }
    for (const g of rareDualGems) {
      expect(g.dropWeightPct).toBe(7.5);
      expect(g.secondaryStatLabel?.trim().length).toBeGreaterThan(0);
    }

    const totalWeight = GEMS.reduce((acc, g) => acc + g.dropWeightPct, 0);
    expect(totalWeight).toBeCloseTo(100, 5);

    for (const g of GEMS) {
      expect(g.ranks).toHaveLength(15);
      expect(g.ranks[0].rank).toBe(1);
      expect(g.ranks[14].rank).toBe(15);
      for (let i = 1; i < g.ranks.length; i++) {
        expect(g.ranks[i].primaryValuePct).toBeGreaterThan(g.ranks[i - 1].primaryValuePct);
      }
    }
  });

  it("computes Funtap VN elemental counter loop multipliers accurately", () => {
    // fire > wind > water > fire
    expect(getElementCounterMultiplier("fire", "wind")).toBe(1.2);
    expect(getElementCounterMultiplier("wind", "fire")).toBe(0.8);
    expect(getElementCounterMultiplier("wind", "water")).toBe(1.2);
    expect(getElementCounterMultiplier("water", "wind")).toBe(0.8);
    expect(getElementCounterMultiplier("water", "fire")).toBe(1.2);
    expect(getElementCounterMultiplier("fire", "water")).toBe(0.8);

    // light <-> dark mutual counter
    expect(getElementCounterMultiplier("light", "dark")).toBe(1.2);
    expect(getElementCounterMultiplier("dark", "light")).toBe(1.2);

    // neutral cases
    expect(getElementCounterMultiplier("fire", "fire")).toBe(1.0);
    expect(getElementCounterMultiplier("light", "light")).toBe(1.0);
    expect(getElementCounterMultiplier("physical", "water")).toBe(1.0);
    expect(getElementCounterMultiplier("true", "dark")).toBe(1.0);
    expect(getElementCounterMultiplier("wind", undefined)).toBe(1.0);
  });

  it("exports BOSS_BENCHMARKS, RELIC_STAR_MULTIPLIERS, and FOOD_DIMINISHING_BRACKETS matching Funtap VN physics", () => {
    expect(BOSS_BENCHMARKS.length).toBeGreaterThanOrEqual(7);

    const griffin = BOSS_BENCHMARKS.find((b) => b.id === "griffin");
    expect(griffin?.nameVi).toContain("Griffin Bão Tố");
    expect(griffin?.elementBody).toBe("wind");
    expect(griffin?.hitboxTiles).toEqual([4, 4]);
    expect(griffin?.baseMastery).toBe(11000);

    const flamoenix3 = BOSS_BENCHMARKS.find((b) => b.id === "flamoenix-heroic-3");
    expect(flamoenix3?.nameVi).toContain("Flamoenix Anh Hùng III");
    expect(flamoenix3?.elementBody).toBe("fire");
    expect(flamoenix3?.hitboxTiles).toEqual([4, 4]);
    expect(flamoenix3?.baseMastery).toBe(34000);

    const orochi2 = BOSS_BENCHMARKS.find((b) => b.id === "orochi-heroic-2");
    expect(orochi2?.nameVi).toContain("Yamata no Orochi Anh Hùng II");
    expect(orochi2?.elementBody).toBe("water");
    expect(orochi2?.hitboxTiles).toEqual([5, 5]);
    expect(orochi2?.hp).toBe(230_000_000);
    expect(orochi2?.atk).toBe(33399);
    expect(orochi2?.def).toBe(53127);
    expect(orochi2?.spd).toBe(24432);
    expect(orochi2?.blockPct).toBeCloseTo(9.1, 2);
    expect(orochi2?.baseMastery).toBe(32000);

    const orochi3 = BOSS_BENCHMARKS.find((b) => b.id === "orochi-heroic-3");
    expect(orochi3?.nameVi).toContain("Yamata no Orochi Anh Hùng III");
    expect(orochi3?.baseMastery).toBe(51000);

    const transcendent = BOSS_BENCHMARKS.find((b) => b.id === "holy-beast-transcendent");
    expect(transcendent?.nameVi).toContain("Thánh Thú Siêu Phàm");
    expect(transcendent?.baseMastery).toBe(110000);

    expect(BOSS_BENCHMARKS.some((b) => b.nameVi.includes("Gác Hoàng Tuyền Ác Mộng"))).toBe(true);
    expect(BOSS_BENCHMARKS.some((b) => b.nameVi.includes("Đấu Trường PvP Đồng Cấp"))).toBe(true);

    expect(RELIC_STAR_MULTIPLIERS.main).toEqual([1, 1.2, 1.4, 1.6, 1.8, 2.0, 4.0]);
    expect(RELIC_STAR_MULTIPLIERS.main[6]).toBe(4.0);
    expect(RELIC_STAR_MULTIPLIERS.elemental).toEqual([1, 1.1, 1.2, 1.3, 1.4, 1.5, 2.0]);
    expect(RELIC_STAR_MULTIPLIERS.displaySlotBonusPct).toBe(20);
    expect(RELIC_STAR_MULTIPLIERS.totalDisplaySlots).toBe(20);

    expect(FOOD_DIMINISHING_BRACKETS).toEqual([
      { minEat: 1, maxEat: 10, multiplier: 1.0 },
      { minEat: 11, maxEat: 30, multiplier: 0.5 },
      { minEat: 31, maxEat: 50, multiplier: 0.2 },
      { minEat: 51, maxEat: null, multiplier: 0.05 },
    ]);
  });

  it("exports Astral Pact milestones [88, 104, 128, 176, 200], S1 100 vs S2 27 star costs, curves, and stamina yields", () => {
    expect(ASTRAL_PACT_MILESTONES.map((m) => m.stars)).toEqual([88, 104, 128, 176, 200]);
    expect(SEASON_STAR_COSTS).toEqual({ S1: 100, S2: 27 });
    expect(PRIMOSTAR_UPGRADE_CURVES.gear.length).toBeGreaterThan(0);
    expect(PRIMOSTAR_UPGRADE_CURVES.skill.length).toBeGreaterThan(0);
    expect(PRIMOSTAR_UPGRADE_CURVES.relic.length).toBeGreaterThan(0);
    expect(STAMINA_YIELD_RATES.timeSandPerStamina).toBeGreaterThan(0);
    expect(STAMINA_YIELD_RATES.rawOrePerStamina).toBeGreaterThan(0);
  });

  it("updates CLASS_BRANCHES with official Funtap VN T4 names, >= 4 multi-scenario builds per branch, and ticket priorities", () => {
    expect(CLASS_BRANCHES).toHaveLength(4);

    const expectedT4Names: Record<string, string> = {
      knight: "Vệ Binh",
      duelist: "Kẻ Chinh Phục",
      sorcerer: "Kẻ Hủy Diệt",
      sage: "Kẻ Thống Trị",
    };

    for (const branch of CLASS_BRANCHES) {
      const t4Step = branch.evolution.find((e) => e.tier === "T4");
      expect(t4Step?.nameVi).toBe(expectedT4Names[branch.slug]);
      expect(branch.skillCombos.length).toBeGreaterThanOrEqual(4);

      const modes = new Set(branch.skillCombos.map((c) => c.mode));
      expect(modes.has("boss")).toBe(true);
      expect(modes.has("aoe")).toBe(true);
      expect(modes.has("pvp")).toBe(true);
      expect(modes.has("support")).toBe(true);

      expect(branch.ticketPriority.wishTargetVi.trim().length).toBeGreaterThan(0);
      expect(branch.ticketPriority.starPactTargetVi.trim().length).toBeGreaterThan(0);
      expect(branch.ticketPriority.holyBeastSwapNoteVi.trim().length).toBeGreaterThan(0);
    }
  });

  it("exports endgame equipment dungeons, sets, stone costs, and live VN Season 2 server day tracker", () => {
    expect(EQUIPMENT_SLOTS).toHaveLength(5);
    expect(ENDGAME_DUNGEONS.length).toBeGreaterThanOrEqual(2);
    expect(ENDGAME_GEAR_SETS.length).toBeGreaterThanOrEqual(3);
    expect(REFORGE_STONE_COSTS).toEqual([100, 300, 1200, 3200]);
    expect(MILA_INHERITANCE_STONE_COSTS).toEqual([300, 1200, 3200, 8000]);

    expect(VN_SEASON2_ANCHOR_ISO).toBe("2026-12-20T06:00:00+07:00");
    const statusDay50 = getVnServerStatus(new Date("2026-12-23T12:00:00+07:00"));
    expect(statusDay50.serverDay).toBe(50);
    expect(statusDay50.season).toBe("S2");
    expect(statusDay50.seasonDay).toBe(4);

    const statusAnchor = getVnServerStatus(new Date("2026-12-20T06:00:00+07:00"));
    expect(statusAnchor.serverDay).toBe(47);
    expect(statusAnchor.season).toBe("S2");
    expect(statusAnchor.seasonDay).toBe(1);

    const statusPreS2 = getVnServerStatus(new Date("2026-12-19T12:00:00+07:00"));
    expect(statusPreS2.serverDay).toBe(46);
    expect(statusPreS2.season).toBe("S1");
  });
});
