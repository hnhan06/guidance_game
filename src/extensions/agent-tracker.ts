import type {
  AgentSnapshot,
  NextBestAction,
  PowerAuditInput,
  PowerAuditReport,
  SnapshotDelta,
  TierId,
} from "@/database/types";
import { analyzeCurrentPower } from "./power-audit";

const VALID_TIERS = new Set<TierId>(["T1", "T2", "T3", "T4"]);

function safeFinite(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function clampImpact(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(100, Math.round(score)));
}

export function createSnapshot(
  input: PowerAuditInput,
  label?: string,
  now?: number
): AgentSnapshot {
  const report = analyzeCurrentPower(input);
  const createdAt =
    typeof now === "number" && Number.isFinite(now) ? Math.floor(now) : Date.now();
  const safeLevel = Math.max(1, Math.floor(safeFinite(input.level, 1)));
  const safeCp = Math.max(0, Math.floor(safeFinite(input.combatPower, 0)));
  const trimmedLabel = typeof label === "string" ? label.trim() : "";

  return {
    id: `snap-${createdAt}-${safeLevel}-${safeCp}`,
    createdAt,
    label: trimmedLabel || `Cấp ${safeLevel} • ${report.detectedTier}`,
    input: { ...input },
    detectedTier: report.detectedTier,
    lcRatioPct: report.lcRatioPct,
    warningsCount: report.warnings.length,
  };
}

export function appendSnapshot(
  history: AgentSnapshot[],
  next: AgentSnapshot,
  maxItems = 30
): AgentSnapshot[] {
  const cap =
    typeof maxItems === "number" && Number.isFinite(maxItems)
      ? Math.max(0, Math.floor(maxItems))
      : 30;
  if (cap === 0) return [];
  const filtered = history.filter((item) => item.id !== next.id);
  return [next, ...filtered].slice(0, cap);
}

export function computeSnapshotDelta(
  previous: AgentSnapshot | null,
  current: AgentSnapshot
): SnapshotDelta | null {
  if (!previous) return null;

  const prevLevel = safeFinite(previous.input.level, 0);
  const currLevel = safeFinite(current.input.level, 0);
  const prevCp = safeFinite(previous.input.combatPower, 0);
  const currCp = safeFinite(current.input.combatPower, 0);
  const prevCrit = safeFinite(previous.input.critRatePct, 0);
  const currCrit = safeFinite(current.input.critRatePct, 0);
  const prevAcc = safeFinite(previous.input.accuracyPct, 0);
  const currAcc = safeFinite(current.input.accuracyPct, 0);
  const prevSpd = safeFinite(previous.input.playerSpd, 0);
  const currSpd = safeFinite(current.input.playerSpd, 0);
  const prevWarn = safeFinite(previous.warningsCount, 0);
  const currWarn = safeFinite(current.warningsCount, 0);
  const prevTime = safeFinite(previous.createdAt, 0);
  const currTime = safeFinite(current.createdAt, 0);

  const elapsedMs = Math.max(0, currTime - prevTime);

  return {
    levelDelta: round2(currLevel - prevLevel),
    combatPowerDelta: round2(currCp - prevCp),
    critRateDelta: round2(currCrit - prevCrit),
    accuracyDelta: round2(currAcc - prevAcc),
    spdDelta: round2(currSpd - prevSpd),
    warningsDelta: round2(currWarn - prevWarn),
    elapsedHours: round2(elapsedMs / 3_600_000),
  };
}

