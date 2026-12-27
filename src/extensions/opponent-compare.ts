import type { PowerAuditInput, RadarAxisScore } from "@/database/types";
import {
  estimateFallbackCombatStats,
  runMlPowerOptimization,
} from "./ml-power-optimizer";

export interface OpponentStatDelta {
  key: string;
  labelVi: string;
  unit: "flat" | "%";
  mine: number;
  opponent: number;
  gap: number;
  status: "ahead" | "even" | "behind";
}

export interface CatchUpStep {
  id: string;
  priority: "high" | "medium" | "low";
  titleVi: string;
  gapSummaryVi: string;
  actionVi: string;
  estimatedGainPct: number;
}

export interface OpponentComparisonReport {
  myDps: number;
  opponentDps: number;
  dpsRatioPct: number;
  myCpEfficiency: number;
  opponentCpEfficiency: number;
  statDeltas: OpponentStatDelta[];
  radarAxes: RadarAxisScore[];
  catchUpPlan: CatchUpStep[];
}

function makeDelta(
  key: string,
  labelVi: string,
  unit: "flat" | "%",
  mine: number,
  opponent: number
): OpponentStatDelta {
  const gap = Math.round((opponent - mine) * 100) / 100;
  const threshold = unit === "%" ? 0.5 : Math.max(10, opponent * 0.02);
  let status: "ahead" | "even" | "behind" = "even";
  if (gap > threshold) status = "behind";
  else if (gap < -threshold) status = "ahead";

  return { key, labelVi, unit, mine, opponent, gap, status };
}

function scaleAxisScore(mine: number, opponent: number): { mineScore: number; oppScore: number } {
  const peak = Math.max(1, mine, opponent);
  return {
    mineScore: Math.min(100, Math.max(10, Math.round((mine / peak) * 90))),
    oppScore: Math.min(100, Math.max(10, Math.round((opponent / peak) * 90))),
  };
}

