import { CLASS_BRANCHES } from "@/database/classes";
import { LC_BENCHMARKS } from "@/database/roadmap";
import type {
  AuditSeverity,
  CpRecoveryStage,
  GachaDecision,
  InventoryVerdict,
  PowerAuditInput,
  PowerAuditReport,
  StatBenchmarkItem,
  StatBenchmarkStatus,
  TierId,
} from "@/database/types";
import { calculateSpdAnalysis } from "./spd-calculator";
import { calculateTreasureProgress } from "./treasure-tracker";

export function parseGameNumber(raw: string | number): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  const cleaned = raw.trim().toLowerCase().replace(/,/g, "").replace(/\s+/g, "");
  if (!cleaned) return 0;
  const match = cleaned.match(/^(-?\d+(?:\.\d+)?)([km])?$/);
  if (!match) {
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  const num = Number(match[1]);
  const suffix = match[2];
  if (suffix === "k") return Math.round(num * 1000);
  if (suffix === "m") return Math.round(num * 1000000);
  return num;
}

function detectTier(level: number): TierId {
  if (level >= 106) return "T4";
  if (level >= 82) return "T3";
  if (level >= 44) return "T2";
  return "T1";
}

function interpolateExpectedLc(level: number): number {
  const safeLevel = Math.max(1, level);
  if (safeLevel < 44) {
    // T1 early scaling estimate up to ~120k at Lv 44
    return Math.round((safeLevel / 44) * 120000);
  }
  const first = LC_BENCHMARKS[0]; // Lv 53 -> 190k
  const last = LC_BENCHMARKS[LC_BENCHMARKS.length - 1]; // Lv 92 -> 1.45M
  if (safeLevel <= first.minLevel) {
    const t = (safeLevel - 44) / (first.minLevel - 44);
    return Math.round(120000 + t * (first.targetLc - 120000));
  }
  if (safeLevel >= last.minLevel) {
    const extraLevels = safeLevel - last.minLevel;
    return Math.round(last.targetLc + extraLevels * 65000);
  }
  for (let i = 0; i < LC_BENCHMARKS.length - 1; i++) {
    const a = LC_BENCHMARKS[i];
    const b = LC_BENCHMARKS[i + 1];
    if (safeLevel >= a.minLevel && safeLevel <= b.minLevel) {
      const t = (safeLevel - a.minLevel) / (b.minLevel - a.minLevel);
      return Math.round(a.targetLc + t * (b.targetLc - a.targetLc));
    }
  }
  return first.targetLc;
}

function clampFillPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function safeNonNeg(value: number | undefined): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : 0;
}

const CRIT_TIER_BANDS: Record<TierId, [number, number]> = {
  T1: [10, 20],
  T2: [18, 30],
  T3: [30, 50],
  T4: [45, 65],
};

const ACCURACY_TIER_BANDS: Record<TierId, [number, number]> = {
  T1: [15, 25],
  T2: [15, 25],
  T3: [25, 40],
  T4: [25, 40],
};

const MASTERY_TIER_FLOORS: Record<TierId, number> = {
  T1: 300,
  T2: 700,
  T3: 1500,
  T4: 2800,
};