export function rankNextBestActions(
  input: PowerAuditInput,
  report: PowerAuditReport
): NextBestAction[] {
  const candidates: NextBestAction[] = [];
  const addedIds = new Set<string>();

  const pushCandidate = (action: NextBestAction) => {
    if (addedIds.has(action.id)) return;
    addedIds.add(action.id);
    candidates.push({
      ...action,
      impactScore: clampImpact(action.impactScore),
    });
  };

  const level = Math.max(1, Math.floor(safeFinite(input.level, 1)));
  const totalClassLevel = Math.max(0, safeFinite(input.totalClassLevel, 0));
  const t2ClassLevel = Math.max(0, safeFinite(input.t2ClassLevel, 0));
  const hitClassStop = totalClassLevel >= 48 && t2ClassLevel >= 16;

  // 1. Critical resource & survivability warnings (90-98)
  if (hitClassStop && level < 82 && safeFinite(input.stellatie, 0) > 0) {
    pushCandidate({
      id: "hoard-stellatie-t3",
      title: "Khóa Stellatie & Vé Mảnh Kỹ Năng chờ T3 (Mốc 48/16)",
      category: "gacha",
      impactScore: 98,
      reason: `Đã đạt mốc Tổng nghề ${totalClassLevel}/48 & T2 ${t2ClassLevel}/16 nhưng chưa lên Cấp 82 — xả sớm sẽ hụt bộ kỹ năng T3 Aqualis.`,
      concreteStep:
        "Chỉ quay 10 lượt miễn phí mỗi ngày, khóa toàn bộ Đá Ước Nguyện (Stellatie) và Vé Mảnh Kỹ Năng đến khi đạt Cấp 82.",
    });
  }

  if (input.classBranch === "knight" && safeFinite(input.blockRatePct, 0) <= 100) {
    pushCandidate({
      id: "knight-block-cap",
      title: "Đẩy Tỷ Lệ Chặn Kỵ Sĩ vượt 100% ngay",
      category: "stats",
      impactScore: 96,
      reason: `Tỷ Lệ Chặn hiện tại ${safeFinite(input.blockRatePct, 0)}% (≤ 100%) khiến Boss vẫn đánh Chí Mạng xuyên phòng thủ.`,
      concreteStep:
        "Chuyển dòng phụ trang bị tại Micaela và bổ sung Cổ Vật/Ngọc Chặn cho đến khi Tỷ Lệ Chặn > 100%.",
    });
  }

  // 2. Core Boss DPS & Stat Benchmarks (78-94)
  const critBench = report.statBenchmarks.find((b) => b.id === "crit");
  if (critBench && (critBench.status === "critical_low" || critBench.status === "low")) {
    pushCandidate({
      id: "boost-crit-rate",
      title: "Kéo gấp Tỷ Lệ Chí Mạng lên chuẩn bậc",
      category: "stats",
      impactScore: critBench.status === "critical_low" ? 94 : 82,
      reason: `Chí Mạng hiện chỉ đạt ${critBench.currentDisplay} (mục tiêu ${critBench.targetDisplay}) làm mất lượng lớn Sát Thương Thực lên Boss.`,
      concreteStep: critBench.actionTip,
    });
  }

  const accBench = report.statBenchmarks.find((b) => b.id === "accuracy");
  if (accBench && (accBench.status === "critical_low" || accBench.status === "low")) {
    pushCandidate({
      id: "boost-accuracy",
      title: "Bổ sung Chính Xác % chống Boss Chặn đòn",
      category: "stats",
      impactScore: accBench.status === "critical_low" ? 91 : 80,
      reason: `Chính Xác hiện ở mức ${accBench.currentDisplay} (mục tiêu ${accBench.targetDisplay}); bị Boss Chặn sẽ giảm 50% sát thương và hủy Chí Mạng.`,
      concreteStep: accBench.actionTip,
    });
  }

  if (report.lcStatus === "critical" || report.lcStatus === "warn") {
    pushCandidate({
      id: "recover-lc-pace",
      title: "Kéo nhanh Lực Chiến thực về đúng nhịp cấp độ",
      category: "progression",
      impactScore: report.lcStatus === "critical" ? 88 : 74,
      reason: `Lực Chiến đạt ${report.lcRatioPct}% mốc tham chiếu (~${report.expectedLcForLevel.toLocaleString("vi-VN")} LC cho Cấp ${level}).`,
      concreteStep:
        report.cpRecoveryPlan[0]?.actions[0] ??
        "Khóa 4 ô Cộng Hưởng Cổ Vật 1 nguyên tố, nâng Ngọc bậc cao (1,5x) và dồn đều Top 4 Ảo Thú.",
    });
  }

  const masteryBench = report.statBenchmarks.find((b) => b.id === "mastery");
  if (
    masteryBench &&
    (masteryBench.status === "critical_low" || masteryBench.status === "low")
  ) {
    pushCandidate({
      id: "boost-mastery-base",
      title: `Chuẩn hóa dòng nền ${masteryBench.label}`,
      category: "gear",
      impactScore: masteryBench.status === "critical_low" ? 86 : 75,
      reason: `${masteryBench.label} đang ở ${masteryBench.currentDisplay} so với sàn ${masteryBench.targetDisplay}.`,
      concreteStep: masteryBench.actionTip,
    });
  }

  const resBench = report.statBenchmarks.find((b) => b.id === "resistance");
  if (resBench && resBench.status === "critical_low") {
    pushCandidate({
      id: "build-dual-resistance",
      title: "Chuẩn bị đủ 2 bộ Kháng (Mũ NT / Áo VL)",
      category: "gear",
      impactScore: 84,
      reason: `Kháng Nguyên Tố & Kháng Vật Lý đang trống 0 ở bậc ${report.detectedTier}, rất dễ bị Boss sốc sát thương.`,
      concreteStep: resBench.actionTip,
    });
  }

  // 3. Resource discipline (65-79)
  if (safeFinite(input.dawnium, 0) < 3000) {
    pushCandidate({
      id: "rebuild-dawnium-floor",
      title: "Bơm lại quỹ an toàn 3.000 Dawnium cho Kèo Molly",
      category: "gacha",
      impactScore: 76,
      reason: `Dawnium hiện còn ${safeFinite(input.dawnium, 0).toLocaleString("vi-VN")} / 3.000 — dễ bỏ lỡ Kèo Molly giảm giá 40–50%.`,
      concreteStep:
        "Chỉ mua 2 lượt Phó Bản Ngày (250 Dawnium) và bán mảnh trang bị trung gian dư lên Nhà Đấu Giá để kéo quỹ về ≥ 3.000.",
    });
  }

  const aurodrasil = safeFinite(input.aurodrasilEnergy, 0);
  if (aurodrasil > 0 && aurodrasil < 3240) {
    pushCandidate({
      id: "hoard-aurodrasil",
      title: "Giữ chặt Năng Lượng Bí Bảo tới mốc 3.240",
      category: "gacha",
      impactScore: 71,
      reason: `Đang tích ${aurodrasil.toLocaleString("vi-VN")} / 3.240 Năng Lượng Bí Bảo — xả lẻ sẽ mất mốc thưởng lớn tầng 5.`,
      concreteStep:
        "Không xả lẻ tuần này; tiếp tục gom đủ 3.240 Năng Lượng Bí Bảo rồi mới xả trọn 5 tầng một lần.",
    });
  }

  if (level >= 50 && safeFinite(input.petCrystals, 0) >= 60) {
    pushCandidate({
      id: "redeem-mythic-fantomon",
      title: "Đổi ngay Ảo Thú Thần Thoại chủ lực (đủ 60 Tinh Thể)",
      category: "gacha",
      impactScore: 79,
      reason: `Bạn đã có ${safeFinite(input.petCrystals, 0)} Tinh Thể — đủ mở khóa ngưỡng sức mạnh lớn cho đội hình Ảo Thú.`,
      concreteStep:
        input.classBranch === "knight"
          ? "Đổi ngay Aegiswing để tăng sinh tồn, sau đó nâng đều cấp Top 4 Ảo Thú theo bố cục 100/50/20."
          : "Đổi ngay Nyxarchon (-30% Thủ Boss), sau đó nâng đều cấp Top 4 Ảo Thú theo bố cục 100/50/20.",
    });
  }

  // 4. Fake CP cleanup & secondary optimizations (52-68)
  const healWasted = report.statBenchmarks.find((b) => b.id === "heal_wasted");
  if (healWasted) {
    pushCandidate({
      id: "remove-wasted-heal",
      title: "Lọc bỏ dòng LC ảo BUFF Trị Liệu tại Micaela",
      category: "gear",
      impactScore: 67,
      reason: `Trang bị đang dính ${healWasted.currentDisplay} BUFF Trị Liệu lệch nghề, chỉ cộng LC ảo.`,
      concreteStep: healWasted.actionTip,
    });
  }

  const harmonySpread = report.statBenchmarks.find((b) => b.id === "harmony_spread");
  if (harmonySpread) {
    pushCandidate({
      id: "focus-single-element-relic",
      title: "Dồn 4 ô Cộng Hưởng Cổ Vật về 1 nguyên tố chính",
      category: "gear",
      impactScore: 65,
      reason: `Hòa Hợp Cổ Vật đang dàn trải 5 hệ (${harmonySpread.currentDisplay}), làm giảm mạnh hệ số cộng hưởng.`,
      concreteStep: harmonySpread.actionTip,
    });
  }

  const spdBench = report.statBenchmarks.find((b) => b.id === "spd");
  if (spdBench && (spdBench.status === "low" || spdBench.status === "excess")) {
    pushCandidate({
      id: "tune-spd-ratio",
      title:
        spdBench.status === "low"
          ? "Nâng Tốc Độ (SPD) vượt ngưỡng 1.0x Boss"
          : "Cắt bớt dòng SPD dư (≥ 2.0x Boss) tránh LC ảo",
      category: "stats",
      impactScore: spdBench.status === "low" ? 69 : 61,
      reason: `SPD hiện tại: ${spdBench.currentDisplay} (mục tiêu ${spdBench.targetDisplay}).`,
      concreteStep: spdBench.actionTip,
    });
  }

  const bossMultBench = report.statBenchmarks.find((b) => b.id === "boss_mult");
  if (bossMultBench && bossMultBench.status === "low") {
    pushCandidate({
      id: "raise-boss-multipliers",
      title: "Nâng Đồng Hành Lv 20 & Khám Phá 100% Bản Đồ",
      category: "map",
      impactScore: 63,
      reason: `Hệ số nhân Boss (${bossMultBench.currentDisplay}) chưa đạt chuẩn ${bossMultBench.targetDisplay}.`,
      concreteStep: bossMultBench.actionTip,
    });
  }

  // 5. Baseline always-valuable progression actions (40-58) so healthy accounts still get 3-5 actions
  if (safeFinite(input.relicRollPct, 0) >= 50) {
    pushCandidate({
      id: "rotate-relic-region",
      title: "Chuyển vương quốc quay Cổ Vật mới (đạt ≥ 50%)",
      category: "gacha",
      impactScore: 56,
      reason: `Tiến độ Cổ Vật vùng hiện tại đạt ${safeFinite(input.relicRollPct, 0)}% (ngưỡng khuyến nghị 50–70%).`,
      concreteStep:
        "Chuyển sang vương quốc Cổ Vật mới để mở thêm mốc cộng hưởng và tránh tỷ lệ trùng mảnh cao.",
    });
  }

  pushCandidate({
    id: "optimize-map-push",
    title: "Đẩy ải bằng combo Tượng + Thức Ăn & giữ kỷ luật EXP Giường",
    category: "map",
    impactScore: 52,
    reason: "Tối ưu tốc độ lên cấp và mở khóa bậc phó bản mới sớm hơn 1–2 ngày.",
    concreteStep:
      "Bật Tượng + Thức Ăn thử lại 4–5 lần khi gặp tường ải, chỉ thu hoạch EXP Giường đúng 1 lần trước giờ reset ngày.",
  });

  pushCandidate({
    id: "cart-and-gem-discipline",
    title: "Giữ Xe Đẩy Gỗ/Đá cao hơn 10–15 cấp & nâng Ngọc hệ số 1,5x",
    category: "progression",
    impactScore: 46,
    reason: "Đảm bảo nguồn tài nguyên nền ổn định và tránh lãng phí vào Ngọc bậc thấp.",
    concreteStep:
      "Ưu tiên nâng Gỗ & Đá cao hơn Cát/Quặng/Rolla 10–15 cấp; gắn Ngọc bậc cao nhất thay vì dàn trải nhiều viên bậc thấp.",
  });

  pushCandidate({
    id: "dungeon-6-runs-prep",
    title: "Tích đủ 6 lượt Phó Bản & bán sớm mảnh trung gian dư",
    category: "gear",
    impactScore: 41,
    reason: "Tối ưu sản lượng đồ mới ngay ngày mở hầm ngục và tránh kẹt mảnh khóa giao dịch.",
    concreteStep:
      "Mua đủ 2 lượt Phó Bản Ngày, nhịn 1 ngày trước khi mở ải mới để xả trọn 6 lượt cùng người thật/bang hội.",
  });

  // Sort strictly descending by impactScore (enforce unique strictly descending scores if ties occur)
  candidates.sort((a, b) => b.impactScore - a.impactScore || a.id.localeCompare(b.id));

  const top = candidates.slice(0, 5);
  for (let i = 1; i < top.length; i++) {
    if (top[i].impactScore >= top[i - 1].impactScore) {
      top[i] = {
        ...top[i],
        impactScore: Math.max(0, top[i - 1].impactScore - 1),
      };
    }
  }

  return top;
}

function isValidSnapshot(item: unknown): item is AgentSnapshot {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  const s = item as Record<string, unknown>;
  if (
    typeof s.id !== "string" ||
    s.id.length === 0 ||
    typeof s.createdAt !== "number" ||
    !Number.isFinite(s.createdAt) ||
    typeof s.label !== "string" ||
    typeof s.detectedTier !== "string" ||
    !VALID_TIERS.has(s.detectedTier as TierId) ||
    typeof s.lcRatioPct !== "number" ||
    !Number.isFinite(s.lcRatioPct) ||
    typeof s.warningsCount !== "number" ||
    !Number.isFinite(s.warningsCount)
  ) {
    return false;
  }
  if (!s.input || typeof s.input !== "object" || Array.isArray(s.input)) {
    return false;
  }
  const inp = s.input as Record<string, unknown>;
  return (
    typeof inp.level === "number" &&
    Number.isFinite(inp.level) &&
    typeof inp.combatPower === "number" &&
    Number.isFinite(inp.combatPower)
  );
}

export function parseSnapshotsSafe(rawJson: string | null): AgentSnapshot[] {
  if (!rawJson || typeof rawJson !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidSnapshot);
  } catch {
    return [];
  }
}
