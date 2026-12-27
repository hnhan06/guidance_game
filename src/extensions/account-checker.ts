import type { AuditSeverity, BudgetTier, ClassBranchSlug } from "@/database/types";

export interface SixThresholdInput {
  classBranch: ClassBranchSlug;
  budget: BudgetTier;
  totalClassLevel: number;
  t2ClassLevel: number;
  dawnium: number;
  fateFruits: number;
  petCrystals: number;
  elementalMasteryFlat?: number;
  elementalMasteryPct: number;
  blockRatePct: number;
  critRatePct: number;
  accuracyPct: number;
  includeT4Checks?: boolean;
  primostarCount?: number;
  miningToolsSaved?: number;
}

export interface ThresholdItemResult {
  id: number;
  title: string;
  severity: AuditSeverity;
  statusLabel: string;
  recommendation: string;
}

export interface SixThresholdResult {
  score: number;
  items: ThresholdItemResult[];
}

export function evaluateSixThresholds(input: SixThresholdInput): SixThresholdResult {
  const totalCls = Math.max(0, input.totalClassLevel || 0);
  const t2Cls = Math.max(0, input.t2ClassLevel || 0);
  const dawnium = Math.max(0, input.dawnium || 0);
  const fateFruits = Math.max(0, input.fateFruits || 0);
  const petCrystals = Math.max(0, input.petCrystals || 0);

  const items: ThresholdItemResult[] = [];

  // 1. Class & Relic focus
  const relicMap: Record<ClassBranchSlug, string> = {
    sorcerer: "Dồn 100% 4 ô Cộng Hưởng Ánh Sáng; Rương Mythic chọn Tỷ Lệ Chí Mạng.",
    sage: "Dồn 100% 4 ô Cộng Hưởng Bóng Tối; Rương Mythic chọn Tỷ Lệ Chí Mạng.",
    duelist: "Dồn 100% 4 ô Cộng Hưởng Lửa; Rương Mythic chọn Tỷ Lệ Chí Mạng.",
    knight: "Ưu tiên Cổ Vật Phòng Thủ / Chặn; Rương Mythic chọn Tỷ Lệ Chặn.",
  };
  items.push({
    id: 1,
    title: "Nghề T2 & Hệ Cổ Vật duy nhất",
    severity: "good",
    statusLabel: "Đã xác định",
    recommendation: relicMap[input.classBranch],
  });

  // 2. Budget & Secret Realm Ladder
  const ladderMap: Record<BudgetTier, string> = {
    f2p: "Áp dụng thang Bí Cảnh 2/2/2/2 để giữ quỹ 3.000 Dawnium & 2 lượt Phó Bản Ngày.",
    light: "Áp dụng thang Bí Cảnh 4/2/2/4 (ưu tiên Quặng Thô & Cát Thời Gian) + ưu tiên Thẻ Tháng & Quỹ Ảo Khế.",
    mid: "Áp dụng thang Bí Cảnh 4/2/4/4 (tối đa Quặng Thô, Rolla & Cát Thời Gian) + Chiến Lệnh.",
    whale: "Áp dụng thang Bí Cảnh 6/4/6/6 đẩy nhanh cường hóa +130/+160/+190 và mốc 176–200 Sao Nguyên Thủy.",
  };
  const budgetLabelMap: Record<BudgetTier, string> = {
    f2p: "F2P",
    light: "Nạp nhẹ",
    mid: "Nạp vừa",
    whale: "Top Server / Whale",
  };
  items.push({
    id: 2,
    title: "Ngân sách & Thang mua Bí Cảnh",
    severity: "good",
    statusLabel: budgetLabelMap[input.budget],
    recommendation: ladderMap[input.budget],
  });

  // 3. Class Level 48 / 16 (Stellatie stop rule)
  const hitStopRule = totalCls >= 48 && t2Cls >= 16;
  items.push({
    id: 3,
    title: "Mốc Cấp Nghề 48 / 16 (Ngưỡng dừng Stellatie)",
    severity: hitStopRule ? "critical" : totalCls >= 40 ? "warn" : "good",
    statusLabel: hitStopRule ? "DỪNG XẢ STELLATIE NGAY" : `${totalCls}/48 • T2 ${t2Cls}/16`,
    recommendation: hitStopRule
      ? "Đã đạt đủ điều kiện cấp nghề T3! DỪNG XẢ Đá Ước Nguyện (Stellatie) ngay lập tức (chỉ quay 10 lượt miễn phí/ngày), tích toàn bộ cho Lv 82 Aqualis."
      : `Còn thiếu ${Math.max(0, 48 - totalCls)} tổng cấp nghề và ${Math.max(0, 16 - t2Cls)} cấp T2. Tiếp tục đẩy lên đúng 48/16 rồi dừng xả Stellatie.`,
  });

  // 4. Resource Reserve (Dawnium & Fate Fruits)
  const dawniumOk = dawnium >= 3000;
  const fruitsOk = fateFruits >= 200;
  items.push({
    id: 4,
    title: "Quỹ Dawnium (≥ 3.000) & Trái Định Mệnh (200–300)",
    severity: dawniumOk && fruitsOk ? "good" : !dawniumOk ? "critical" : "warn",
    statusLabel: dawniumOk && fruitsOk ? "Đạt chuẩn" : "Cần tích thêm",
    recommendation: !dawniumOk
      ? `Dawnium đang thiếu ${3000 - dawnium} để đạt quỹ an toàn 3.000 săn Kèo Molly giảm 40–50%. Nhặt 0 Thể Lực & bán mảnh dư lên Nhà Đấu Giá ngay.`
      : !fruitsOk
        ? `Quỹ Dawnium ổn, nhưng Trái Định Mệnh (${fateFruits}) chưa đủ 200–300 cho Lucky Bingo — dừng ăn lẻ Trái Định Mệnh.`
        : "Kho dự phòng rất đẹp! Sẵn sàng săn Kèo Molly 40–50% và ăn trọn mốc Lucky Bingo.",
  });

  // 5. Fantomon Crystals (Nyxarchon / Aegiswing target)
  const petTarget = input.classBranch === "knight" ? "Aegiswing" : "Nyxarchon (-30% Thủ Boss)";
  items.push({
    id: 5,
    title: "Tinh Thể Ảo Thú & Đội hình 4 Pet",
    severity: petCrystals >= 60 ? "good" : "warn",
    statusLabel: `${petCrystals} / 60 Tinh Thể`,
    recommendation:
      petCrystals >= 60
        ? `Đã đủ 60 Tinh Thể đổi ${petTarget}! Giữ nâng đều Top 4 Ảo Thú, đặt con chỉ số cao nhất vào Ô 1 (100%).`
        : `Tích thêm ${60 - petCrystals} Tinh Thể để đổi ${petTarget}. Trong lúc chờ, nâng đều Top 4 Ảo Thú (Zeioletus/Sylvaerie/Armopi).`,
  });

  // 6. Class-specific Combat Stat Check
  if (input.classBranch === "knight") {
    const ok = input.blockRatePct > 100;
    items.push({
      id: 6,
      title: "Chỉ số thực chiến Kỵ Sĩ (Tỷ Lệ Chặn > 100%)",
      severity: ok ? "good" : "critical",
      statusLabel: `Chặn ${input.blockRatePct}%`,
      recommendation: ok
        ? "Tỷ Lệ Chặn đã vượt 100% — vô hiệu hóa Chí Mạng Boss và giảm 50% sát thương nhận vào cực tốt."
        : "Tỷ Lệ Chặn chưa vượt 100%! Hãy ưu tiên dòng nền Chặn, Rương Cổ Vật Mythic chọn Tỷ Lệ Chặn và Đồng Hành khớp hệ Lv 50.",
    });
  } else if (input.classBranch === "sorcerer") {
    const flatMastery = input.elementalMasteryFlat;
    const readySwap =
      flatMastery !== undefined ? flatMastery >= 1800 : input.elementalMasteryPct >= 100;
    const statusLabel =
      flatMastery !== undefined
        ? `Tinh Thông ${flatMastery.toLocaleString("vi-VN")}`
        : `Tinh Thông ${input.elementalMasteryPct}%`;
    items.push({
      id: 6,
      title: "Chỉ số thực chiến Thuật Sĩ (Tinh Thông ≥ 1.800)",
      severity: readySwap ? "good" : "warn",
      statusLabel,
      recommendation: readySwap
        ? "Tinh Thông Nguyên Tố đã đạt ngưỡng cao! Khi đánh Boss hãy đổi Nguyên Tố Hòa Hợp sang Bí Thuật Sấm Sét để tăng mạnh tổng DPS."
        : "Chưa chạm mốc 1.800 Tinh Thông Nguyên Tố (số phẳng) — giữ Nguyên Tố Hòa Hợp và ưu tiên dòng nền Tinh Thông trên Vũ khí, Vũ khí phụ & Giày.",
    });
  } else if (input.classBranch === "sage") {
    const flatMastery = input.elementalMasteryFlat;
    const masteryOk =
      flatMastery !== undefined ? flatMastery >= 1400 : input.elementalMasteryPct >= 80;
    const ok = input.accuracyPct >= 20 && masteryOk;
    const masteryStr =
      flatMastery !== undefined
        ? flatMastery.toLocaleString("vi-VN")
        : `${input.elementalMasteryPct}%`;
    items.push({
      id: 6,
      title: "Chỉ số thực chiến Hiền Triết (Chính Xác % & Tinh Thông)",
      severity: ok ? "good" : "warn",
      statusLabel: `CX ${input.accuracyPct}% • TT ${masteryStr}`,
      recommendation:
        "Ưu tiên Chính Xác % trước Chí Mạng ở Đồng Hành Lv 50 để không bị Boss chặn đòn; lưu ý tháo kỹ năng triệu hồi khi gặp Boss hút máu tầng S Aqualis.",
    });
  } else {
    const ok = input.critRatePct >= 40 && input.accuracyPct >= 15;
    items.push({
      id: 6,
      title: "Chỉ số thực chiến Đấu Sĩ (Chí Mạng & Chính Xác)",
      severity: ok ? "good" : "warn",
      statusLabel: `CM ${input.critRatePct}% • CX ${input.accuracyPct}%`,
      recommendation:
        "Ưu tiên Tỷ Lệ Chí Mạng > Sát Thương Chí Mạng > Chính Xác. Luôn chuyển sang bộ chiêu đơn mục tiêu tốc độ cao khi đánh Boss.",
    });
  }

  if (input.includeT4Checks) {
    const primostar = Math.max(0, input.primostarCount ?? 104);
    const primostarOk = primostar >= 88;
    items.push({
      id: 7,
      title: "Khế Ước Tinh Không (Chốt tròn mốc Sao Nguyên Thủy Mùa 1 → 2)",
      severity: primostarOk ? "good" : "warn",
      statusLabel: `${primostar} Sao Nguyên Thủy`,
      recommendation: primostarOk
        ? "Đã chạm mốc Sao Nguyên Thủy nền tảng (≥ 88/104 sao) — dừng nâng lẻ 100 điểm/sao cuối Mùa 1 để găm nguyên liệu sang Mùa 2 (27 điểm/sao)."
        : "Ưu tiên chạm tròn mốc 88 hoặc 104 Sao Nguyên Thủy trước Ngày 47 và tránh đẩy lẻ vượt mốc ở Mùa 1.",
    });

    const miningTools = Math.max(0, input.miningToolsSaved ?? 400);
    const s2EconomyOk = dawnium >= 4000 && miningTools >= 400;
    items.push({
      id: 8,
      title: "Quỹ Thương Nhân Xứ Rồng (≥ 4.000 Sao Mai) & 400 Dụng Cụ Đào Mỏ",
      severity: s2EconomyOk ? "good" : "warn",
      statusLabel: `${dawnium.toLocaleString("vi-VN")} SM • ${miningTools}/400 Mỏ`,
      recommendation: s2EconomyOk
        ? "Đã sẵn sàng ngân sách Thương Nhân Xứ Rồng (4.000–4.500 Sao Mai) và đủ 400 dụng cụ đào mỏ ăn trọn Vé Cào May Mắn Mùa 2."
        : "Tích tối thiểu 4.000–4.500 Sao Mai đón Thương Nhân Mùa 2 và gom đủ 400 dụng cụ đào mỏ trước khi xả sự kiện Vé Cào May Mắn.",
    });
  }

  const readyCount = items.filter(
    (item) => item.severity === "good" || (item.id === 3 && hitStopRule)
  ).length;
  const score = Math.round((readyCount / items.length) * 100);
  return { score, items };
}
