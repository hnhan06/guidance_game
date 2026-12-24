import {
  ASTRAL_PACT_MILESTONES,
  PRIMOSTAR_UPGRADE_CURVES,
  SEASON_STAR_COSTS,
  STAMINA_YIELD_RATES,
} from "@/database/astralpact";
import type {
  AstralPactMilestone,
  PrimostarCalcInput,
  PrimostarCalcResult,
  PrimostarCurveBracket,
  PrimostarMaterialDeficitItem,
} from "@/database/types";

function safeNonNeg(val: number | undefined, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val)
    ? Math.max(0, val)
    : fallback;
}

function findBracket(
  brackets: PrimostarCurveBracket[],
  level: number
): PrimostarCurveBracket {
  const safeLv = Math.max(1, Math.floor(level));
  for (const b of brackets) {
    if (safeLv >= b.fromLevel && safeLv <= b.toLevel) {
      return b;
    }
  }
  return brackets[brackets.length - 1];
}

function selectRecommendedMilestone(
  currentStars: number,
  targetStars?: number
): AstralPactMilestone {
  const ref =
    targetStars !== undefined && Number.isFinite(targetStars)
      ? Math.max(currentStars, Math.round(targetStars))
      : currentStars + 1;

  for (const m of ASTRAL_PACT_MILESTONES) {
    if (m.stars >= ref) {
      return m;
    }
  }
  return ASTRAL_PACT_MILESTONES[ASTRAL_PACT_MILESTONES.length - 1];
}

