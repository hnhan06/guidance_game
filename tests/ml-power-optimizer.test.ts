import { describe, expect, it } from "vitest";
import { SEED_TOP_SERVER_PROFILES } from "@/database";
import type { PowerAuditInput } from "@/database/types";
import {
  calculatePrimostarPlan,
  evaluateSixThresholds,
  evaluateVsBoss,
  evaluateVsTopServer,
  recommendCounterfactualUpgrades,
  runMlPowerOptimization,
  validateProfilePlausibility,
} from "@/extensions/registry";

function collectNonFinitePaths(value: unknown, path = "root"): string[] {
  if (typeof value === "number") {
    return Number.isFinite(value) ? [] : [`${path}=${String(value)}`];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, idx) => collectNonFinitePaths(item, `${path}[${idx}]`));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) =>
      collectNonFinitePaths(v, `${path}.${k}`)
    );
  }
  return [];
}

const baseLv100Sorcerer: PowerAuditInput = {
  level: 100,
  combatPower: 2_350_000,
  serverDay: 44,
  classBranch: "sorcerer",
  budget: "mid",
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
  monsterDmgPct: 12,
  monsterDmgResPct: 10,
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

describe("Task 4 — Physics-Informed Tabular ML Power Optimizer, Outlier Gate & Primostar", () => {
  it("1. models ATK vs Mastery crossover between Griffin (11k BaseMastery) and Orochi Heroic III (51k BaseMastery)", () => {
    const vsGriffin = evaluateVsBoss(baseLv100Sorcerer, "griffin");
    const vsOrochi3 = evaluateVsBoss(baseLv100Sorcerer, "orochi-heroic-3");

    expect(vsGriffin.marginalGradients).toHaveLength(7);
    expect(vsOrochi3.marginalGradients).toHaveLength(7);

    const griffinAtkGrad = vsGriffin.marginalGradients.find((g) => g.statKey === "atkFlat");
    const griffinMasteryGrad = vsGriffin.marginalGradients.find(
      (g) => g.statKey === "masteryFlat"
    );
    expect(griffinAtkGrad).toBeDefined();
    expect(griffinMasteryGrad).toBeDefined();
    expect(griffinMasteryGrad!.dpsGainPct).toBeGreaterThan(griffinAtkGrad!.dpsGainPct);
    expect(vsGriffin.atkVsMasteryVerdict).toBe("mastery_favored");

    const orochiAtkGrad = vsOrochi3.marginalGradients.find((g) => g.statKey === "atkFlat");
    const orochiMasteryGrad = vsOrochi3.marginalGradients.find(
      (g) => g.statKey === "masteryFlat"
    );
    expect(orochiAtkGrad).toBeDefined();
    expect(orochiMasteryGrad).toBeDefined();
    expect(orochiAtkGrad!.dpsGainPct).toBeGreaterThan(orochiMasteryGrad!.dpsGainPct);
    expect(vsOrochi3.atkVsMasteryVerdict).toBe("atk_favored");
  });

  it("2. applies Knight +36% active Shield Block (Khiên Linh Quang Hồ) to reach 100% effective PvE Block at 66% sheet Block", () => {
    const knightWithShield: PowerAuditInput = {
      ...baseLv100Sorcerer,
      classBranch: "knight",
      atkFlat: 44_000,
      defFlat: 58_000,
      hpFlat: 1_250_000,
      blockRatePct: 66,
      critRatePct: 22,
      equippedLoadout: {
        techniques: [
          "dung-khi-dang-trao",
          "nhay-dap-pha-giap",
          "khien-linh-quang-ho",
          "tram-pha-tinh",
        ],
        arcana: [
          "phan-xa-vector",
          "tinh-thong-chan-don",
          "giap-sat-kien-co",
          "hoi-phuc-khi-chan",
        ],
        mainFantomonId: "aegiswing",
      },
    };

    const pveWithShield = evaluateVsBoss(knightWithShield, "underworld-pavilion-nightmare");
    expect(pveWithShield.effectiveBlockOrHitPct).toBe(100);

    const knightWithoutShield: PowerAuditInput = {
      ...knightWithShield,
      equippedLoadout: {
        techniques: ["dung-khi-dang-trao", "nhay-dap-pha-giap"],
        arcana: ["giap-sat-kien-co"],
        mainFantomonId: "ironback",
      },
    };
    const pveWithoutShield = evaluateVsBoss(
      knightWithoutShield,
      "underworld-pavilion-nightmare"
    );
    expect(pveWithoutShield.effectiveBlockOrHitPct).toBe(66);
    expect(pveWithShield.survivabilityEhp).toBeGreaterThan(
      pveWithoutShield.survivabilityEhp
    );
  });

  it("3. Ridge Fake-CP detector scores an inflated-SPD/HealBuff build significantly lower than an equal-LC high-Crit/Mastery DPS build", () => {
    const realDpsBuild: PowerAuditInput = {
      ...baseLv100Sorcerer,
      combatPower: 2_400_000,
      atkFlat: 68_000,
      elementalMasteryFlat: 5200,
      critRatePct: 65,
      critDmgPct: 165,
      accuracyPct: 32,
      playerSpd: 20_500,
      healBuffPct: 0,
    };

    const bloatedFakeCpBuild: PowerAuditInput = {
      ...baseLv100Sorcerer,
      combatPower: 2_400_000,
      atkFlat: 34_000,
      elementalMasteryFlat: 1200,
      critRatePct: 11,
      critDmgPct: 55,
      accuracyPct: 8,
      playerSpd: 46_000,
      healBuffPct: 18,
      harmonyLight: 650,
      harmonyDark: 640,
      harmonyFire: 620,
      harmonyWater: 610,
      harmonyWind: 600,
    };

    const realEval = evaluateVsTopServer(realDpsBuild, SEED_TOP_SERVER_PROFILES);
    const fakeEval = evaluateVsTopServer(bloatedFakeCpBuild, SEED_TOP_SERVER_PROFILES);

    expect(realEval.cpEfficiencyScore).toBeGreaterThan(fakeEval.cpEfficiencyScore + 25);
    expect(fakeEval.fakeCpRatioPct).toBeGreaterThan(realEval.fakeCpRatioPct);
    expect(fakeEval.fakeCpDiagnosisVi.some((msg) => /SPD|Trị Liệu|Hòa Hợp|Chí Mạng/i.test(msg))).toBe(
      true
    );
  });

  it("4. delivers 80 calibrated SEED_TOP_SERVER_PROFILES, Weighted k-NN (k=5), 6-Axis Radar (0..99.9), 1-vs-1 diff, and Top 5 counterfactuals in <50ms", () => {
    expect(SEED_TOP_SERVER_PROFILES).toHaveLength(80);

    const byClass = new Map<string, number>();
    const byTier = new Map<string, number>();
    for (const p of SEED_TOP_SERVER_PROFILES) {
      byClass.set(p.classBranch, (byClass.get(p.classBranch) ?? 0) + 1);
      byTier.set(p.tier, (byTier.get(p.tier) ?? 0) + 1);
      expect(p.isSeed).toBe(true);
      expect(p.serverTag).toMatch(/^S([1-9]|1[0-9]|20)$/);
    }
    expect(byClass.get("sorcerer")).toBe(20);
    expect(byClass.get("sage")).toBe(20);
    expect(byClass.get("duelist")).toBe(20);
    expect(byClass.get("knight")).toBe(20);
    expect(byTier.get("T1")).toBe(20);
    expect(byTier.get("T2")).toBe(20);
    expect(byTier.get("T3")).toBe(20);
    expect(byTier.get("T4")).toBe(20);

    const targetSorcerer = SEED_TOP_SERVER_PROFILES.find(
      (p) => p.classBranch === "sorcerer" && p.tier === "T4" && p.spendTier === "whale"
    )!;
    expect(targetSorcerer).toBeDefined();

    const fullReport = runMlPowerOptimization(
      baseLv100Sorcerer,
      SEED_TOP_SERVER_PROFILES,
      { bossId: "orochi-heroic-3", compareTargetId: targetSorcerer.id }
    );

    expect(fullReport.executionMs).toBeGreaterThanOrEqual(0);
    expect(fullReport.executionMs).toBeLessThan(50);

    const { topServerEvaluation, counterfactualUpgrades } = fullReport;
    expect(topServerEvaluation.radarAxes).toHaveLength(6);
    for (const axis of topServerEvaluation.radarAxes) {
      expect(axis.playerPercentile).toBeGreaterThanOrEqual(0);
      expect(axis.playerPercentile).toBeLessThanOrEqual(99.9);
      expect(axis.topCohortPercentile).toBeGreaterThanOrEqual(0);
      expect(axis.topCohortPercentile).toBeLessThanOrEqual(99.9);
      expect(axis.targetPlayerPercentile).toBeDefined();
      expect(axis.targetPlayerPercentile!).toBeGreaterThanOrEqual(0);
      expect(axis.targetPlayerPercentile!).toBeLessThanOrEqual(99.9);
    }

    expect(topServerEvaluation.nearestNeighbors).toHaveLength(5);
    for (let i = 1; i < topServerEvaluation.nearestNeighbors.length; i++) {
      expect(topServerEvaluation.nearestNeighbors[i - 1].similarityPct).toBeGreaterThanOrEqual(
        topServerEvaluation.nearestNeighbors[i].similarityPct
      );
    }

    expect(topServerEvaluation.oneVsOneDiff).toBeDefined();
    expect(topServerEvaluation.oneVsOneDiff!.targetProfile.id).toBe(targetSorcerer.id);
    expect(topServerEvaluation.oneVsOneDiff!.statDeltas.length).toBeGreaterThanOrEqual(5);
    expect(topServerEvaluation.oneVsOneDiff!.fantomonComparisonVi.length).toBeGreaterThan(10);

    expect(counterfactualUpgrades).toHaveLength(5);
    for (let i = 1; i < counterfactualUpgrades.length; i++) {
      expect(counterfactualUpgrades[i - 1].projectedDpsGainPct).toBeGreaterThanOrEqual(
        counterfactualUpgrades[i].projectedDpsGainPct
      );
    }
  });

  it("5. Review Focus #1: handles zero/extreme stats (atkFlat=0, combatPower=0, level=0), 1-item cohort, empty cohort, and legacy omitted atkFlat with 0 NaNs/Infinities", () => {
    const zeroInput: PowerAuditInput = {
      ...baseLv100Sorcerer,
      level: 0,
      combatPower: 0,
      serverDay: 0,
      atkFlat: 0,
      defFlat: 0,
      hpFlat: 0,
      playerSpd: 0,
      bossSpd: 0,
      critRatePct: 0,
      critDmgPct: 0,
      accuracyPct: 0,
      blockRatePct: 0,
      elementalMasteryFlat: 0,
      elementalMasteryPct: 0,
      harmonyLight: 0,
      harmonyDark: 0,
      harmonyFire: 0,
      harmonyWater: 0,
      harmonyWind: 0,
      equippedLoadout: { techniques: [], arcana: [] },
    };

    const singleCohortReport = runMlPowerOptimization(zeroInput, [
      SEED_TOP_SERVER_PROFILES[0],
    ]);
    expect(collectNonFinitePaths(singleCohortReport)).toEqual([]);

    const emptyCohortReport = runMlPowerOptimization(zeroInput, []);
    expect(collectNonFinitePaths(emptyCohortReport)).toEqual([]);

    const legacyOmittedFlat: PowerAuditInput = {
      ...baseLv100Sorcerer,
      atkFlat: undefined,
      defFlat: undefined,
      hpFlat: undefined,
      elementalMasteryFlat: undefined,
      elementalMasteryPct: 115,
    };
    const legacyBossEval = evaluateVsBoss(legacyOmittedFlat, "griffin");
    expect(legacyBossEval.effectiveDps).toBeGreaterThan(0);
    expect(collectNonFinitePaths(legacyBossEval)).toEqual([]);

    const cfZero = recommendCounterfactualUpgrades(
      zeroInput,
      singleCohortReport.bossEvaluation,
      singleCohortReport.topServerEvaluation
    );
    expect(collectNonFinitePaths(cfZero)).toEqual([]);
  });

  it("6. Review Focus #2: validateProfilePlausibility accepts all 80 seed profiles and rejects impossible/troll inputs", () => {
    for (const seed of SEED_TOP_SERVER_PROFILES) {
      const check = validateProfilePlausibility(
        seed.stats,
        seed.characterName,
        seed.serverTag,
        SEED_TOP_SERVER_PROFILES
      );
      expect(check.valid, `Seed ${seed.id} failed: ${check.errorsVi.join("; ")}`).toBe(true);
      expect(check.errorsVi).toHaveLength(0);
      expect(Number.isFinite(check.mahalanobisDistance)).toBe(true);
    }

    const lv25MegaCp = validateProfilePlausibility(
      { ...baseLv100Sorcerer, level: 25, combatPower: 95_000_000 },
      "TrollLv25",
      "S1",
      SEED_TOP_SERVER_PROFILES
    );
    expect(lv25MegaCp.valid).toBe(false);
    expect(lv25MegaCp.errorsVi.length).toBeGreaterThan(0);

    const impossibleCrit = validateProfilePlausibility(
      { ...baseLv100Sorcerer, critRatePct: 250 },
      "CritHacker",
      "S2",
      SEED_TOP_SERVER_PROFILES
    );
    expect(impossibleCrit.valid).toBe(false);
    expect(impossibleCrit.errorsVi.some((e) => /Chí Mạng/i.test(e))).toBe(true);

    const badServerTag = validateProfilePlausibility(
      baseLv100Sorcerer,
      "BadServer",
      "HACK",
      SEED_TOP_SERVER_PROFILES
    );
    expect(badServerTag.valid).toBe(false);
    expect(badServerTag.errorsVi.some((e) => /máy chủ|server/i.test(e))).toBe(true);

    const negativeStats = validateProfilePlausibility(
      { ...baseLv100Sorcerer, atkFlat: -5000, accuracyPct: -10 },
      "NegStat",
      "S3",
      SEED_TOP_SERVER_PROFILES
    );
    expect(negativeStats.valid).toBe(false);
    expect(negativeStats.errorsVi.length).toBeGreaterThan(0);
  });

  it("7. calculatePrimostarPlan flags S1 over-push past 104/128 (100 vs 27 pts/star) and outputs % Đào Cát + % Đào Sắt === 100", () => {
    const s1Overpush = calculatePrimostarPlan({
      season: "S1",
      currentStars: 104,
      targetStars: 135,
      avgGearLevel: 110,
      avgSkillLevel: 65,
      avgRelicLevel: 42,
      daysRemaining: 8,
      dailyStamina: 360,
      currentMaterials: {
        rawOre: 12_000,
        refinedStone: 1500,
        rolla: 8000,
        battleEssence: 6000,
        timeSand: 9000,
      },
    });

    expect(s1Overpush.starCostPerUnit).toBe(100);
    expect(s1Overpush.s1OverpushWarningVi).toBeDefined();
    expect(s1Overpush.s1OverpushWarningVi!).toMatch(/100.*27|27.*100/);
    expect(s1Overpush.sandStaminaPct + s1Overpush.ironStaminaPct).toBe(100);
    expect(s1Overpush.materialDeficits).toHaveLength(5);

    const s2Plan = calculatePrimostarPlan({
      season: "S2",
      currentStars: 104,
      targetStars: 176,
      avgGearLevel: 125,
      avgSkillLevel: 75,
      avgRelicLevel: 50,
      daysRemaining: 25,
      dailyStamina: 480,
    });
    expect(s2Plan.starCostPerUnit).toBe(27);
    expect(s2Plan.s1OverpushWarningVi).toBeUndefined();
    expect(s2Plan.sandStaminaPct + s2Plan.ironStaminaPct).toBe(100);

    // Optional T4 checks on evaluateSixThresholds
    const defaultSix = evaluateSixThresholds({
      classBranch: "sorcerer",
      budget: "light",
      totalClassLevel: 48,
      t2ClassLevel: 16,
      dawnium: 3500,
      fateFruits: 240,
      petCrystals: 65,
      elementalMasteryPct: 120,
      blockRatePct: 10,
      critRatePct: 45,
      accuracyPct: 24,
    });
    expect(defaultSix.items).toHaveLength(6);
    expect(defaultSix.score).toBe(100);

    const withT4 = evaluateSixThresholds({
      classBranch: "sorcerer",
      budget: "light",
      totalClassLevel: 48,
      t2ClassLevel: 16,
      dawnium: 3500,
      fateFruits: 240,
      petCrystals: 65,
      elementalMasteryPct: 120,
      blockRatePct: 10,
      critRatePct: 45,
      accuracyPct: 24,
      includeT4Checks: true,
    });
    expect(withT4.items.length).toBeGreaterThan(6);
  });
});