export function compareWithOpponent(
  myInput: PowerAuditInput,
  opponentInput: PowerAuditInput,
  bossId?: string
): OpponentComparisonReport {
  const myNorm = estimateFallbackCombatStats(myInput);
  const oppNorm = estimateFallbackCombatStats(opponentInput);

  const myMl = runMlPowerOptimization(myInput, undefined, { bossId: bossId ?? myInput.targetBossId });
  const oppMl = runMlPowerOptimization(opponentInput, undefined, {
    bossId: bossId ?? myInput.targetBossId,
  });

  const myDps = myMl.bossEvaluation.effectiveDps;
  const opponentDps = oppMl.bossEvaluation.effectiveDps;
  const dpsRatioPct = opponentDps > 0 ? Math.round((myDps / opponentDps) * 1000) / 10 : 100;

  const isPhys = myNorm.classBranch === "duelist" || myNorm.classBranch === "knight";
  const oppIsPhys = oppNorm.classBranch === "duelist" || oppNorm.classBranch === "knight";

  const statDeltas: OpponentStatDelta[] = [
    makeDelta("combatPower", "Lực Chiến (LC)", "flat", myNorm.combatPower, oppNorm.combatPower),
    makeDelta("atkFlat", "Tấn Công (ATK)", "flat", myNorm.atk, oppNorm.atk),
    makeDelta(
      "masteryFlat",
      isPhys || oppIsPhys ? "Tinh Thông (Số phẳng)" : "Tinh Thông Nguyên Tố",
      "flat",
      myNorm.masteryFlat,
      oppNorm.masteryFlat
    ),
    makeDelta("critRatePct", "Tỷ Lệ Chí Mạng", "%", myNorm.critRatePct, oppNorm.critRatePct),
    makeDelta("critDmgPct", "Sát Thương Chí Mạng", "%", myNorm.critDmgPct, oppNorm.critDmgPct),
    makeDelta("accuracyPct", "Chính Xác", "%", myNorm.accuracyPct, oppNorm.accuracyPct),
    makeDelta("playerSpd", "Tốc Độ (SPD)", "flat", myNorm.spd, oppNorm.spd),
    makeDelta("defFlat", "Phòng Thủ (DEF)", "flat", myNorm.def, oppNorm.def),
    makeDelta("hpFlat", "Sinh Lực (HP)", "flat", myNorm.hp, oppNorm.hp),
    makeDelta("blockRatePct", "Tỷ Lệ Chặn", "%", myNorm.blockRatePct, oppNorm.blockRatePct),
    makeDelta("harmonyMain", "Hòa Hợp Hệ Chính", "flat", myNorm.harmonyMain, oppNorm.harmonyMain),
  ];

  const atkAxis = scaleAxisScore(myNorm.atk, oppNorm.atk);
  const masteryAxis = scaleAxisScore(myNorm.masteryFlat, oppNorm.masteryFlat);
  const critAxis = scaleAxisScore(
    myNorm.critRatePct * (myNorm.critDmgPct / 100),
    oppNorm.critRatePct * (oppNorm.critDmgPct / 100)
  );
  const spdAxis = scaleAxisScore(myNorm.spd, oppNorm.spd);
  const ehpAxis = scaleAxisScore(myNorm.hp + myNorm.def * 8, oppNorm.hp + oppNorm.def * 8);
  const harmonyAxis = scaleAxisScore(myNorm.harmonyMain, oppNorm.harmonyMain);

  const radarAxes: RadarAxisScore[] = [
    {
      id: "atk",
      labelVi: "Tấn Công",
      rawPlayerValue: myNorm.atk.toLocaleString("vi-VN"),
      rawBenchmarkValue: oppNorm.atk.toLocaleString("vi-VN"),
      playerPercentile: atkAxis.mineScore,
      topCohortPercentile: atkAxis.oppScore,
      targetPlayerPercentile: atkAxis.oppScore,
    },
    {
      id: "mastery",
      labelVi: "Tinh Thông",
      rawPlayerValue: myNorm.masteryFlat.toLocaleString("vi-VN"),
      rawBenchmarkValue: oppNorm.masteryFlat.toLocaleString("vi-VN"),
      playerPercentile: masteryAxis.mineScore,
      topCohortPercentile: masteryAxis.oppScore,
      targetPlayerPercentile: masteryAxis.oppScore,
    },
    {
      id: "crit",
      labelVi: "Chí Mạng",
      rawPlayerValue: `${myNorm.critRatePct}%`,
      rawBenchmarkValue: `${oppNorm.critRatePct}%`,
      playerPercentile: critAxis.mineScore,
      topCohortPercentile: critAxis.oppScore,
      targetPlayerPercentile: critAxis.oppScore,
    },
    {
      id: "spd",
      labelVi: "Tốc Độ",
      rawPlayerValue: myNorm.spd.toLocaleString("vi-VN"),
      rawBenchmarkValue: oppNorm.spd.toLocaleString("vi-VN"),
      playerPercentile: spdAxis.mineScore,
      topCohortPercentile: spdAxis.oppScore,
      targetPlayerPercentile: spdAxis.oppScore,
    },
    {
      id: "survivability",
      labelVi: "Sinh Tồn",
      rawPlayerValue: myNorm.hp.toLocaleString("vi-VN"),
      rawBenchmarkValue: oppNorm.hp.toLocaleString("vi-VN"),
      playerPercentile: ehpAxis.mineScore,
      topCohortPercentile: ehpAxis.oppScore,
      targetPlayerPercentile: ehpAxis.oppScore,
    },
    {
      id: "harmony",
      labelVi: "Hòa Hợp",
      rawPlayerValue: myNorm.harmonyMain.toLocaleString("vi-VN"),
      rawBenchmarkValue: oppNorm.harmonyMain.toLocaleString("vi-VN"),
      playerPercentile: harmonyAxis.mineScore,
      topCohortPercentile: harmonyAxis.oppScore,
      targetPlayerPercentile: harmonyAxis.oppScore,
    },
  ];

  // Build prioritized Catch-Up Plan
  const catchUpPlan: CatchUpStep[] = [];

  const masteryGap = oppNorm.masteryFlat - myNorm.masteryFlat;
  if (masteryGap > 200) {
    catchUpPlan.push({
      id: "catchup-mastery",
      priority: masteryGap > 1000 ? "high" : "medium",
      titleVi: "Bù chênh lệch Tinh Thông (Số phẳng)",
      gapSummaryVi: `Đang thua ${masteryGap.toLocaleString("vi-VN")} điểm Tinh Thông`,
      actionVi:
        "Ưu tiên dòng nền Tinh Thông trên Vũ khí, Vũ khí phụ & Giày; nâng Ngọc & Cổ Vật cộng Tinh Thông và đặt vào 20 ô Trưng Bày (+20%).",
      estimatedGainPct: Math.min(28, Math.round((masteryGap / Math.max(1000, myNorm.masteryFlat)) * 18 * 10) / 10),
    });
  }

  const atkGap = oppNorm.atk - myNorm.atk;
  if (atkGap > 2000) {
    catchUpPlan.push({
      id: "catchup-atk",
      priority: atkGap > 12000 ? "high" : "medium",
      titleVi: "Tăng Tấn Công (ATK) nền",
      gapSummaryVi: `Đang thua ${atkGap.toLocaleString("vi-VN")} ATK`,
      actionVi:
        "Đẩy mốc cường hóa Vũ khí / Nhẫn (+130/+160/+190), khảm Ngọc Công (2 Đỏ Đền + 3 Vàng Gác) và nâng đều Top 4 Fantomon.",
      estimatedGainPct: Math.min(30, Math.round((atkGap / Math.max(5000, myNorm.atk)) * 24 * 10) / 10),
    });
  }

  const critGap = oppNorm.critRatePct - myNorm.critRatePct;
  const critDmgGap = oppNorm.critDmgPct - myNorm.critDmgPct;
  if (critGap > 4 || critDmgGap > 15) {
    catchUpPlan.push({
      id: "catchup-crit",
      priority: critGap > 10 ? "high" : "medium",
      titleVi: "Bù Tỷ Lệ Chí Mạng % & ST Chí Mạng %",
      gapSummaryVi: `Thua ${Math.max(0, Math.round(critGap * 10) / 10)}% Tỷ Lệ CM & ${Math.max(0, Math.round(critDmgGap))}% ST CM`,
      actionVi:
        "Rương Cổ Vật Mythic chọn Tỷ Lệ Chí Mạng, giữ Ma Lực Tuôn Trào và ưu tiên Đồng Hành Lv 50 có cộng Chí Mạng.",
      estimatedGainPct: Math.min(22, Math.round((Math.max(0, critGap) * 0.8 + Math.max(0, critDmgGap) * 0.15) * 10) / 10),
    });
  }

  const accGap = oppNorm.accuracyPct - myNorm.accuracyPct;
  if (accGap > 3 && myNorm.accuracyPct < 30) {
    catchUpPlan.push({
      id: "catchup-accuracy",
      priority: "medium",
      titleVi: "Nâng Chính Xác % để giảm bị Chặn",
      gapSummaryVi: `Đang thua ${accGap.toFixed(1)}% Chính Xác`,
      actionVi:
        "Giữ Chính Xác ≥ 22–28% (tùy bậc Boss) qua dòng phụ trang bị & Đồng Hành Lv 50 để tránh mất sát thương do Boss Chặn đòn.",
      estimatedGainPct: Math.min(12, Math.round(accGap * 0.7 * 10) / 10),
    });
  }

  const spdGap = oppNorm.spd - myNorm.spd;
  if (spdGap > 800) {
    catchUpPlan.push({
      id: "catchup-spd",
      priority: "low",
      titleVi: "Thu hẹp chênh lệch Tốc Độ (SPD)",
      gapSummaryVi: `Đang thua ${spdGap.toLocaleString("vi-VN")} SPD`,
      actionVi:
        "Hoàn thành mốc +21% SPD từ Đồng Hành & 10 lần đầu Món Ăn để giữ nhịp hành động trước Boss/PvP mà không cần hy sinh Tinh Thông trên Giày.",
      estimatedGainPct: Math.min(10, Math.round((spdGap / Math.max(3000, myNorm.spd)) * 8 * 10) / 10),
    });
  }

  const harmonyGap = oppNorm.harmonyMain - myNorm.harmonyMain;
  if (harmonyGap > 250) {
    catchUpPlan.push({
      id: "catchup-harmony",
      priority: "medium",
      titleVi: "Dồn Hòa Hợp Hệ Chính",
      gapSummaryVi: `Đang thua ${harmonyGap.toLocaleString("vi-VN")} điểm Hòa Hợp`,
      actionVi:
        "Tập trung 100% 4 ô Cộng Hưởng vào hệ chính của nghề đang chơi, tránh chia lẻ điểm sang 4 hệ còn lại.",
      estimatedGainPct: Math.min(14, Math.round((harmonyGap / Math.max(500, myNorm.harmonyMain)) * 9 * 10) / 10),
    });
  }

  if (catchUpPlan.length === 0) {
    catchUpPlan.push({
      id: "catchup-ahead",
      priority: "low",
      titleVi: "Bạn đang ngang hoặc nhỉnh hơn đối thủ!",
      gapSummaryVi: "Các chỉ số chiến đấu cốt lõi đang cân bằng hoặc vượt trội",
      actionVi:
        "Tiếp tục tối ưu bộ 4 Kỹ Thuật + 4 Bí Thuật khắc hệ Boss và tích trữ Sao Mai / Tinh Thể cho Fantomon UR (Nyxarchon / Pandarial).",
      estimatedGainPct: 0,
    });
  }

  catchUpPlan.sort((a, b) => b.estimatedGainPct - a.estimatedGainPct);

  return {
    myDps,
    opponentDps,
    dpsRatioPct,
    myCpEfficiency: myMl.topServerEvaluation.cpEfficiencyScore,
    opponentCpEfficiency: oppMl.topServerEvaluation.cpEfficiencyScore,
    statDeltas,
    radarAxes,
    catchUpPlan: catchUpPlan.slice(0, 5),
  };
}