export function calculatePrimostarPlan(
  input: PrimostarCalcInput
): PrimostarCalcResult {
  const season = input.season === "S2" ? "S2" : "S1";
  const starCostPerUnit = SEASON_STAR_COSTS[season];
  const currentStars = Math.floor(safeNonNeg(input.currentStars, 0));
  const avgGearLevel = Math.max(1, Math.floor(safeNonNeg(input.avgGearLevel, 60)));
  const avgSkillLevel = Math.max(1, Math.floor(safeNonNeg(input.avgSkillLevel, 40)));
  const avgRelicLevel = Math.max(1, Math.floor(safeNonNeg(input.avgRelicLevel, 30)));
  const daysRemaining = Math.floor(safeNonNeg(input.daysRemaining, 0));
  const dailyStamina = safeNonNeg(input.dailyStamina, 0);

  const recommendedMilestone = selectRecommendedMilestone(
    currentStars,
    input.targetStars
  );
  const targetStars =
    input.targetStars !== undefined && Number.isFinite(input.targetStars)
      ? Math.max(currentStars, Math.round(input.targetStars))
      : Math.max(currentStars, recommendedMilestone.stars);

  const starsNeeded = Math.max(0, targetStars - currentStars);
  const pointsNeeded = starsNeeded * starCostPerUnit;

  // Evaluate piecewise upgrade curves at current average levels
  const gearBracket = findBracket(PRIMOSTAR_UPGRADE_CURVES.gear, avgGearLevel);
  const skillBracket = findBracket(PRIMOSTAR_UPGRADE_CURVES.skill, avgSkillLevel);
  const relicBracket = findBracket(PRIMOSTAR_UPGRADE_CURVES.relic, avgRelicLevel);

  const relicStamPerUpgrade =
    relicBracket.materialCostPerLevel / STAMINA_YIELD_RATES.timeSandPerStamina;
  const relicPtsPerStam =
    relicBracket.pointsPerLevel / Math.max(1, relicStamPerUpgrade);

  const gearOreYieldCombined =
    STAMINA_YIELD_RATES.rawOrePerStamina +
    STAMINA_YIELD_RATES.refinedStonePerStamina;
  const gearStamPerUpgrade =
    gearBracket.materialCostPerLevel / Math.max(1, gearOreYieldCombined);
  const gearPtsPerStam =
    gearBracket.pointsPerLevel / Math.max(1, gearStamPerUpgrade);

  // Split points across passive skill upgrades (~18%) and active stamina-backed Relic/Gear upgrades (~82%)
  const skillPointsShare = Math.round(pointsNeeded * 0.18);
  const remainingPoints = Math.max(0, pointsNeeded - skillPointsShare);
  const relicWeight = relicPtsPerStam / Math.max(0.01, relicPtsPerStam + gearPtsPerStam);

  const relicPointsTarget = Math.round(remainingPoints * relicWeight);
  const gearPointsTarget = Math.max(0, remainingPoints - relicPointsTarget);

  const gearUpgradesNeeded =
    gearPointsTarget > 0
      ? Math.ceil(gearPointsTarget / Math.max(1, gearBracket.pointsPerLevel))
      : 0;
  const skillUpgradesNeeded =
    skillPointsShare > 0
      ? Math.ceil(skillPointsShare / Math.max(1, skillBracket.pointsPerLevel))
      : 0;
  const relicUpgradesNeeded =
    relicPointsTarget > 0
      ? Math.ceil(relicPointsTarget / Math.max(1, relicBracket.pointsPerLevel))
      : 0;

  const totalGearMatCost = gearUpgradesNeeded * gearBracket.materialCostPerLevel;
  const reqRawOre = Math.round(totalGearMatCost * 0.72);
  const reqRefinedStone = Math.round(totalGearMatCost * 0.12);
  const reqRolla =
    Math.round(totalGearMatCost * 0.35) +
    Math.round(skillUpgradesNeeded * skillBracket.materialCostPerLevel * 0.2);
  const reqBattleEssence =
    skillUpgradesNeeded * skillBracket.materialCostPerLevel;
  const reqTimeSand = relicUpgradesNeeded * relicBracket.materialCostPerLevel;

  const ownedRawOre = Math.floor(safeNonNeg(input.currentMaterials?.rawOre));
  const ownedRefined = Math.floor(safeNonNeg(input.currentMaterials?.refinedStone));
  const ownedRolla = Math.floor(safeNonNeg(input.currentMaterials?.rolla));
  const ownedEssence = Math.floor(safeNonNeg(input.currentMaterials?.battleEssence));
  const ownedTimeSand = Math.floor(safeNonNeg(input.currentMaterials?.timeSand));

  const materialDeficits: PrimostarMaterialDeficitItem[] = [
    {
      materialKey: "rawOre",
      labelVi: "Đá Thô",
      required: reqRawOre,
      current: ownedRawOre,
      deficit: Math.max(0, reqRawOre - ownedRawOre),
    },
    {
      materialKey: "refinedStone",
      labelVi: "Đá Tinh Luyện",
      required: reqRefinedStone,
      current: ownedRefined,
      deficit: Math.max(0, reqRefinedStone - ownedRefined),
    },
    {
      materialKey: "rolla",
      labelVi: "Rolla",
      required: reqRolla,
      current: ownedRolla,
      deficit: Math.max(0, reqRolla - ownedRolla),
    },
    {
      materialKey: "battleEssence",
      labelVi: "Tinh Hoa Chiến Trận",
      required: reqBattleEssence,
      current: ownedEssence,
      deficit: Math.max(0, reqBattleEssence - ownedEssence),
    },
    {
      materialKey: "timeSand",
      labelVi: "Cát Thời Gian",
      required: reqTimeSand,
      current: ownedTimeSand,
      deficit: Math.max(0, reqTimeSand - ownedTimeSand),
    },
  ];

  const sandDeficit = materialDeficits[4].deficit;
  const oreDeficit = materialDeficits[0].deficit;
  const refinedDeficit = materialDeficits[1].deficit;

  const sandStaminaNeeded =
    sandDeficit / STAMINA_YIELD_RATES.timeSandPerStamina;
  const ironStaminaNeeded = Math.max(
    oreDeficit / STAMINA_YIELD_RATES.rawOrePerStamina,
    refinedDeficit / STAMINA_YIELD_RATES.refinedStonePerStamina
  );

  const totalStaminaNeeded = sandStaminaNeeded + ironStaminaNeeded;

  let sandStaminaPct: number;
  if (totalStaminaNeeded > 0) {
    sandStaminaPct = Math.min(
      100,
      Math.max(0, Math.round((sandStaminaNeeded / totalStaminaNeeded) * 100))
    );
  } else {
    sandStaminaPct = Math.min(
      100,
      Math.max(0, Math.round(relicWeight * 100))
    );
  }
  const ironStaminaPct = 100 - sandStaminaPct;

  const estimatedDaysNeeded =
    totalStaminaNeeded <= 0
      ? 0
      : dailyStamina <= 0
        ? 999
        : Math.ceil(totalStaminaNeeded / dailyStamina);
  const withinSeasonFeasible = estimatedDaysNeeded <= daysRemaining;

  const isExactMilestone = ASTRAL_PACT_MILESTONES.some(
    (m) => m.stars === targetStars
  );

  let s1OverpushWarningVi: string | undefined;
  if (season === "S1" && starsNeeded > 0) {
    if (!isExactMilestone && targetStars > 88) {
      s1OverpushWarningVi = `CẢNH BÁO LÃNG PHÍ MÙA 1: Mục tiêu ${targetStars} sao đang nằm lẻ ngoài các mốc thưởng (88/104/128/176/200). Ở Mùa 1 mỗi sao tốn 100 điểm, trong khi sang Mùa 2 chỉ tốn 27 điểm/sao (~rẻ hơn 3,7 lần) — hãy dừng tròn ở mốc gần nhất và găm toàn bộ nguyên liệu!`;
    } else if (
      targetStars > 104 &&
      (input.spendTier !== "whale" || !withinSeasonFeasible || currentStars >= 104)
    ) {
      const safeHoldStop = currentStars >= 128 ? 128 : currentStars >= 104 ? 104 : 88;
      s1OverpushWarningVi = `CẢNH BÁO ĐẨY QUÁ MỐC MÙA 1 (${safeHoldStop}+ Sao): Mùa 1 yêu cầu 100 điểm/sao so với chỉ 27 điểm/sao ở Mùa 2 Xứ Rồng. Đẩy vượt mốc ${safeHoldStop}/128 sao lúc này làm thất thoát ~3,7 lần hiệu suất Đá Thô & Cát Thời Gian — khuyến nghị khóa kho tích sang Mùa 2!`;
    } else if (!withinSeasonFeasible) {
      s1OverpushWarningVi = `Không kịp chạm mốc ${targetStars} sao trong ${daysRemaining} ngày còn lại của Mùa 1 (cần ~${estimatedDaysNeeded} ngày). Tuyệt đối không xả lẻ ở tỷ giá 100 điểm/sao; hãy tích nguyên liệu sang Mùa 2 (27 điểm/sao)!`;
    }
  }

  const adviceVi =
    starsNeeded === 0
      ? `Đã đạt mốc ${targetStars} Sao Nguyên Thủy (${recommendedMilestone.tierLabelVi}). ${season === "S1" ? "Khóa hoàn toàn việc nâng lẻ để găm nguyên liệu sang Mùa 2 (27 điểm/sao)." : "Tiếp tục dồn Thể Lực nâng phôi Đỏ Xứ Rồng và Cổ Vật hệ chính."}`
      : withinSeasonFeasible
        ? `Cần ${pointsNeeded.toLocaleString("vi-VN")} điểm (${starCostPerUnit} điểm/sao) trong ~${estimatedDaysNeeded}/${daysRemaining} ngày: phân bổ Thể Lực ${sandStaminaPct}% Đào Cát Thời Gian • ${ironStaminaPct}% Đào Quặng/Sắt để chạm tròn mốc ${recommendedMilestone.stars} sao.`
        : `Thiếu Thể Lực để chạm ${targetStars} sao trước khi hết mùa (cần ~${estimatedDaysNeeded} ngày > ${daysRemaining} ngày còn lại) — ưu tiên giữ nguyên liệu ở mốc tròn hiện tại tránh hụt thưởng.`;

  return {
    recommendedMilestone,
    targetStars,
    starCostPerUnit,
    s1OverpushWarningVi,
    pointsNeeded,
    materialDeficits,
    sandStaminaPct,
    ironStaminaPct,
    estimatedDaysNeeded,
    withinSeasonFeasible,
    adviceVi,
  };
}
