import type { AuditSeverity } from "@/database/types";

export const GRAND_TREASURE_TARGET = 3240;
export const WEEKLY_ENERGY_ESTIMATE = 2250;
export const BED_EXP_CAP_HOURS = 36;

export interface TreasureProgress {
  currentEnergy: number;
  targetEnergy: number;
  percent: number;
  missingEnergy: number;
  estimatedWeeksNeeded: number;
  readyToClear5Floors: boolean;
  advice: string;
}

export interface BedExpStatus {
  hoursElapsed: number;
  hoursRemaining: number;
  percentFull: number;
  severity: AuditSeverity;
  advice: string;
}

export function calculateTreasureProgress(currentEnergy: number): TreasureProgress {
  const safeEnergy = Math.max(0, Number.isFinite(currentEnergy) ? Math.floor(currentEnergy) : 0);
  const missingEnergy = Math.max(0, GRAND_TREASURE_TARGET - safeEnergy);
  const percent = Math.min(100, Math.round((safeEnergy / GRAND_TREASURE_TARGET) * 100));
  const readyToClear5Floors = safeEnergy >= GRAND_TREASURE_TARGET;
  const estimatedWeeksNeeded = readyToClear5Floors
    ? 0
    : Math.ceil(missingEnergy / WEEKLY_ENERGY_ESTIMATE);

  const advice = readyToClear5Floors
    ? "ĐỦ MỐC 3.240! Bạn có thể dọn trọn từ Tầng 1 → Tầng 5 trong kỳ có Tượng Thần May Mắn hoặc Đá Nguyên Thủy (Tầng 5 chọn Ô Trái Cùng > Ô Phải Cùng > Ô Giữa)."
    : `CHƯA ĐỦ MỐC — Tuyệt đối KHÔNG xả lẻ! Còn thiếu ${missingEnergy.toLocaleString("vi-VN")} Năng Lượng Aurodrasil (ước tính tích thêm ~${estimatedWeeksNeeded} tuần). Năng lượng được bảo lưu xuyên chu kỳ.`;

  return {
    currentEnergy: safeEnergy,
    targetEnergy: GRAND_TREASURE_TARGET,
    percent,
    missingEnergy,
    estimatedWeeksNeeded,
    readyToClear5Floors,
    advice,
  };
}

export function calculateBedExpStatus(
  lastClaimTimestamp: number,
  nowTimestamp: number = Date.now(),
): BedExpStatus {
  const diffMs = Math.max(0, nowTimestamp - lastClaimTimestamp);
  const hoursElapsed = Number((diffMs / (1000 * 60 * 60)).toFixed(1));
  const hoursRemaining = Number(Math.max(0, BED_EXP_CAP_HOURS - hoursElapsed).toFixed(1));
  const percentFull = Math.min(100, Math.round((hoursElapsed / BED_EXP_CAP_HOURS) * 100));

  if (hoursElapsed >= BED_EXP_CAP_HOURS) {
    return {
      hoursElapsed,
      hoursRemaining: 0,
      percentFull: 100,
      severity: "critical",
      advice: "ĐÃ TRÀN TRẦN 36 GIỜ! Hãy đẩy ải cao nhất có thể rồi thu hoạch EXP Giường ngay lập tức.",
    };
  }

  if (hoursElapsed >= 28) {
    return {
      hoursElapsed,
      hoursRemaining,
      percentFull,
      severity: "warn",
      advice: `Sắp chạm trần 36 giờ (còn ${hoursRemaining}h). Chuẩn bị đẩy ải và nhận EXP Giường trước giờ reset ngày.`,
    };
  }

  return {
    hoursElapsed,
    hoursRemaining,
    percentFull,
    severity: "good",
    advice: `Đang tích lũy an toàn (${hoursElapsed}h / 36h). Chỉ nhận ĐÚNG 1 lần ngay trước giờ reset ngày sau khi đẩy ải cao nhất.`,
  };
}