export function buildStatBenchmarks(
  rawInput: PowerAuditInput,
  detectedTier: TierId,
  combatPower: number,
  expectedLcForLevel: number,
  lcRatioPct: number,
  branchNameVi: string,
  elementVi: string
): StatBenchmarkItem[] {
  const items: StatBenchmarkItem[] = [];

  // 1. Combat Power (LC)
  let lcStatus: StatBenchmarkStatus = "optimal";
  let lcStatusLabel = "Chuẩn nhịp";
  if (lcRatioPct < 80) {
    lcStatus = "critical_low";
    lcStatusLabel = "Hụt mạnh";
  } else if (lcRatioPct < 95) {
    lcStatus = "low";
    lcStatusLabel = "Hơi thấp";
  } else if (lcRatioPct > 125) {
    lcStatus = "excess";
    lcStatusLabel = "Vượt nhịp";
  }
  items.push({
    id: "lc",
    label: `Lực Chiến (${detectedTier})`,
    currentDisplay: `${combatPower.toLocaleString("vi-VN")} LC (${lcRatioPct}%)`,
    targetDisplay: `~${expectedLcForLevel.toLocaleString("vi-VN")} LC (95–125%)`,
    status: lcStatus,
    statusLabel: lcStatusLabel,
    fillPct: clampFillPct(lcRatioPct),
    sourceNote: "Mốc tiến độ Cẩm nang VN & TapTap theo cấp độ nhân vật.",
    actionTip:
      lcRatioPct < 95
        ? "Kéo nhanh bằng 4 ô Cổ Vật 1 nguyên tố, Ngọc bậc cao (1,5x) và bố cục Ảo Thú 100/50/20."
        : "Đã đạt/vượt mốc LC chuẩn — ưu tiên chuyển hóa sang Sát Thương Thực thay vì nuôi LC ảo.",
  });

  // 2. Speed (SPD)
  const playerSpd = safeNonNeg(rawInput.playerSpd);
  const bossSpd = safeNonNeg(rawInput.bossSpd);
  if (bossSpd > 0) {
    const ratio = playerSpd / bossSpd;
    const ratioRounded = Math.round(ratio * 100) / 100;
    let spdStatus: StatBenchmarkStatus = "optimal";
    let spdStatusLabel = "Tối ưu";
    let spdTip = "Giữ SPD trong vùng 1.0x–1.99x so với Boss để đánh trước mà không lãng phí dòng phụ.";
    if (ratio < 1.0) {
      spdStatus = "low";
      spdStatusLabel = "Chậm hơn Boss";
      spdTip = "Bổ sung SPD từ Giày/Ngọc/Ảo Thú để vượt ngưỡng ≥ 1.0x SPD của Boss.";
    } else if (ratio >= 2.0) {
      spdStatus = "excess";
      spdStatusLabel = "Dư SPD (LC ảo)";
      spdTip =
        "Cảnh báo LC ảo: chỉ 8 SPD ≈ 25 LC nhưng không tăng sát thương mỗi đòn. Chuyển bớt dòng SPD dư tại Micaela sang Chí Mạng / Tinh Thông.";
    }
    items.push({
      id: "spd",
      label: "Tốc Độ (SPD vs Boss)",
      currentDisplay: `${playerSpd.toLocaleString("vi-VN")} (${ratioRounded}x Boss)`,
      targetDisplay: "1.0x – 1.99x SPD Boss",
      status: spdStatus,
      statusLabel: spdStatusLabel,
      fillPct: clampFillPct((ratio / 2) * 100),
      sourceNote: "TapTap & Bahamut: 8 SPD ≈ 25 LC — vượt 2.0x dễ tạo LC ảo.",
      actionTip: spdTip,
    });
  } else {
    items.push({
      id: "spd",
      label: "Tốc Độ (SPD vs Boss)",
      currentDisplay: `${playerSpd.toLocaleString("vi-VN")} SPD`,
      targetDisplay: "Nhập SPD Boss để đo tỷ lệ",
      status: "optimal",
      statusLabel: "Chưa nhập SPD Boss",
      fillPct: 50,
      sourceNote: "TapTap & Bahamut: 8 SPD ≈ 25 LC — giữ tỷ lệ 1.0x–1.99x so với Boss.",
      actionTip: "Nhập SPD của Boss ải hiện tại để kiểm tra ngưỡng ra chiêu và tránh dư LC ảo.",
    });
  }

  // 3. Class-specific core combat stats
  if (rawInput.classBranch !== "knight") {
    // 3a. Crit Rate
    const [critMin, critMax] = CRIT_TIER_BANDS[detectedTier];
    const critVal = safeNonNeg(rawInput.critRatePct);
    let critStatus: StatBenchmarkStatus = "optimal";
    let critStatusLabel = "Đạt chuẩn";
    if (critVal < critMin * 0.5) {
      critStatus = "critical_low";
      critStatusLabel = "Cực thấp";
    } else if (critVal < critMin) {
      critStatus = "low";
      critStatusLabel = "Thiếu";
    }
    items.push({
      id: "crit",
      label: `Tỷ Lệ Chí Mạng (${detectedTier})`,
      currentDisplay: `${critVal}%`,
      targetDisplay: `${critMin}–${critMax}%`,
      status: critStatus,
      statusLabel: critStatusLabel,
      fillPct: clampFillPct((critVal / critMax) * 100),
      sourceNote: "Prydwen & Cẩm nang VN: Mốc Chí Mạng DPS theo bậc T1–T4.",
      actionTip:
        critStatus === "optimal"
          ? "Chí Mạng đạt mốc bậc hiện tại — đảm bảo đi kèm Chính Xác đủ cao để không bị Boss Chặn mất Bạo Kích."
          : "Kéo gấp từ Rương Cổ Vật Mythic (chọn Tỷ Lệ Chí Mạng), Đồng Hành Lv 50 và chuyển dòng phụ trang bị.",
    });

    // 3b. Accuracy
    const [accMin, accMax] = ACCURACY_TIER_BANDS[detectedTier];
    const accVal = safeNonNeg(rawInput.accuracyPct);
    let accStatus: StatBenchmarkStatus = "optimal";
    let accStatusLabel = "Đạt chuẩn";
    if (accVal < 8) {
      accStatus = "critical_low";
      accStatusLabel = "Cực thấp";
    } else if (accVal <= 10 || accVal < accMin) {
      accStatus = "low";
      accStatusLabel = "Thiếu";
    }
    items.push({
      id: "accuracy",
      label: `Chính Xác (${detectedTier})`,
      currentDisplay: `${accVal}%`,
      targetDisplay: `${accMin}–${accMax}%`,
      status: accStatus,
      statusLabel: accStatusLabel,
      fillPct: clampFillPct((accVal / accMax) * 100),
      sourceNote: "Prydwen: Thứ tự xét đòn Né → Chặn → Chí Mạng; Chính Xác chống Boss Chặn.",
      actionTip:
        accStatus === "optimal"
          ? "Chính Xác ổn định — giúp đòn đánh xuyên Chặn và mở khóa toàn bộ sát thương Chí Mạng."
          : "Bổ sung Chính Xác % từ Đồng Hành Lv 50 & dòng phụ trang bị (đừng nhầm với Trúng Hiệu Quả).",
    });

    // 3c. Mastery
    const masteryFloor = MASTERY_TIER_FLOORS[detectedTier];
    const isDuelist = rawInput.classBranch === "duelist";
    const masteryVal = isDuelist
      ? safeNonNeg(rawInput.physicalMasteryFlat)
      : safeNonNeg(rawInput.elementalMasteryFlat);
    let masteryStatus: StatBenchmarkStatus = "optimal";
    let masteryStatusLabel = "Đạt chuẩn";
    if (masteryVal < masteryFloor * 0.5) {
      masteryStatus = "critical_low";
      masteryStatusLabel = "Cực thấp";
    } else if (masteryVal < masteryFloor) {
      masteryStatus = "low";
      masteryStatusLabel = "Thiếu";
    }
    items.push({
      id: "mastery",
      label: isDuelist ? `Tinh Thông Vật Lý (${detectedTier})` : `Tinh Thông Nguyên Tố (${detectedTier})`,
      currentDisplay: `${masteryVal.toLocaleString("vi-VN")} điểm`,
      targetDisplay: `≥ ${masteryFloor.toLocaleString("vi-VN")} điểm`,
      status: masteryStatus,
      statusLabel: masteryStatusLabel,
      fillPct: clampFillPct((masteryVal / masteryFloor) * 100),
      sourceNote: "Cẩm nang VN: Dòng nền Vũ Khí, Vũ Khí Phụ & Giày ưu tiên Tinh Thông.",
      actionTip:
        masteryStatus === "optimal"
          ? "Tinh Thông đạt sàn bậc hiện tại — tiếp tục giữ dòng nền chuẩn khi đổi đồ mới."
          : "Ưu tiên dòng nền Tinh Thông trên Vũ Khí, Vũ Khí Phụ & Giày (Chuyển Dòng miễn phí tại Micaela).",
    });
  } else {
    // Knight: Block Rate
    const blockVal = safeNonNeg(rawInput.blockRatePct);
    const blockOk = blockVal > 100;
    items.push({
      id: "block",
      label: "Tỷ Lệ Chặn (Kỵ Sĩ)",
      currentDisplay: `${blockVal}%`,
      targetDisplay: "> 100%",
      status: blockOk ? "optimal" : "critical_low",
      statusLabel: blockOk ? "Đạt chuẩn" : "Chưa vượt 100%",
      fillPct: clampFillPct((blockVal / 110) * 100),
      sourceNote: "Prydwen & TapTap: Chặn > 100% vô hiệu hóa Chí Mạng Boss và giảm 50% ST nhận.",
      actionTip: blockOk
        ? "Đã vượt ngưỡng 100% Chặn — tiếp tục củng cố Thủ, Kháng ST % và 2 bộ kháng."
        : "Bắt buộc đẩy Tỷ Lệ Chặn vượt 100% ngay để chặn đòn và hủy Chí Mạng Boss.",
    });
  }

  // 4. Boss Multiplier (BUFF ST + Monster DMG)
  const buffDmg = safeNonNeg(rawInput.buffDmgPct);
  const monsterDmg = safeNonNeg(rawInput.monsterDmgPct);
  const bossMultLow = buffDmg < 6 || monsterDmg < 4;
  items.push({
    id: "boss_mult",
    label: "Hệ số Boss (BUFF ST / ST Quái)",
    currentDisplay: `BUFF ${buffDmg}% • Quái ${monsterDmg}%`,
    targetDisplay: "BUFF ≥ 6% • Quái ≥ 4%",
    status: bossMultLow ? "low" : "optimal",
    statusLabel: bossMultLow ? "Cần bổ sung" : "Tốt",
    fillPct: clampFillPct(((Math.min(buffDmg, 6) / 6 + Math.min(monsterDmg, 4) / 4) / 2) * 100),
    sourceNote: "Nhân thẳng sát thương lên Boss (Đồng Hành Lv 20, Khám Phá 100%, Guild).",
    actionTip: bossMultLow
      ? "Nâng toàn bộ Đồng Hành lên Lv 20, hoàn thành 100% Khám Phá Bản Đồ và nâng BUFF Guild."
      : "Hệ số nhân Boss đạt mức tốt — tiếp tục duy trì khi mở bản đồ mới.",
  });

  // 5. Elemental & Physical Resistance (T2+)
  if (detectedTier !== "T1") {
    const elemRes = safeNonNeg(rawInput.elementalResFlat);
    const physRes = safeNonNeg(rawInput.physicalResFlat);
    const noRes = elemRes === 0 && physRes === 0;
    items.push({
      id: "resistance",
      label: `Kháng Nguyên Tố / Vật Lý (${detectedTier})`,
      currentDisplay: `NT ${elemRes.toLocaleString("vi-VN")} • VL ${physRes.toLocaleString("vi-VN")}`,
      targetDisplay: "Có đủ 2 dòng kháng (Mũ NT / Áo VL)",
      status: noRes ? "critical_low" : "optimal",
      statusLabel: noRes ? "Trống 0 kháng" : "Đã có kháng",
      fillPct: noRes ? 0 : clampFillPct((elemRes > 0 ? 50 : 0) + (physRes > 0 ? 50 : 0)),
      sourceNote: "Cẩm nang VN: Mũ lấy Kháng Nguyên Tố, Áo Giáp lấy Kháng Vật Lý.",
      actionTip: noRes
        ? "Chuẩn bị ngay Mũ Kháng Nguyên Tố & Áo Giáp Kháng Vật Lý (2 bộ kháng) để không bị Boss sốc chết ở tầng cao."
        : "Đã có nền kháng — giữ sẵn 2 bộ kháng linh hoạt khi đẩy ải chênh 20–25% LC.",
    });
  }

  // 6. Wasted Heal Buff (non-Sage with healBuffPct >= 5)
  const healBuff = safeNonNeg(rawInput.healBuffPct);
  if (rawInput.classBranch !== "sage" && healBuff >= 5) {
    items.push({
      id: "heal_wasted",
      label: "BUFF Trị Liệu (Dòng lệch nghề)",
      currentDisplay: `+${healBuff}%`,
      targetDisplay: "0% (không dùng cho " + branchNameVi + ")",
      status: "wasted",
      statusLabel: "LC Ảo / Dư",
      fillPct: 100,
      sourceNote: "Cẩm nang VN: Chuyển Dòng cùng mùa tại thợ rèn Micaela miễn phí.",
      actionTip: `Trang bị đang dính +${healBuff}% BUFF Trị Liệu trên ${branchNameVi}. Vào Micaela chuyển dòng miễn phí sang Tinh Thông / Chí Mạng / Chính Xác!`,
    });
  }

  // 7. Wasted Harmony Spread (>= 3 non-zero harmonies and max / total < 0.35)
  const harmonyValues = [
    safeNonNeg(rawInput.harmonyWind),
    safeNonNeg(rawInput.harmonyWater),
    safeNonNeg(rawInput.harmonyFire),
    safeNonNeg(rawInput.harmonyLight),
    safeNonNeg(rawInput.harmonyDark),
  ];
  const nonZeroHarmonies = harmonyValues.filter((v) => v > 0);
  if (nonZeroHarmonies.length >= 3) {
    const maxH = Math.max(...nonZeroHarmonies);
    const totalH = nonZeroHarmonies.reduce((acc, v) => acc + v, 0);
    if (totalH > 0 && maxH / totalH < 0.35) {
      const sharePct = Math.round((maxH / totalH) * 100);
      items.push({
        id: "harmony_spread",
        label: "Hòa Hợp Cổ Vật (Dàn trải 5 hệ)",
        currentDisplay: `Hệ cao nhất chỉ chiếm ${sharePct}%`,
        targetDisplay: "Dồn 1 nguyên tố chính (" + elementVi + ")",
        status: "wasted",
        statusLabel: "LC Ảo / Dư",
        fillPct: 100,
        sourceNote: "TapTap & Reddit: Quy tắc Cổ Vật 1 nguyên tố & 4 ô Cộng Hưởng.",
        actionTip: `Dồn nâng tối đa 4 ô Cộng Hưởng của 1 nguyên tố chính (${elementVi}) thay vì nâng dàn trải 5 hệ.`,
      });
    }
  }

  return items;
}

