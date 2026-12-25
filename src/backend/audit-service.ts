import type {
  MlPowerOptimizationReport,
  NextBestAction,
  PowerAuditInput,
  PowerAuditReport,
} from "@/database/types";
import { analyzeCurrentPower } from "@/extensions/power-audit";
import { rankNextBestActions } from "@/extensions/agent-tracker";
import { runMlPowerOptimization } from "@/extensions/ml-power-optimizer";

export interface LocalAuditResponse {
  aiMode: "local_ml";
  ruleReport: PowerAuditReport;
  nextBestActions: NextBestAction[];
  summaryAdvice: string;
  mlOptimization: MlPowerOptimizationReport;
}

export type AiAuditResponse = LocalAuditResponse;

function buildLocalSummaryAdvice(
  input: PowerAuditInput,
  ruleReport: PowerAuditReport,
  nextBestActions: NextBestAction[]
): string {
  const topWarning = ruleReport.warnings[0]
    ? `Lưu ý khẩn: ${ruleReport.warnings[0]}`
    : "Chưa phát hiện cảnh báo tài nguyên nghiêm trọng.";

  const gachaLines = ruleReport.gachaDecisions
    .map((g) => `• ${g.title}: **${g.actionLabel}**`)
    .join("\n");

  const actionLines = nextBestActions
    .slice(0, 3)
    .map((a, idx) => `${idx + 1}. **${a.title}** (Điểm tác động ${a.impactScore}/100): ${a.concreteStep}`)
    .join("\n");

  return [
    `**Chẩn đoán Agent Nội Bộ (Local ML • Cấp ${input.level} • ${input.combatPower.toLocaleString("vi-VN")} LC):**`,
    ruleReport.lcVerdictSummary,
    topWarning,
    "",
    "**Top việc ưu tiên làm ngay:**",
    actionLines,
    "",
    "**Lịch Gacha khuyến nghị:**",
    gachaLines,
  ].join("\n");
}

export function runLocalPowerAudit(input: PowerAuditInput): LocalAuditResponse {
  const ruleReport = analyzeCurrentPower(input);
  const nextBestActions = rankNextBestActions(input, ruleReport);
  const summaryAdvice = buildLocalSummaryAdvice(input, ruleReport, nextBestActions);

  return {
    aiMode: "local_ml",
    ruleReport,
    nextBestActions,
    summaryAdvice,
    mlOptimization: runMlPowerOptimization(input, undefined, { bossId: input.targetBossId }),
  };
}

export async function runPowerAuditWithAI(
  input: PowerAuditInput
): Promise<LocalAuditResponse> {
  return runLocalPowerAudit(input);
}
