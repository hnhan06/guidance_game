import { SEED_TOP_SERVER_PROFILES } from "@/database/top-server-seed";
import type {
  OutlierValidationResult,
  PowerAuditInput,
  TopServerProfile,
} from "@/database/types";
import {
  computeUnifiedEffectivePower,
  detectTierFromLevel,
  estimateExpectedAtkForLevel,
  estimateExpectedLcForLevel,
  estimateFallbackCombatStats,
  evaluateVsBoss,
  evaluateVsTopServer,
} from "./ml-power-optimizer";

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function computeNormalizedFeatureVector(input: PowerAuditInput): [number, number, number, number] {
  const state = estimateFallbackCombatStats(input);
  const safeLv = Math.max(1, state.level);
  const expLc = Math.max(1000, estimateExpectedLcForLevel(safeLv));
  const expAtk = Math.max(100, estimateExpectedAtkForLevel(safeLv, expLc));
  const expSpd = Math.max(1500, safeLv * 220);
  const effPower = Math.max(1, computeUnifiedEffectivePower(input));
  const expPower = Math.max(100, Math.pow(expLc, 0.78) * 1.6);

  return [
    Math.log(Math.max(1, state.combatPower) / expLc),
    Math.log(Math.max(1, state.atk) / expAtk),
    Math.log(Math.max(1, state.spd) / expSpd),
    Math.log(effPower / expPower),
  ];
}