export function buildCpRecoveryPlan(
  lcRatioPct: number,
  detectedTier: TierId,
  branchNameVi: string,
  elementVi: string
): CpRecoveryStage[] {
  if (lcRatioPct < 95) {
    return [
      {
        stage: 1,
        title: "Kéo ngay hôm nay (0 tốn Dawnium)",
        badge: "Giai đoạn 1 • Tức thì",
        actions: [
          `Vào thợ rèn Micaela Chuyển Dòng miễn phí các món cùng mùa về đúng dòng nền ${branchNameVi} (loại bỏ dòng LC ảo như BUFF Trị Liệu / SPD dư).`,
          "Sắp lại đội hình Ảo Thú theo chuẩn 100% Main / 50% Sub ×3 / 20% Collection — dồn cấp đều cho Top 4 con đang xuất trận.",
          `Khóa cứng 4 ô Cộng Hưởng Cổ Vật vào đúng 1 nguyên tố chính (${elementVi}) thay vì chia lẻ 5 hệ.`,
          "Gắn kín Ngọc bậc cao nhất theo quy luật hệ số 1,5x mỗi bậc (1 Hồng Ngọc bậc cao luôn vượt trội Đá Hắc Diện thấp bậc).",
        ],
      },
      {
        stage: 2,
        title: "Kéo mạnh trong tuần",
        badge: "Giai đoạn 2 • 3–7 ngày",
        actions: [
          "Đẩy Xe Đẩy (Cart): giữ Gỗ & Đá luôn cao hơn Cát Thời Gian, Quặng Thô & Rolla từ 10–15 cấp (~20–30%).",
          "Bán sớm mảnh trang bị trung gian dư lên Nhà Đấu Giá kiếm Dawnium quay Cổ Vật (tránh để mở hầm ngục mới bị khóa giao dịch).",
          "Tích đủ 6 lượt Phó Bản (mua 2 lượt/ngày, nhịn 1 ngày trước khi mở ải mới) và đi cùng người thật/bang hội thay vì bot.",
        ],
      },
      {
        stage: 3,
        title: "Mẹo vượt tường ải chênh 20–25% LC",
        badge: "Giai đoạn 3 • Đẩy ải",
        actions: [
          "Áp dụng combo Tượng tăng sức mạnh + Thức Ăn công/thủ + thử lại 4–5 lần lấy nhịp RNG đẹp để vượt tường ải chênh 20–25% LC.",
          "Chuẩn bị 2 bộ trang bị kháng: Mũ Kháng Nguyên Tố và Áo Giáp Kháng Vật Lý để thay linh hoạt theo loại sát thương của Boss.",
          "Thu hoạch EXP Giường đúng 1 lần ngay trước giờ reset ngày (sau khi đã đẩy tầng ải cao nhất, trước trần 36 giờ).",
        ],
      },
    ];
  }

  return [
    {
      stage: 1,
      title: "Chuyển hóa LC sang Sát Thương Thực",
      badge: "Giai đoạn 1 • Tối ưu chỉ số",
      actions: [
        `Rà soát bảng thuộc tính ${branchNameVi}: lọc bỏ dòng LC ảo (SPD ≥ 2.0x Boss, dòng lệch nghề) bằng Chuyển Dòng miễn phí tại Micaela.`,
        "Đảm bảo bộ 3 chỉ số Boss DPS (Chí Mạng, Chính Xác, Tinh Thông) hoặc Chặn > 100% (Kỵ Sĩ) đạt chuẩn bậc " + detectedTier + ".",
        "Nâng toàn bộ Đồng Hành lên Lv 20 và hoàn thành 100% Khám Phá Bản Đồ để tối đa hóa BUFF ST % & ST Quái %.",
      ],
    },
    {
      stage: 2,
      title: "Tối ưu Cổ Vật, Ngọc & Ảo Thú",
      badge: "Giai đoạn 2 • Tích lũy lõi",
      actions: [
        `Duy trì 4 ô Cộng Hưởng Cổ Vật 1 nguyên tố (${elementVi}) và chuyển vùng quay khi đạt 50–70% tiến độ vương quốc hiện tại.`,
        "Nâng Ngọc theo luật 1,5x mỗi bậc (áp dụng Tích Bảo Hiểm / Pity Building ở giai đoạn T3–T4).",
        "Gom 60 + 60 Tinh Thể cho Ảo Thú Thần Thoại chủ lực (Nyxarchon / Pandarial / Aegiswing) vượt mốc cấp 108.",
      ],
    },
    {
      stage: 3,
      title: "Giữ kỷ luật tài nguyên & chuẩn bị chuyển bậc",
      badge: "Giai đoạn 3 • Dài hạn",
      actions: [
        "Tuân thủ mốc dừng 48 / 16 cho Stellatie & khóa Vé Mảnh Kỹ Năng chờ T3 Lv 82; giữ sàn 3.000 Dawnium săn Kèo Molly giảm 40–50%.",
        "Tích 200–300 Trái Định Mệnh cho Lucky Bingo và đủ 3.240 Năng Lượng Bí Bảo mới xả trọn 5 tầng.",
        "Luôn giữ sẵn 2 bộ kháng (Mũ Kháng Nguyên Tố / Áo Kháng Vật Lý) + combo Tượng & Thức Ăn để vượt sớm các ải mới mở.",
      ],
    },
  ];
}

