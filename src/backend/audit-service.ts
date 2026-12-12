import type { PowerAuditInput, PowerAuditReport } from "@/database/types";
import { analyzeCurrentPower } from "@/extensions/power-audit";
import {
  generateGeminiAdvice,
  type EphemeralImageInput,
  type GeminiAdviceResult,
} from "./gemini-advisor";

export interface AiAuditResponse extends GeminiAdviceResult {
  ruleReport: PowerAuditReport;
}

export async function runPowerAuditWithAI(
  input: PowerAuditInput,
  options?: {
    apiKey?: string;
    fetchFn?: typeof fetch;
    images?: EphemeralImageInput[];
  }
): Promise<AiAuditResponse> {
  const ruleReport = analyzeCurrentPower(input);
  // Images are processed purely in RAM and discarded right after the request finishes.
  const aiResult = await generateGeminiAdvice(input, ruleReport, options);
  return {
    ...aiResult,
    ruleReport,
  };
}