export function validateProfilePlausibility(
  input: PowerAuditInput,
  characterName: string,
  serverTag: string,
  cohort: TopServerProfile[] = SEED_TOP_SERVER_PROFILES
): OutlierValidationResult {
  const errorsVi: string[] = [];

  const trimmedName = typeof characterName === "string" ? characterName.trim() : "";
  if (
    trimmedName.length < 2 ||
    trimmedName.length > 32 ||
    /[<>]/.test(trimmedName)
  ) {
    errorsVi.push("Tên nhân vật phải từ 2 đến 32 ký tự hợp lệ (không chứa ký tự HTML).");
  }

  const trimmedServer = typeof serverTag === "string" ? serverTag.trim() : "";
  if (!/^S[1-9][0-9]{0,3}$/.test(trimmedServer)) {
    errorsVi.push("Mã máy chủ (server) không hợp lệ — định dạng chuẩn là S1..S9999.");
  }

  // Non-negative & finite numeric checks
  const numericChecks: Array<[string, number | undefined]> = [
    ["Cấp độ", input.level],
    ["Lực Chiến", input.combatPower],
    ["Ngày Server", input.serverDay],
    ["Tấn Công (ATK)", input.atkFlat],
    ["Phòng Thủ (DEF)", input.defFlat],
    ["Sinh Lực (HP)", input.hpFlat],
    ["Tốc Độ (SPD)", input.playerSpd],
    ["SPD Boss", input.bossSpd],
    ["Tỷ Lệ Chí Mạng", input.critRatePct],
    ["Sát Thương Chí Mạng", input.critDmgPct],
    ["Chính Xác", input.accuracyPct],
    ["Tỷ Lệ Chặn", input.blockRatePct],
    ["BUFF ST", input.buffDmgPct],
    ["Kháng ST", input.dmgResPct],
    ["BUFF Trị Liệu", input.healBuffPct],
    ["Tinh Thông Nguyên Tố", input.elementalMasteryFlat],
    ["Tinh Thông Vật Lý", input.physicalMasteryFlat],
    ["Hòa Hợp Gió", input.harmonyWind],
    ["Hòa Hợp Nước", input.harmonyWater],
    ["Hòa Hợp Lửa", input.harmonyFire],
    ["Hòa Hợp Ánh Sáng", input.harmonyLight],
    ["Hòa Hợp Bóng Tối", input.harmonyDark],
  ];

  for (const [labelVi, val] of numericChecks) {
    if (val === undefined) continue;
    if (typeof val !== "number" || !Number.isFinite(val)) {
      errorsVi.push(`Chỉ số ${labelVi} không hợp lệ.`);
    } else if (val < 0) {
      errorsVi.push(`Chỉ số ${labelVi} không được nhận giá trị âm.`);
    }
  }

  // Secondary combat fields: reject negatives and enforce physical upper bounds
  const secondaryChecks: Array<[string, number | undefined, number]> = [
    ["Tăng ST Với Quái Vật", input.monsterDmgPct, 250],
    ["Kháng ST Từ Quái", input.monsterDmgResPct, 100],
    ["Kháng Chí Mạng", input.critResPct, 150],
    ["Kháng Chặn ST", input.blockDmgResPct, 250],
    ["Kháng Nguyên Tố", input.elementalResFlat, 250_000],
    ["Kháng Vật Lý", input.physicalResFlat, 250_000],
    ["Trúng Hiệu Quả", input.effectHitFlat, 150_000],
    ["Kháng Hiệu Quả", input.effectResFlat, 150_000],
    ["Tinh Thông Nguyên Tố (%)", input.elementalMasteryPct, 600],
  ];
  for (const [labelVi, val, max] of secondaryChecks) {
    if (val === undefined) continue;
    if (typeof val !== "number" || !Number.isFinite(val)) {
      errorsVi.push(`Chỉ số ${labelVi} không hợp lệ.`);
    } else if (val < 0) {
      errorsVi.push(`Chỉ số ${labelVi} không được nhận giá trị âm.`);
    } else if (val > max) {
      errorsVi.push(`Chỉ số ${labelVi} vượt giới hạn tối đa trong game (${max.toLocaleString("vi-VN")}).`);
    }
  }

  // Hard game-physics bounds
  if (!Number.isFinite(input.level) || input.level < 1 || input.level > 180) {
    errorsVi.push("Cấp độ nhân vật nằm ngoài giới hạn cho phép (Cấp 1 – 180).");
  }
  if (!Number.isFinite(input.serverDay) || input.serverDay < 1 || input.serverDay > 400) {
    errorsVi.push("Ngày mở Server phải nằm trong khoảng 1 – 400.");
  }
  if (
    !Number.isFinite(input.combatPower) ||
    input.combatPower < 1000 ||
    input.combatPower > 150_000_000
  ) {
    errorsVi.push("Lực Chiến nằm ngoài ngưỡng hợp lệ (1.000 – 150.000.000 LC).");
  }

  if (Number.isFinite(input.critRatePct) && input.critRatePct > 100) {
    errorsVi.push("Tỷ Lệ Chí Mạng vượt trần vật lý trong game (0% – 100%).");
  }
  if (input.critDmgPct !== undefined && Number.isFinite(input.critDmgPct) && input.critDmgPct > 450) {
    errorsVi.push("Sát Thương Chí Mạng vượt ngưỡng vật lý tối đa (450%).");
  }
  if (Number.isFinite(input.accuracyPct) && input.accuracyPct > 115) {
    errorsVi.push("Chính Xác vượt trần vật lý khả thi (0% – 115%).");
  }
  if (Number.isFinite(input.blockRatePct) && input.blockRatePct > 180) {
    errorsVi.push("Tỷ Lệ Chặn trên bảng vượt trần vật lý khả thi (0% – 180%).");
  }
  if (input.buffDmgPct !== undefined && Number.isFinite(input.buffDmgPct) && input.buffDmgPct > 220) {
    errorsVi.push("BUFF ST % vượt giới hạn tối đa trong game.");
  }
  if (input.dmgResPct !== undefined && Number.isFinite(input.dmgResPct) && input.dmgResPct > 95) {
    errorsVi.push("Kháng ST % vượt giới hạn tối đa (95%).");
  }

  // Level-calibrated Combat Power & ATK plausibility checks
  if (
    Number.isFinite(input.level) &&
    input.level >= 1 &&
    input.level <= 180 &&
    Number.isFinite(input.combatPower) &&
    input.combatPower >= 1000
  ) {
    const expectedLc = estimateExpectedLcForLevel(input.level);
    const cpRatio = input.combatPower / Math.max(1, expectedLc);
    if (cpRatio < 0.15 || cpRatio > 6.5) {
      errorsVi.push(
        `Lực Chiến (${Math.round(input.combatPower).toLocaleString("vi-VN")} LC) không tương xứng với giới hạn vật lý ở Cấp ${Math.round(input.level)}.`
      );
    }

    if (input.atkFlat !== undefined && Number.isFinite(input.atkFlat) && input.atkFlat >= 0) {
      const expectedAtkAtLv = estimateExpectedAtkForLevel(input.level, expectedLc);
      const atkRatio = input.atkFlat / Math.max(1, expectedAtkAtLv);
      if (atkRatio < 0.15 || atkRatio > 6.5) {
        errorsVi.push(
          `Chỉ số Tấn Công (${Math.round(input.atkFlat).toLocaleString("vi-VN")}) lệch khỏi biên độ vật lý của Cấp ${Math.round(input.level)}.`
        );
      }

      // Implied stat-weighted CP check (power-law inverse matching game CP^0.72 scaling)
      const state = estimateFallbackCombatStats(input);
      const equivStatBudget =
        state.atk * 0.52 +
        state.def * 0.32 +
        state.hp * 0.022 +
        state.spd * 0.16 +
        (state.masteryFlat + state.harmonyTotal) * 0.45;
      const impliedCp = Math.pow(Math.max(50, equivStatBudget), 1 / 0.72) * 0.55;
      const impliedRatio = input.combatPower / Math.max(1, impliedCp);
      if (impliedRatio < 0.35 || impliedRatio > 2.8) {
        errorsVi.push(
          "Tổng Lực Chiến khai báo lệch quá xa so với tổng chỉ số thực tế trên bảng thuộc tính."
        );
      }
    }
  }

  // Robust MAD-scaled diagonal Mahalanobis distance
  const safeCohort =
    Array.isArray(cohort) && cohort.length > 0 ? cohort : SEED_TOP_SERVER_PROFILES;
  const tier = detectTierFromLevel(input.level);
  const tierPeers = safeCohort.filter((p) => p.tier === tier);
  const refPool = tierPeers.length >= 4 ? tierPeers : safeCohort;

  const playerVec = computeNormalizedFeatureVector(input);
  let mahalanobisDistance = 0;

  if (refPool.length > 0) {
    const peerVecs = refPool.map((p) => computeNormalizedFeatureVector(p.stats));
    let distSq = 0;
    for (let j = 0; j < 4; j++) {
      const col = peerVecs.map((v) => v[j]);
      const med = median(col);
      const absDevs = col.map((v) => Math.abs(v - med));
      const scaledMad = Math.max(0.55, 1.4826 * median(absDevs));
      const z = (playerVec[j] - med) / scaledMad;
      distSq += z * z;
    }
    mahalanobisDistance = Math.round(Math.sqrt(Math.max(0, distSq)) * 100) / 100;
    if (mahalanobisDistance > 4.5 && errorsVi.length === 0) {
      errorsVi.push(
        `Hồ sơ có phân bố chỉ số bất thường (khoảng cách Mahalanobis ${mahalanobisDistance} > 4,5) so với nhóm người chơi cùng bậc ${tier}.`
      );
    }
  }

  const bossEval = evaluateVsBoss(input);
  const serverEval = evaluateVsTopServer(input, safeCohort);

  return {
    valid: errorsVi.length === 0,
    errorsVi,
    mahalanobisDistance: Number.isFinite(mahalanobisDistance) ? mahalanobisDistance : 0,
    computedEffectiveDps: bossEval.effectiveDps,
    computedCpEfficiency: serverEval.cpEfficiencyScore,
  };
}