export function analyzeCurrentPower(rawInput: PowerAuditInput): PowerAuditReport {
  const level = Math.max(1, Number.isFinite(rawInput.level) ? Math.floor(rawInput.level) : 1);
  const combatPower = Math.max(0, Number.isFinite(rawInput.combatPower) ? Math.floor(rawInput.combatPower) : 0);
  const totalClassLevel = Math.max(0, rawInput.totalClassLevel || 0);
  const t2ClassLevel = Math.max(0, rawInput.t2ClassLevel || 0);
  const dawnium = Math.max(0, rawInput.dawnium || 0);
  const stellatie = Math.max(0, rawInput.stellatie || 0);
  const skillTickets = Math.max(0, rawInput.skillTickets || 0);
  const fateFruits = Math.max(0, rawInput.fateFruits || 0);
  const petCrystals = Math.max(0, rawInput.petCrystals || 0);
  const aurodrasilEnergy = Math.max(0, rawInput.aurodrasilEnergy || 0);
  const spareGearShards = Math.max(0, rawInput.spareGearShards || 0);
  const relicRollPct = Math.min(100, Math.max(0, rawInput.relicRollPct || 0));

  const detectedTier = detectTier(level);
  const expectedLcForLevel = interpolateExpectedLc(level);
  const lcRatioPct = expectedLcForLevel > 0 ? Math.round((combatPower / expectedLcForLevel) * 100) : 100;

  let lcStatus: AuditSeverity = "good";
  let lcVerdictTitle = "Lực Chiến Chuẩn Nhịp Tiến Độ";
  let lcVerdictSummary = `Ở Cấp ${level} (${detectedTier}), mốc tham chiếu khoảng ${expectedLcForLevel.toLocaleString("vi-VN")} LC. Tài khoản của bạn đạt ~${lcRatioPct}% mốc chuẩn — tập trung chuyển hóa sang Sát Thương Thực thay vì nuôi LC ảo.`;

  if (lcRatioPct < 80) {
    lcStatus = "critical";
    lcVerdictTitle = "Đang Hụt Lực Chiến So Với Cấp Độ";
    lcVerdictSummary = `Ở Cấp ${level} (${detectedTier}), bạn đang đạt ${combatPower.toLocaleString("vi-VN")} / ~${expectedLcForLevel.toLocaleString("vi-VN")} LC (${lcRatioPct}%). Cần bổ sung ngay bậc Ngọc, 4 ô Cộng Hưởng Cổ Vật 1 nguyên tố và áp dụng combo Tượng + Thức ăn để vượt ải chênh 20–25% LC.`;
  } else if (lcRatioPct < 95) {
    lcStatus = "warn";
    lcVerdictTitle = "Hơi Chậm Nhịp Nhẹ (Có Thể Vượt Ải Bằng Mẹo)";
    lcVerdictSummary = `Ở Cấp ${level} (${detectedTier}), bạn đạt ~${lcRatioPct}% mốc tham chiếu (${expectedLcForLevel.toLocaleString("vi-VN")} LC). Hoàn toàn có thể vượt ải chênh 20–25% LC bằng Tượng + Thức ăn + thử lại 4–5 lần và tối ưu dòng nền.`;
  }

  const branch = CLASS_BRANCHES.find((c) => c.slug === rawInput.classBranch) ?? CLASS_BRANCHES[0];
  const spdAnalysis = calculateSpdAnalysis(rawInput.playerSpd, rawInput.bossSpd);
  const treasure = calculateTreasureProgress(aurodrasilEnergy);

  // 1. Real Power Actions (Not Fake CP)
  const realPowerActions: string[] = [
    `Chuẩn hóa Dòng Nền (${branch.nameVi}): ${branch.primarySubstat} Nhớ rằng đồ phẩm Lam chuẩn dòng nền mạnh hơn đồ phẩm cao lệch dòng (Chuyển Dòng cùng mùa tại thợ rèn Micaela miễn phí).`,
    `Cổ Vật 1 Nguyên Tố: ${branch.relicFocus} Rương Mythic chọn ${branch.mythicRelicPick}.`,
    `Bậc Ngọc 1,5x: 1 viên Hồng Ngọc cao hơn 1 bậc luôn vượt trội Đá Hắc Diện thấp bậc. Tuyệt đối không ép chỉ số Máu/Thủ rời rạc gây LC ảo.`,
  ];

  if (rawInput.classBranch === "sorcerer") {
    const emFlat = rawInput.elementalMasteryFlat ?? 0;
    if (rawInput.elementalMasteryPct >= 100 || emFlat >= 1000) {
      realPowerActions.push(
        `Tinh Thông Nguyên Tố tốt (${emFlat > 0 ? `${emFlat.toLocaleString("vi-VN")} điểm` : `${rawInput.elementalMasteryPct}%`}): Khi đánh Boss hãy đổi Nguyên Tố Hòa Hợp → Bí Thuật Sấm Sét; tháo Ảo Ảnh Hư Không nếu đi cùng Kỵ Sĩ.`
      );
    } else {
      realPowerActions.push(
        `Tinh Thông Nguyên Tố hiện tại (${emFlat > 0 ? `${emFlat.toLocaleString("vi-VN")} điểm` : `${rawInput.elementalMasteryPct}%`}): Tiếp tục ưu tiên dòng nền Tinh Thông Nguyên Tố trên Vũ Khí, Vũ Khí Phụ & Giày.`
      );
    }
  } else if (rawInput.classBranch === "knight") {
    realPowerActions.push(
      rawInput.blockRatePct > 100
        ? `Tỷ Lệ Chặn ${rawInput.blockRatePct}% (> 100%): Đạt ngưỡng vô hiệu hóa Chí Mạng Boss, tiếp tục tối ưu Thủ, Kháng ST % & Kháng Nguyên Tố/Vật Lý.`
        : `Tỷ Lệ Chặn hiện tại ${rawInput.blockRatePct}% (≤ 100%): Ưu tiên đẩy vượt 100% ngay để trừ Chính Xác Boss và giảm 50% sát thương nhận vào.`
    );
  } else if (rawInput.classBranch === "duelist") {
    const pmFlat = rawInput.physicalMasteryFlat ?? 0;
    realPowerActions.push(
      `Tinh Thông Vật Lý (${pmFlat.toLocaleString("vi-VN")} điểm) & Chí Mạng (${rawInput.critRatePct}%): Ưu tiên dòng nền Tinh Thông Vật Lý để tối đa hóa cú nổ 10 tầng Blade of Judgment.`
    );
  } else {
    realPowerActions.push(
      `Hiền Triết (Chính Xác ${rawInput.accuracyPct}% • Trúng Hiệu Quả ${(rawInput.effectHitFlat ?? 0).toLocaleString("vi-VN")}): Lưu ý Trúng Hiệu Quả giúp gắn Ăn Mòn/debuff, còn Chính Xác % mới là chỉ số chống Boss Chặn đòn!`
    );
  }

  // Exact in-game Boss DPS diagnostics (from real VN attribute sheet)
  if (rawInput.classBranch !== "knight" && rawInput.critRatePct < 15) {
    realPowerActions.push(
      `Tỷ Lệ Chí Mạng đang rất thấp (${rawInput.critRatePct}%): Gần như không nhảy Bạo Kích lên Boss! Cần kéo ngay từ Rương Cổ Vật Mythic (chọn Tỷ Lệ Chí Mạng), Đồng Hành khớp hệ Lv 50, dòng phụ Trang Bị & Khám Phá Bản Đồ.`
    );
  }

  if (rawInput.classBranch !== "knight" && rawInput.accuracyPct <= 10) {
    realPowerActions.push(
      `Chính Xác đang ở mức cơ bản (${rawInput.accuracyPct}%): Dễ bị Boss chặn đòn (giảm 50% ST & mất toàn bộ Chí Mạng). Đừng nhầm lẫn với Trúng Hiệu Quả (${(rawInput.effectHitFlat ?? 0).toLocaleString("vi-VN")}) — hãy bổ sung Chính Xác từ Đồng Hành Lv 50 & Trang Bị.`
    );
  }

  if (rawInput.classBranch !== "sage" && (rawInput.healBuffPct ?? 0) >= 5) {
    realPowerActions.push(
      `Phát hiện dòng LC ảo: Trang bị đang có +${rawInput.healBuffPct}% BUFF Trị Liệu dù bạn chơi ${branch.nameVi}. Hãy chuyển dòng miễn phí tại thợ rèn Micaela sang Tinh Thông / Chí Mạng / Chính Xác!`
    );
  }

  // Detect Elemental Harmony spread across 5 elements (from Relics)
  const harmonies = [
    { key: "Gió", val: rawInput.harmonyWind ?? 0 },
    { key: "Nước", val: rawInput.harmonyWater ?? 0 },
    { key: "Lửa", val: rawInput.harmonyFire ?? 0 },
    { key: "Sáng", val: rawInput.harmonyLight ?? 0 },
    { key: "Tối", val: rawInput.harmonyDark ?? 0 },
  ];
  const nonZeroHarmonies = harmonies.filter((h) => h.val > 0);
  if (nonZeroHarmonies.length >= 3) {
    const maxH = Math.max(...nonZeroHarmonies.map((h) => h.val));
    const totalH = nonZeroHarmonies.reduce((acc, h) => acc + h.val, 0);
    if (totalH > 0 && maxH / totalH < 0.35) {
      realPowerActions.push(
        `Cổ Vật Hòa Hợp đang bị dàn trải 5 hệ (Gió ${rawInput.harmonyWind ?? 0} • Nước ${rawInput.harmonyWater ?? 0} • Lửa ${rawInput.harmonyFire ?? 0} • Sáng ${rawInput.harmonyLight ?? 0} • Tối ${rawInput.harmonyDark ?? 0}): Hãy dồn nâng tối đa 4 ô Cộng Hưởng của 1 nguyên tố chính (${branch.elementVi}) thay vì nâng đều.`
      );
    }
  }

  if ((rawInput.buffDmgPct ?? 0) < 6 || (rawInput.monsterDmgPct ?? 0) < 4) {
    realPowerActions.push(
      `BUFF ST (${rawInput.buffDmgPct ?? 0}%) & Tăng ST Với Quái Vật (${rawInput.monsterDmgPct ?? 0}%): Hai chỉ số nhân thẳng sát thương lên Boss — đẩy nhanh bằng cách nâng TẤT CẢ Đồng Hành lên Lv 20, hoàn thành 100% Khám Phá Bản Đồ & nâng BUFF Guild.`
    );
  }

  if (rawInput.bossSpd > 0) {
    realPowerActions.push(`Tốc Độ (SPD/CT): Tỷ lệ ${spdAnalysis.ratio}x (${spdAnalysis.zoneLabel}) — ${spdAnalysis.advice}`);
  }

  if ((rawInput.elementalResFlat ?? 0) === 0 && (rawInput.physicalResFlat ?? 0) === 0) {
    realPowerActions.push(
      "Kháng Nguyên Tố & Kháng Vật Lý đều đang bằng 0: Lưu ý Mũ ưu tiên Kháng Nguyên Tố, Áo Giáp ưu tiên Kháng Vật Lý để không bị Boss đánh sốc ở các tầng cao."
    );
  }

  // 2. Map & Gear Farming vs Saving Plan
  const mapAndGearPlan: string[] = [
    "Đi map vượt tường LC: Kết hợp Tượng tăng sức mạnh + Thức ăn + thử lại 4–5 lần (vượt được ải chênh 20–25% LC). Mở 100% Tượng Nữ Thần khu vực để lấy EXP vĩnh viễn.",
    "Kỷ luật EXP Giường: Chỉ thu hoạch đúng 1 lần ngay trước giờ reset ngày (sau khi đã đẩy ải cao nhất, trước trần 36 giờ).",
    "Xe Đẩy (Cart): Giữ Gỗ & Đá cao hơn Cát Thời Gian, Quặng Thô & Rolla từ 10–15 cấp (~20–30%).",
  ];

  if (detectedTier === "T1" || detectedTier === "T2") {
    mapAndGearPlan.push(
      "Cày đồ vs Để dành (Giai đoạn T1–T2): KHÔNG cố đúc đủ bộ 5 món trang bị trung gian! Chỉ giữ món tối thiểu đủ ngưỡng LC và bán mảnh dư lên Nhà Đấu Giá trước khi mở hầm ngục mới (vì mở hầm ngục mới mảnh cũ bị khóa giao dịch)."
    );
    mapAndGearPlan.push(
      "Tích 6 lượt Phó Bản: Mua đủ 2 lượt Phó Bản Ngày (100 & 150 Dawnium), 1 ngày trước khi mở hầm ngục mới thì nhịn đánh (vẫn mua 2 lượt) để xả trọn 6 lượt khi mở ải mới."
    );
  } else {
    mapAndGearPlan.push(
      "Cày đồ T3–T4 (Aqualis / Loong Haven): Rã mảnh phó bản cũ bị khóa, xả 6 lượt Phó Bản mới cùng người thật (không đi bot), hướng tới đúc đủ bộ cuối mùa (3 Vàng + 2 Đỏ) và dùng mẹo Tích Bảo Hiểm (Pity Building) khi nâng Ngọc."
    );
  }

  // 3. Gacha Decisions (Skill / Pet / Relic)
  const hitClassStop = totalClassLevel >= 48 && t2ClassLevel >= 16;
  const gachaDecisions: GachaDecision[] = [
    {
      channel: "skill",
      title: "Gacha Kỹ Năng (Stellatie & Vé Mảnh)",
      action: level >= 82 ? "use_now" : hitClassStop ? "hoard" : "conditional",
      actionLabel: level >= 82 ? "XẢ NGAY (ĐÃ LÊN T3)" : hitClassStop ? "DỪNG XẢ — TÍCH CHO T3" : "QUAY TỚI MỐC 48 / 16",
      reason:
        level >= 82
          ? "Đã đạt Cấp 82 (T3 Aqualis IX)! Xả toàn bộ Stellatie, Covenite & Vé Mảnh Kỹ Năng để lấy bộ chiêu T3 (như Divine Wrath)."
          : hitClassStop
            ? "Đã chạm mốc Tổng nghề 48 & T2 cấp 16! Dừng xả Stellatie ngay (chỉ quay 10 lượt miễn phí/ngày) và giữ chặt Vé Mảnh Kỹ Năng chờ Cấp 82."
            : `Hiện tại Tổng nghề ${totalClassLevel}/48, T2 ${t2ClassLevel}/16. Chỉ quay vừa đủ chạm mốc 48/16 rồi lập tức dừng xả Stellatie; tuyệt đối KHÔNG đổi Vé Mảnh Kỹ Năng lấy chiêu T1/T2.`,
    },
    {
      channel: "pet",
      title: "Gacha Ảo Thú (Fantomon)",
      action: level < 50 ? "hoard" : petCrystals >= 60 ? "use_now" : "hoard",
      actionLabel: level < 50 ? "CHƯA MỞ (MỞ Ở LV 50)" : petCrystals >= 60 ? "ĐỦ ĐỔI THẦN THOẠI" : "TÍCH TINH THỂ",
      reason:
        level < 50
          ? "Hệ thống Ảo Thú mở khóa ở Cấp 50 — hãy giữ vé triệu hồi chờ mở khóa."
          : petCrystals >= 60
            ? `Bạn đã có ${petCrystals} Tinh Thể — đủ đổi ngay ${rawInput.classBranch === "knight" ? "Aegiswing (sinh tồn)" : "Nyxarchon (-30% Thủ Boss)"}! Nhớ nâng đều Top 4 con cao nhất.`
            : `Đang có ${petCrystals}/60 Tinh Thể. Chỉ quay theo nhịp nhiệm vụ/Quỹ Ảo Khế và gom đủ 60–120 Tinh Thể đổi ${rawInput.classBranch === "knight" ? "Aegiswing" : "Nyxarchon"} (tránh chia lẻ nhiều con Thần Thoại).`,
    },
    {
      channel: "relic",
      title: "Quay Cổ Vật & Thám Hiểm Định Mệnh",
      action: relicRollPct >= 70 ? "use_now" : relicRollPct >= 50 ? "conditional" : "hoard",
      actionLabel: relicRollPct >= 70 ? "CHUYỂN VÙNG QUAY MỚI" : relicRollPct >= 50 ? "ĐẠT NGƯỠNG CHUYỂN VÙNG" : "TIẾP TỤC VÙNG HIỆN TẠI",
      reason:
        relicRollPct >= 50
          ? `Vương quốc hiện tại đã đạt ${relicRollPct}% (mốc khuyến nghị 50–70%) — có thể chuyển sang vùng mới để tối ưu điểm cộng hưởng.`
          : `Mới đạt ${relicRollPct}% vương quốc hiện tại — tiếp tục quay vùng này cho tới 50–70% mới đổi vùng; khi thả Thám Hiểm Định Mệnh nhớ soi đúng mảnh thiếu của bộ nguyên tố chính.`,
    },
  ];

  // 4. Surplus Inventory Verdicts (USE NOW vs HOARD)
  const inventoryVerdicts: InventoryVerdict[] = [
    {
      item: "Đá Ước Nguyện (Stellatie)",
      amountLabel: stellatie.toLocaleString("vi-VN"),
      action: level >= 82 ? "use_now" : hitClassStop ? "hoard" : "conditional",
      actionLabel: level >= 82 ? "DÙNG NGAY" : hitClassStop ? "ĐỂ DÀNH 100%" : "DÙNG CÓ GIỚI HẠN",
      advice:
        level >= 82
          ? "Xả lấy kỹ năng T3 tại Aqualis IX."
          : hitClassStop
            ? "Đã đủ 48/16 — khóa kho tích toàn bộ cho Cấp 82!"
            : "Chỉ dùng tới đúng mốc 48/16 rồi khóa kho.",
    },
    {
      item: "Vé Mảnh Kỹ Năng",
      amountLabel: skillTickets.toLocaleString("vi-VN"),
      action: level >= 82 ? "use_now" : "hoard",
      actionLabel: level >= 82 ? "DÙNG ĐỔI CHIÊU T3" : "ĐỂ DÀNH TUYỆT ĐỐI",
      advice:
        level >= 82
          ? "Đổi ngay chiêu chủ lực T3 (ví dụ Divine Wrath cho Đại Pháp Sư — giữ meta ~300 ngày)."
          : "Tuyệt đối KHÔNG đổi chiêu T1/T2, giữ 100% chờ lên T3 Cấp 82.",
    },
    {
      item: "Dawnium",
      amountLabel: dawnium.toLocaleString("vi-VN"),
      action: dawnium >= 3000 ? "conditional" : "hoard",
      actionLabel: dawnium >= 3000 ? "CHI PHẦN DƯ TRÊN 3.000" : "TÍCH ĐỦ QUỸ 3.000",
      advice:
        dawnium >= 3000
          ? `Đang dư ${(dawnium - 3000).toLocaleString("vi-VN")} trên sàn an toàn — mua 2 lượt Phó Bản Ngày (250) + Bí Cảnh theo thang ${rawInput.budget.toUpperCase()}, luôn giữ lại ≥ 3.000 săn Kèo Molly giảm 40–50%.`
          : `Đang dưới sàn 3.000 (thiếu ${(3000 - dawnium).toLocaleString("vi-VN")}). Hạn chế chi tiêu ngoài 2 lượt Phó Bản Ngày, bán nguyên liệu 0 Thể Lực để bơm lại quỹ.`,
    },
    {
      item: "Trái Định Mệnh",
      amountLabel: fateFruits.toLocaleString("vi-VN"),
      action: fateFruits > 300 ? "conditional" : "hoard",
      actionLabel: fateFruits > 300 ? "CHỈ DÙNG PHẦN DƯ > 300" : "ĐỂ DÀNH LUCKY BINGO",
      advice:
        fateFruits > 300
          ? `Giữ cứng 200–300 trái cho Lucky Bingo; phần dư (${fateFruits - 300} trái) có thể dùng soi mảnh Cổ Vật còn thiếu.`
          : "Không ăn sạch Trái Định Mệnh! Tích tối thiểu 200–300 trái để ăn trọn mốc sự kiện Lucky Bingo.",
    },
    {
      item: "Năng Lượng Bí Bảo (Aurodrasil)",
      amountLabel: `${aurodrasilEnergy.toLocaleString("vi-VN")} / 3.240`,
      action: treasure.readyToClear5Floors ? "use_now" : "hoard",
      actionLabel: treasure.readyToClear5Floors ? "ĐỦ XẢ 5 TẦNG" : "ĐỂ DÀNH — CẤM XẢ LẺ",
      advice: treasure.advice,
    },
    {
      item: "Mảnh Trang Bị Phó Bản Dư",
      amountLabel: spareGearShards.toLocaleString("vi-VN"),
      action: spareGearShards > 0 ? "use_now" : "conditional",
      actionLabel: detectedTier === "T1" || detectedTier === "T2" ? "BÁN NHÀ ĐẤU GIÁ NGAY" : "RÃ / ĐÚC BỘ CUỐI MÙA",
      advice:
        detectedTier === "T1" || detectedTier === "T2"
          ? "Bán sớm lên Nhà Đấu Giá kiếm Dawnium trước khi mở hầm ngục mới (mở hầm ngục mới sẽ bị khóa giao dịch!). Không cố đúc đủ bộ 5 món trung gian."
          : "Rã mảnh phó bản cũ bị khóa lấy nguyên liệu; chỉ đúc đủ bộ (3 Vàng + 2 Đỏ) ở phó bản cuối mùa.",
    },
  ];

  // Warnings
  const warnings: string[] = [];
  if (hitClassStop && level < 82 && stellatie > 0) {
    warnings.push("CẢNH BÁO ĐỎ: Bạn đã đạt mốc 48/16 nhưng chưa lên Lv 82 — KHÔNG xả Stellatie cho tới khi mở T3 Aqualis!");
  }
  if (dawnium < 3000) {
    warnings.push("Quỹ Dawnium đang dưới 3.000 — có nguy cơ bỏ lỡ Kèo Molly giảm giá 40–50%.");
  }
  if (!treasure.readyToClear5Floors && aurodrasilEnergy > 0) {
    warnings.push(`Năng lượng Bí Bảo mới đạt ${aurodrasilEnergy}/3.240 — tuyệt đối không xả lẻ tuần này.`);
  }
  if (rawInput.classBranch === "knight" && rawInput.blockRatePct <= 100) {
    warnings.push("Kỵ Sĩ có Tỷ Lệ Chặn ≤ 100% sẽ bị Boss đánh Chí Mạng — ưu tiên đẩy Chặn vượt 100% ngay.");
  }

  const statBenchmarks = buildStatBenchmarks(
    rawInput,
    detectedTier,
    combatPower,
    expectedLcForLevel,
    lcRatioPct,
    branch.nameVi,
    branch.elementVi
  );
  const cpRecoveryPlan = buildCpRecoveryPlan(
    lcRatioPct,
    detectedTier,
    branch.nameVi,
    branch.elementVi
  );

  return {
    detectedTier,
    expectedLcForLevel,
    lcRatioPct,
    lcStatus,
    lcVerdictTitle,
    lcVerdictSummary,
    realPowerActions,
    mapAndGearPlan,
    gachaDecisions,
    inventoryVerdicts,
    warnings,
    statBenchmarks,
    cpRecoveryPlan,
  };
}
