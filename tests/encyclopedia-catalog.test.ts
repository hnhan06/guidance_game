import { describe, expect, it } from "vitest";
import {
  CATALOG_COMPANIONS,
  CATALOG_FOOD,
  CATALOG_MONSTERS,
  CATALOG_RELICS,
  CATALOG_SKILLS,
  CLASS_BRANCHES,
  getAllEncyclopediaEntries,
  getEncyclopediaByCategory,
  getEncyclopediaEntry,
} from "@/database";
import { resolveGameAssetImage } from "@/database/game-assets";
import type {
  ClassBranchSlug,
  EncyclopediaCategory,
  TierId,
} from "@/database/types";

const ALL_CATEGORIES: EncyclopediaCategory[] = [
  "skills",
  "relics",
  "monsters",
  "equipment",
  "gems",
  "fantomons",
  "companions",
  "food",
  "codes",
];

describe("Task 2 — Full ~866-Item Funtap VN Encyclopedia Catalog & O(1) Index", () => {
  it("exports exact Funtap VN catalog counts (>=342 skills, >=261 relics, >=108 monsters, >=97 food, >=32 companions, >=866 total)", () => {
    expect(CATALOG_SKILLS.length).toBeGreaterThanOrEqual(342);
    expect(CATALOG_RELICS.length).toBeGreaterThanOrEqual(261);
    expect(CATALOG_MONSTERS.length).toBeGreaterThanOrEqual(108);
    expect(CATALOG_FOOD.length).toBeGreaterThanOrEqual(97);
    expect(CATALOG_COMPANIONS.length).toBeGreaterThanOrEqual(32);

    const allEntries = getAllEncyclopediaEntries();
    expect(allEntries.length).toBeGreaterThanOrEqual(866);

    for (const category of ALL_CATEGORIES) {
      const bucket = getEncyclopediaByCategory(category);
      expect(bucket.length).toBeGreaterThan(0);
    }
  });

  it("enforces unique slugs within every category and allows only local /images/game/ iconUrls", () => {
    for (const category of ALL_CATEGORIES) {
      const bucket = getEncyclopediaByCategory(category);
      const slugs = bucket.map((entry) => entry.slug);
      const uniqueSlugs = new Set(slugs);
      expect(uniqueSlugs.size).toBe(slugs.length);

      for (const entry of bucket) {
        expect(entry.nameVi.trim().length).toBeGreaterThan(0);
        expect(entry.nameEn.trim().length).toBeGreaterThan(0);
        expect(entry.summaryVi.trim().length).toBeGreaterThan(10);
        expect(entry.href).toBe(`/database/${category}/${entry.slug}`);
        if (entry.iconUrl !== undefined) {
          expect(entry.iconUrl).toMatch(/^\/images\/game\//);
        }
      }
    }
  });

  it("validates structured schema fields across skills, relics, monsters, food, and companions", () => {
    for (const skill of CATALOG_SKILLS) {
      expect(skill.slug.trim().length).toBeGreaterThan(0);
      expect(skill.nameVi.trim().length).toBeGreaterThan(0);
      expect(skill.nameEn.trim().length).toBeGreaterThan(0);
      expect(["technique", "arcana"]).toContain(skill.slotType);
      expect(["sorcerer", "sage", "duelist", "knight"]).toContain(skill.classBranch);
      expect(["T1", "T2", "T3", "T4"]).toContain(skill.tier);
      expect(skill.cooldownTurns).toBeGreaterThanOrEqual(0);
      expect(skill.hitCountEst).toBeGreaterThanOrEqual(0);
      expect(skill.rangeLabelVi.trim().length).toBeGreaterThan(0);
      expect(skill.tags.length).toBeGreaterThanOrEqual(1);
      expect(skill.effectSummaryVi.trim().length).toBeGreaterThan(12);
      expect(skill.metaUsageVi.trim().length).toBeGreaterThan(12);
      expect(["tested", "data_matched"]).toContain(skill.verificationTag);
      if (skill.iconUrl !== undefined) {
        expect(skill.iconUrl).toMatch(/^\/images\/game\/skills\//);
      }
    }

    for (const relic of CATALOG_RELICS) {
      expect(relic.slug.trim().length).toBeGreaterThan(0);
      expect(relic.nameVi.trim().length).toBeGreaterThan(0);
      expect(relic.nameEn.trim().length).toBeGreaterThan(0);
      expect(relic.regionVi.trim().length).toBeGreaterThan(0);
      expect(relic.mainStatLabel.trim().length).toBeGreaterThan(0);
      expect(relic.baseMainStat).toBeGreaterThan(0);
      expect(relic.maxMainStat6Star).toBeGreaterThanOrEqual(relic.baseMainStat);
      expect(relic.harmonyStat).toBeGreaterThanOrEqual(0);
      expect(relic.recommendedModes.length).toBeGreaterThanOrEqual(1);
      expect(relic.obtainSourceVi.trim().length).toBeGreaterThan(5);
      expect(relic.summaryVi.trim().length).toBeGreaterThan(12);
      if (relic.iconUrl !== undefined) {
        expect(relic.iconUrl).toMatch(/^\/images\/game\/relics\//);
      }
    }

    for (const monster of CATALOG_MONSTERS) {
      expect(monster.slug.trim().length).toBeGreaterThan(0);
      expect(monster.nameVi.trim().length).toBeGreaterThan(0);
      expect(monster.nameEn.trim().length).toBeGreaterThan(0);
      expect(["holy_beast", "dungeon_boss", "coop_boss", "elite", "normal"]).toContain(
        monster.kind
      );
      expect(monster.regionVi.trim().length).toBeGreaterThan(0);
      expect(monster.level).toBeGreaterThanOrEqual(1);
      expect(monster.combatPower).toBeGreaterThan(0);
      expect(monster.stats.hp).toBeGreaterThan(0);
      expect(monster.stats.atk).toBeGreaterThan(0);
      expect(monster.stats.def).toBeGreaterThan(0);
      expect(monster.stats.spd).toBeGreaterThan(0);
      expect(monster.stats.baseMastery).toBeGreaterThan(0);
      expect(monster.hitboxTiles).toHaveLength(2);
      expect(monster.dropsVi.length).toBeGreaterThanOrEqual(1);
      expect(monster.counterGuideVi.trim().length).toBeGreaterThan(12);
      if (monster.iconUrl !== undefined) {
        expect(monster.iconUrl).toMatch(/^\/images\/game\//);
      }
    }

    for (const food of CATALOG_FOOD) {
      expect(food.slug.trim().length).toBeGreaterThan(0);
      expect(food.nameVi.trim().length).toBeGreaterThan(0);
      expect(food.nameEn.trim().length).toBeGreaterThan(0);
      expect(["permanent", "combat_buff"]).toContain(food.category);
      expect(food.statType.trim().length).toBeGreaterThan(0);
      expect(food.basePctOrFlat.trim().length).toBeGreaterThan(0);
      expect(food.tenEatBonusVi.trim().length).toBeGreaterThan(5);
      expect(Array.isArray(food.ingredientsVi)).toBe(true);
      expect(food.summaryVi.trim().length).toBeGreaterThan(12);
      expect(["S", "A", "B"]).toContain(food.priorityTier);
    }

    for (const comp of CATALOG_COMPANIONS) {
      expect(comp.slug.trim().length).toBeGreaterThan(0);
      expect(comp.nameVi.trim().length).toBeGreaterThan(0);
      expect(comp.nameEn.trim().length).toBeGreaterThan(0);
      expect(comp.groupVi.trim().length).toBeGreaterThan(0);
      expect(comp.statType.trim().length).toBeGreaterThan(0);
      expect(comp.maxBonusPct).toBeGreaterThan(0);
      expect(comp.unlockRankVi.trim().length).toBeGreaterThan(0);
      expect(comp.favoriteGiftVi.trim().length).toBeGreaterThan(0);
      expect(comp.notebookVi.trim().length).toBeGreaterThan(0);
      expect(comp.summaryVi.trim().length).toBeGreaterThan(12);
      expect(["S", "A", "B"]).toContain(comp.priorityTier);
    }
  });

  it("includes the 3 Holy Beasts (griffin, flamoenix, yamata-no-orochi) with accurate Funtap VN hitbox & body element", () => {
    const griffin = CATALOG_MONSTERS.find((m) => m.slug === "griffin");
    const flamoenix = CATALOG_MONSTERS.find((m) => m.slug === "flamoenix");
    const orochi = CATALOG_MONSTERS.find((m) => m.slug === "yamata-no-orochi");

    expect(griffin).toBeDefined();
    expect(griffin?.kind).toBe("holy_beast");
    expect(griffin?.elementBody).toBe("wind");
    expect(griffin?.hitboxTiles).toEqual([4, 4]);

    expect(flamoenix).toBeDefined();
    expect(flamoenix?.kind).toBe("holy_beast");
    expect(flamoenix?.elementBody).toBe("fire");
    expect(flamoenix?.hitboxTiles).toEqual([4, 4]);

    expect(orochi).toBeDefined();
    expect(orochi?.kind).toBe("holy_beast");
    expect(orochi?.elementBody).toBe("water");
    expect(orochi?.hitboxTiles).toEqual([5, 5]);

    expect(getEncyclopediaEntry("monsters", "griffin")?.slug).toBe("griffin");
    expect(getEncyclopediaEntry("monsters", "griffin-bao-to")?.slug).toBe("griffin");
    expect(getEncyclopediaEntry("monsters", "flamoenix")?.slug).toBe("flamoenix");
    expect(getEncyclopediaEntry("monsters", "yamata-no-orochi")?.slug).toBe(
      "yamata-no-orochi"
    );
  });

  it("contains signature meta skills with matching classBranch, tier, and slotType", () => {
    const expectedSignatures: Array<{
      nameVi: string;
      aliasSlug: string;
      classBranch: ClassBranchSlug;
      tier: TierId;
      slotType: "technique" | "arcana";
    }> = [
      {
        nameVi: "Sấm Sét Thần",
        aliasSlug: "sam-set-than",
        classBranch: "sorcerer",
        tier: "T3",
        slotType: "technique",
      },
      {
        nameVi: "Lưỡi Đao Phán Quyết",
        aliasSlug: "luoi-dao-phan-quyet",
        classBranch: "duelist",
        tier: "T3",
        slotType: "arcana",
      },
      {
        nameVi: "Bóng Tối Kết Thúc",
        aliasSlug: "bong-toi-ket-thuc",
        classBranch: "sage",
        tier: "T3",
        slotType: "technique",
      },
      {
        nameVi: "Khiên Linh Quang Hồ",
        aliasSlug: "khien-linh-quang-ho",
        classBranch: "knight",
        tier: "T2",
        slotType: "technique",
      },
      {
        nameVi: "Hình Nhân Kết Nối",
        aliasSlug: "hinh-nhan-ket-noi",
        classBranch: "sage",
        tier: "T3",
        slotType: "technique",
      },
      {
        nameVi: "Phản Xạ Vector",
        aliasSlug: "phan-xa-vector",
        classBranch: "knight",
        tier: "T2",
        slotType: "arcana",
      },
    ];

    for (const sig of expectedSignatures) {
      const found = CATALOG_SKILLS.find((s) => s.nameVi === sig.nameVi);
      expect(found, `Expected signature skill ${sig.nameVi} in CATALOG_SKILLS`).toBeDefined();
      expect(found?.classBranch).toBe(sig.classBranch);
      expect(found?.tier).toBe(sig.tier);
      expect(found?.slotType).toBe(sig.slotType);

      const viaExact = getEncyclopediaEntry("skills", found!.slug);
      const viaBaseAlias = getEncyclopediaEntry("skills", sig.aliasSlug);
      expect(viaExact?.slug).toBe(found?.slug);
      expect(viaBaseAlias?.slug).toBe(found?.slug);
    }
  });

  it("supports O(1) lookup, returns undefined for missing slugs, and resolves CLASS_BRANCHES combo skillSlugs", () => {
    const firstSkill = CATALOG_SKILLS[0];
    const resolved = getEncyclopediaEntry("skills", firstSkill.slug);
    expect(resolved).toBeDefined();
    expect(resolved?.nameVi).toBe(firstSkill.nameVi);

    expect(getEncyclopediaEntry("skills", "non-existent")).toBeUndefined();
    expect(getEncyclopediaEntry("relics", "non-existent-relic")).toBeUndefined();
    expect(getEncyclopediaEntry("monsters", "missing-boss")).toBeUndefined();

    // Verify CLASS_BRANCHES skillCombos skillSlug aliases resolve cleanly
    for (const branch of CLASS_BRANCHES) {
      for (const combo of branch.skillCombos) {
        for (const slot of [...combo.activeSkills, ...combo.passiveCharms]) {
          if (slot.skillSlug) {
            const match = getEncyclopediaEntry("skills", slot.skillSlug);
            expect(
              match,
              `Expected CLASS_BRANCHES skillSlug "${slot.skillSlug}" (${slot.nameVi}) to resolve in skills catalog`
            ).toBeDefined();
          }
        }
      }
    }
  });

  it("prefers explicit imageSrc/iconUrl in resolveGameAssetImage and maps synced skill icons to /images/game/skills/", () => {
    expect(
      resolveGameAssetImage({
        slug: "sorcerer",
        category: "skills",
        element: "fire",
        imageSrc: "/images/game/skills/custom-skill.webp",
      })
    ).toBe("/images/game/skills/custom-skill.webp");

    const mappedSkills = CATALOG_SKILLS.filter((s) => Boolean(s.iconUrl));
    expect(mappedSkills.length).toBeGreaterThan(0);

    for (const skill of mappedSkills) {
      const resolved = resolveGameAssetImage({
        slug: skill.slug,
        category: "skills",
        element: skill.element,
        imageSrc: skill.iconUrl,
      });
      expect(resolved).toMatch(/^\/images\/game\/skills\//);
      expect(resolved).not.toMatch(/^\/images\/game\/skill-.*\.svg$/);
    }
  });
});
