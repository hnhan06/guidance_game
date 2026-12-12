import { SPD_BENCHMARKS } from "@/database/mechanics";
import type { AuditSeverity } from "@/database/types";

export interface SpdAnalysis {
  playerSpd: number;
  bossSpd: number;
  ratio: number;
  zoneLabel: string;
  severity: AuditSeverity;
  estimatedCt50: number;
  advice: string;
}

export function estimateCtPer50Turns(playerSpd: number): number {
  const safeSpd = Math.max(0, Number.isFinite(playerSpd) ? playerSpd : 0);
  if (safeSpd <= 0) return 50;
  const first = SPD_BENCHMARKS[0];
  const last = SPD_BENCHMARKS[SPD_BENCHMARKS.length - 1];
  if (safeSpd <= first.spd) {
    return Math.max(50, Math.round(50 + ((safeSpd / first.spd) * (first.ctPer50Turns - 50))));
  }
  if (safeSpd >= last.spd) {
    const extra = Math.round(((safeSpd - last.spd) / 1900) * 2);
    return Math.min(100, last.ctPer50Turns + extra);
  }
  for (let i = 0; i < SPD_BENCHMARKS.length - 1; i++) {
    const a = SPD_BENCHMARKS[i];
    const b = SPD_BENCHMARKS[i + 1];
    if (safeSpd >= a.spd && safeSpd <= b.spd) {
      const t = (safeSpd - a.spd) / (b.spd - a.spd);
      return Math.round(a.ctPer50Turns + t * (b.ctPer50Turns - a.ctPer50Turns));
    }
  }
  return first.ctPer50Turns;
}

export function calculateSpdAnalysis(playerSpd: number, bossSpd: number): SpdAnalysis {
  const safePlayer = Math.max(0, Number.isFinite(playerSpd) ? playerSpd : 0);
  const safeBoss = Math.max(0, Number.isFinite(bossSpd) ? bossSpd : 0);
  const estimatedCt50 = estimateCtPer50Turns(safePlayer);

  if (safeBoss <= 0) {
    return {
      playerSpd: safePlayer,
      bossSpd: 0,
      ratio: 0,
      zoneLabel: "Chưa có SPD Boss",
      severity: "warn",
      estimatedCt50,
      advice: "Nhập SPD của Boss (> 0) để tính chính xác tỷ lệ đi trước và mốc đột phá lượt hành động (CT).",
    };
  }

  const ratio = Number((safePlayer / safeBoss).toFixed(2));

  if (ratio < 1.1) {
    return {
      playerSpd: safePlayer,
      bossSpd: safeBoss,
      ratio,
      zoneLabel: "Chậm hơn Boss (< 1,1x)",
      severity: "critical",
      estimatedCt50,
      advice:
        "Bạn hành động SAU Boss ở lượt đầu. Hãy tăng SPD lên tối thiểu 1,1x SPD Boss, hoặc đảm bảo Kỵ Sĩ đủ cứng / giữ Ảo Ảnh Hư Không nếu Boss dồn sát thương mạnh.",
    };
  }

  if (ratio < 2.0) {
    return {
      playerSpd: safePlayer,
      bossSpd: safeBoss,
      ratio,
      zoneLabel: "Mức Chuẩn PvE (1,1x – 1,9x)",
      severity: "good",
      estimatedCt50,
      advice:
        "Đi trước Boss ổn định để xả vòng chiêu và kích hiệu ứng. Dừng ép thêm SPD — dồn toàn bộ ngân sách chỉ số còn lại cho Tinh Thông Nguyên Tố & Chí Mạng.",
    };
  }

  if (ratio < 7.4) {
    return {
      playerSpd: safePlayer,
      bossSpd: safeBoss,
      ratio,
      zoneLabel: "Mốc Đột Phá 1 (≥ 2,0x)",
      severity: "good",
      estimatedCt50,
      advice:
        "Nhận thêm ~+17% lượt hành động so với Boss. Giữ mốc này NẾU không phải hy sinh Tinh Thông Nguyên Tố hoặc Chí Mạng; nếu bị hụt sát thương, hạ nhẹ SPD về 1,1x–1,5x.",
    };
  }

  return {
    playerSpd: safePlayer,
    bossSpd: safeBoss,
    ratio,
    zoneLabel: "Mốc Đột Phá 2 (≥ 7,4x)",
    severity: "warn",
    estimatedCt50,
    advice:
      "Nhận thêm ~+50% lượt hành động nhưng chỉ khả thi ở nội dung cấp thấp. Khi đánh Boss chuẩn cấp, tuyệt đối không ép SPD quá cao gây thâm hụt sát thương thực.",
  };
}
