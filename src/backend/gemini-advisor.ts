import type {
  BudgetTier,
  ChatRequestPayload,
  ChatSourceType,
  ClassBranchSlug,
  PowerAuditInput,
  PowerAuditReport,
} from "@/database/types";
import { analyzeCurrentPower } from "@/extensions/power-audit";
import {
  findDirectKnowledgeMatch,
  getServerCachedAnswer,
  isCacheableGeneralQuestion,
  retrieveKnowledge,
  setServerCachedAnswer,
  type RetrievedKnowledge,
} from "./knowledge-rag";

export interface EphemeralImageInput {
  base64: string;
  mimeType: string;
}

export interface GeminiAdviceResult {
  aiMode: "gemini" | "fallback";
  modelUsed?: string;
  aiAdvice: string;
  imagesProcessed: number;
  fallbackReason?: string;
}

export type ChatStreamEvent =
  | {
      type: "meta";
      source: ChatSourceType;
      modelUsed?: string;
      sourceCitations: string[];
    }
  | { type: "delta"; text: string }
  | {
      type: "done";
      fullText: string;
      source: ChatSourceType;
      cacheable: boolean;
      modelUsed?: string;
      fallbackReason?: string;
    };

const DEFAULT_CANDIDATE_MODELS = [
  "gemini-flash-latest",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
] as const;

function getCandidateModels(): string[] {
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (!envModel) return [...DEFAULT_CANDIDATE_MODELS];
  return [
    envModel,
    ...DEFAULT_CANDIDATE_MODELS.filter((m) => m !== envModel),
  ];
}

function buildGenerationConfig(
  includeThinkingConfig: boolean,
  temperature = 0.35
): Record<string, unknown> {
  if (includeThinkingConfig) {
    return {
      temperature,
      maxOutputTokens: 4096,
      thinkingConfig: { thinkingBudget: 0 },
    };
  }
  return {
    temperature,
    maxOutputTokens: 4096,
  };
}

function buildGroundedPrompt(
  input: PowerAuditInput,
  ruleReport: PowerAuditReport,
  imageCount: number
): string {
  const inventoryLines = ruleReport.inventoryVerdicts
    .map((v) => `- ${v.item} (${v.amountLabel}): [${v.actionLabel}] — ${v.advice}`)
    .join("\n");

  const gachaLines = ruleReport.gachaDecisions
    .map((g) => `- ${g.title}: [${g.actionLabel}] — ${g.reason}`)
    .join("\n");

  const flatStatsLine = [
    input.atkFlat ? `Công ${input.atkFlat.toLocaleString("vi-VN")}` : null,
    input.defFlat ? `Thủ ${input.defFlat.toLocaleString("vi-VN")}` : null,
    input.hpFlat ? `HP ${input.hpFlat.toLocaleString("vi-VN")}` : null,
    `Tốc Độ ${input.playerSpd.toLocaleString("vi-VN")}`,
    input.effectHitFlat ? `Trúng Hiệu Quả ${input.effectHitFlat.toLocaleString("vi-VN")}` : null,
    input.effectResFlat ? `Kháng Hiệu Quả ${input.effectResFlat.toLocaleString("vi-VN")}` : null,
    `Tinh Thông Nguyên Tố ${input.elementalMasteryFlat ?? 0}`,
    `Kháng Nguyên Tố ${input.elementalResFlat ?? 0}`,
    `Tinh Thông Vật Lý ${input.physicalMasteryFlat ?? 0}`,
    `Kháng Vật Lý ${input.physicalResFlat ?? 0}`,
  ]
    .filter(Boolean)
    .join(" • ");

  const pctStatsLine = [
    `Tỷ Lệ Chí Mạng ${input.critRatePct}%`,
    `ST Chí Mạng ${input.critDmgPct ?? 50}%`,
    `Chính Xác ${input.accuracyPct}%`,
    `Tỷ Lệ Chặn ${input.blockRatePct}%`,
    `BUFF ST ${input.buffDmgPct ?? 0}%`,
    `Kháng ST ${input.dmgResPct ?? 0}%`,
    `BUFF Trị Liệu ${input.healBuffPct ?? 0}%`,
    `Tăng ST Với Quái Vật ${input.monsterDmgPct ?? 0}%`,
    `Kháng ST Từ Quái ${input.monsterDmgResPct ?? 0}%`,
  ].join(" • ");

  const harmonyLine = `Hòa Hợp 5 Hệ (Cổ Vật): Gió ${input.harmonyWind ?? 0} • Nước ${input.harmonyWater ?? 0} • Lửa ${input.harmonyFire ?? 0} • Sáng ${input.harmonyLight ?? 0} • Tối ${input.harmonyDark ?? 0}`;

  const deepContextLines = [
    input.equipmentNote?.trim() ? `- Trang bị 5 ô hiện tại: ${input.equipmentNote.trim()}` : null,
    input.relicNote?.trim() ? `- Cổ Vật & Cộng Hưởng: ${input.relicNote.trim()}` : null,
    input.equippedSkillsNote?.trim() ? `- Bộ Skill đang lắp: ${input.equippedSkillsNote.trim()}` : null,
    input.fantomonTeamNote?.trim() ? `- Đội hình 4 Ảo Thú: ${input.fantomonTeamNote.trim()}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "Bạn là chuyên gia tối ưu Sát Thương Thực (Real DPS) & tài nguyên của tựa game Sword x Staff (bản Việt Nam Funtap).",
    "Hãy đưa ra lời phân tích SÂU, thực chiến bằng tiếng Việt (tối đa 420 từ, chia 4 mục rõ ràng), TUYỆT ĐỐI bám sát quy tắc chuẩn của game và kết quả Rule Engine bên dưới:",
    imageCount > 0
      ? `QUAN TRỌNG: Người chơi đã đính kèm ${imageCount} ảnh chụp màn hình trong game. Hãy đọc kỹ toàn bộ văn bản, chỉ số (cả dạng số lẫn %, Kháng Nguyên Tố, Kháng Vật Lý), trang bị, cổ vật, bộ kỹ năng và túi đồ trên ảnh để bổ sung/đối chiếu vào phân tích!`
      : "",
    "",
    `Hồ sơ người chơi: Cấp ${input.level} (${ruleReport.detectedTier}), Lực Chiến ${input.combatPower.toLocaleString("vi-VN")} (mốc tham chiếu ~${ruleReport.expectedLcForLevel.toLocaleString("vi-VN")}, tỷ lệ ${ruleReport.lcRatioPct}%), Ngày server ${input.serverDay}, Nhánh nghề ${input.classBranch}, Ngân sách ${input.budget}, Map hiện tại: ${input.currentMap || "Chưa ghi"}, Tổng cấp nghề ${input.totalClassLevel}/48, Cấp T2 ${input.t2ClassLevel}/16.`,
    `Chỉ số % (Tổng Hợp): ${pctStatsLine} (SPD Boss tham chiếu: ${input.bossSpd}).`,
    `Chỉ số số phẳng (Tổng Hợp): ${flatStatsLine}.`,
    harmonyLine,
    deepContextLines ? `Chi tiết Build hiện có:\n${deepContextLines}` : "",
    "",
    "Phán quyết Gacha từ Rule Engine:",
    gachaLines,
    "",
    "Phán quyết Đồ thừa (Dùng hay Để dành):",
    inventoryLines,
    "",
    input.userQuestion?.trim()
      ? `CÂU HỎI ƯU TIÊN CỦA NGƯỜI CHƠI: "${input.userQuestion.trim()}" — Hãy trả lời THẲNG và CHI TIẾT câu hỏi này (đặc biệt nếu có ảnh so sánh 2 trang bị/vật phẩm, hãy đọc chính xác từng dòng chỉ số của 2 món trên ảnh và kết luận rõ NÊN ĐỔI hay GIỮ LẠI + giải thích dựa trên hồ sơ nhân vật hiện tại) ngay ở Mục 1!`
      : "Người chơi muốn phân tích sâu: Tăng Sát Thương Thực (không LC ảo), tối ưu 5 ô trang bị (Vũ khí/Phụ/Giày = Tinh Thông; Mũ = Kháng NT; Áo = Kháng VL), bộ combo skill, lịch Gacha & xử lý đồ đang thừa.",
    "",
    "Định dạng trả lời:",
    input.userQuestion?.trim()
      ? "1. **Trả lời trực tiếp câu hỏi & So sánh chi tiết ảnh đính kèm (nếu có)**"
      : "1. **Tóm tắt chỉ số đọc được & Chẩn đoán LC Thực vs LC Ảo**",
    "2. **Tối ưu sâu Trang bị (5 ô), Cổ Vật, Kháng Nguyên Tố & Bộ Combo Skill**",
    "3. **Kế hoạch đi map, cày đồ & Lịch Gacha (Pet / Skill / Cổ Vật)**",
    "4. **Phán quyết Đồ đang thừa (Dùng ngay / Để dành)**",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildFallbackAdvice(input: PowerAuditInput, ruleReport: PowerAuditReport): string {
  const topWarning = ruleReport.warnings[0]
    ? `⚠️ Lưu ý khẩn: ${ruleReport.warnings[0]}`
    : "✅ Chưa phát hiện lỗi tài nguyên nghiêm trọng.";

  const topGacha = ruleReport.gachaDecisions
    .map((g) => `• ${g.title}: **${g.actionLabel}**`)
    .join("\n");

  return [
    `**Chẩn đoán nhanh (Rule Engine nội bộ — Cấp ${input.level} • ${input.combatPower.toLocaleString("vi-VN")} LC):**`,
    ruleReport.lcVerdictSummary,
    topWarning,
    "",
    "**Lịch Gacha khuyến nghị ngay lúc này:**",
    topGacha,
    "",
    "**Hành động tăng Sát Thương Thực (không LC ảo) ưu tiên nhất:**",
    `• ${ruleReport.realPowerActions[0]}`,
    `• ${ruleReport.mapAndGearPlan[0]}`,
  ].join("\n");
}

export async function generateGeminiAdvice(
  input: PowerAuditInput,
  ruleReport: PowerAuditReport,
  options?: {
    apiKey?: string;
    fetchFn?: typeof fetch;
    images?: EphemeralImageInput[];
  }
): Promise<GeminiAdviceResult> {
  const apiKey = (options?.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  const fetchFn = options?.fetchFn ?? fetch;
  const safeImages = (options?.images ?? []).slice(0, 3);

  if (!apiKey) {
    return {
      aiMode: "fallback",
      aiAdvice: buildFallbackAdvice(input, ruleReport),
      imagesProcessed: 0,
      fallbackReason:
        safeImages.length > 0
          ? "Chưa cấu hình GEMINI_API_KEY nên chưa đọc được ảnh — đang dùng phân tích từ Rule Engine nội bộ."
          : "Chưa cấu hình GEMINI_API_KEY — đang dùng phân tích chuẩn xác từ Rule Engine nội bộ.",
    };
  }

  const candidateModels = getCandidateModels();

  const parts: Array<
    { text: string } | { inline_data: { mime_type: string; data: string } }
  > = [{ text: buildGroundedPrompt(input, ruleReport, safeImages.length) }];

  for (const img of safeImages) {
    parts.push({
      inline_data: {
        mime_type: img.mimeType,
        data: img.base64,
      },
    });
  }

  let lastStatus = 0;
  let authFailed = false;
  const deadline = Date.now() + 24000; // Shared 24s budget across candidate models

  for (const model of candidateModels) {
    if (authFailed) break;

    for (const includeThinking of [true, false]) {
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 1500) break;

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), Math.min(15000, remainingMs));

      try {
        const response = await fetchFn(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: buildGenerationConfig(includeThinking, 0.35),
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          lastStatus = response.status;
          if (response.status === 401 || response.status === 403) {
            authFailed = true;
            break;
          }
          // Retry same model once without thinkingConfig on HTTP 400
          if (response.status === 400 && includeThinking) {
            continue;
          }
          break;
        }

        const data = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim();

        if (text) {
          return {
            aiMode: "gemini",
            modelUsed: model,
            aiAdvice: text,
            imagesProcessed: safeImages.length,
          };
        }
        break;
      } catch {
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  return {
    aiMode: "fallback",
    aiAdvice: buildFallbackAdvice(input, ruleReport),
    imagesProcessed: 0,
    fallbackReason:
      lastStatus > 0
        ? `Gemini API trả về mã ${lastStatus} trên các model hỗ trợ — đã tự động chuyển sang Rule Engine nội bộ.`
        : "Không thể kết nối Gemini API (mất mạng hoặc quá thời gian) — đã dùng Rule Engine nội bộ.",
  };
}

const VALID_CLASSES = new Set<ClassBranchSlug>([
  "sorcerer",
  "sage",
  "duelist",
  "knight",
]);
const VALID_BUDGETS = new Set<BudgetTier>(["f2p", "light", "mid"]);

function finiteNonNeg(val: unknown, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val)
    ? Math.max(0, val)
    : fallback;
}

function safeNote(val: unknown, maxLen = 300): string {
  return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
}

function buildProfileSummary(profile?: Partial<PowerAuditInput>): string | null {
  if (!profile || Object.keys(profile).length === 0) return null;

  const p = profile as Record<string, unknown>;
  const classBranch: ClassBranchSlug =
    typeof p.classBranch === "string" &&
    VALID_CLASSES.has(p.classBranch as ClassBranchSlug)
      ? (p.classBranch as ClassBranchSlug)
      : "sorcerer";
  const budget: BudgetTier =
    typeof p.budget === "string" && VALID_BUDGETS.has(p.budget as BudgetTier)
      ? (p.budget as BudgetTier)
      : "f2p";

  const merged: PowerAuditInput = {
    level: Math.max(1, finiteNonNeg(p.level, 1)),
    combatPower: finiteNonNeg(p.combatPower, 0),
    serverDay: Math.max(1, finiteNonNeg(p.serverDay, 1)),
    classBranch,
    budget,
    currentMap: safeNote(p.currentMap, 120),
    totalClassLevel: finiteNonNeg(p.totalClassLevel, 0),
    t2ClassLevel: finiteNonNeg(p.t2ClassLevel, 0),
    atkFlat: finiteNonNeg(p.atkFlat, 0),
    defFlat: finiteNonNeg(p.defFlat, 0),
    hpFlat: finiteNonNeg(p.hpFlat, 0),
    playerSpd: finiteNonNeg(p.playerSpd, 0),
    bossSpd: finiteNonNeg(p.bossSpd, 0),
    critRatePct: finiteNonNeg(p.critRatePct, 0),
    critDmgPct: finiteNonNeg(p.critDmgPct, 50),
    critResPct: finiteNonNeg(p.critResPct, 0),
    blockRatePct: finiteNonNeg(p.blockRatePct, 0),
    blockDmgResPct: finiteNonNeg(p.blockDmgResPct, 100),
    accuracyPct: finiteNonNeg(p.accuracyPct, 0),
    buffDmgPct: finiteNonNeg(p.buffDmgPct, 0),
    dmgResPct: finiteNonNeg(p.dmgResPct, 0),
    healBuffPct: finiteNonNeg(p.healBuffPct, 0),
    monsterDmgPct: finiteNonNeg(p.monsterDmgPct, 0),
    monsterDmgResPct: finiteNonNeg(p.monsterDmgResPct, 0),
    effectHitFlat: finiteNonNeg(p.effectHitFlat, 0),
    effectResFlat: finiteNonNeg(p.effectResFlat, 0),
    elementalMasteryFlat: finiteNonNeg(p.elementalMasteryFlat, 0),
    elementalMasteryPct: finiteNonNeg(p.elementalMasteryPct, 0),
    elementalResFlat: finiteNonNeg(p.elementalResFlat, 0),
    physicalMasteryFlat: finiteNonNeg(p.physicalMasteryFlat, 0),
    physicalResFlat: finiteNonNeg(p.physicalResFlat, 0),
    harmonyWind: finiteNonNeg(p.harmonyWind, 0),
    harmonyWater: finiteNonNeg(p.harmonyWater, 0),
    harmonyFire: finiteNonNeg(p.harmonyFire, 0),
    harmonyLight: finiteNonNeg(p.harmonyLight, 0),
    harmonyDark: finiteNonNeg(p.harmonyDark, 0),
    equipmentNote: safeNote(p.equipmentNote, 300),
    relicNote: safeNote(p.relicNote, 300),
    equippedSkillsNote: safeNote(p.equippedSkillsNote, 300),
    fantomonTeamNote: safeNote(p.fantomonTeamNote, 300),
    stellatie: finiteNonNeg(p.stellatie, 0),
    skillTickets: finiteNonNeg(p.skillTickets, 0),
    dawnium: finiteNonNeg(p.dawnium, 0),
    fateFruits: finiteNonNeg(p.fateFruits, 0),
    petCrystals: finiteNonNeg(p.petCrystals, 0),
    aurodrasilEnergy: finiteNonNeg(p.aurodrasilEnergy, 0),
    spareGearShards: finiteNonNeg(p.spareGearShards, 0),
    relicRollPct: Math.min(100, finiteNonNeg(p.relicRollPct, 0)),
    userQuestion: safeNote(p.userQuestion, 300),
  };

  const report = analyzeCurrentPower(merged);

  const masteryAndResParts = [
    `TT Nguyên Tố ${merged.elementalMasteryFlat ?? 0}`,
    `TT Vật Lý ${merged.physicalMasteryFlat ?? 0}`,
    `Kháng NT ${merged.elementalResFlat ?? 0}`,
    `Kháng VL ${merged.physicalResFlat ?? 0}`,
    `BUFF ST ${merged.buffDmgPct ?? 0}%`,
    `BUFF Trị Liệu ${merged.healBuffPct ?? 0}%`,
    `ST Quái ${merged.monsterDmgPct ?? 0}%`,
  ];

  const harmonyParts = [
    merged.harmonyWind ? `Gió ${merged.harmonyWind}` : null,
    merged.harmonyWater ? `Nước ${merged.harmonyWater}` : null,
    merged.harmonyFire ? `Lửa ${merged.harmonyFire}` : null,
    merged.harmonyLight ? `Sáng ${merged.harmonyLight}` : null,
    merged.harmonyDark ? `Tối ${merged.harmonyDark}` : null,
  ].filter(Boolean);

  const benchmarkLines = report.statBenchmarks.map(
    (b) => `- ${b.label}: ${b.currentDisplay} vs ${b.targetDisplay} [${b.statusLabel}]`
  );

  const warningLines = report.warnings.map((w) => `- ${w}`);

  const gachaInventoryLine = `Túi Gacha: Tinh Lệ ${merged.stellatie.toLocaleString("vi-VN")}, Vé Kỹ Năng ${merged.skillTickets.toLocaleString("vi-VN")}, Thần Tinh ${merged.dawnium.toLocaleString("vi-VN")}, Tinh Thể Ảo Thú ${merged.petCrystals.toLocaleString("vi-VN")}, Năng Lượng Thần Thụ ${merged.aurodrasilEnergy.toLocaleString("vi-VN")}.`;

  const buildNoteLines = [
    merged.equipmentNote ? `- Trang bị: ${merged.equipmentNote}` : null,
    merged.relicNote ? `- Cổ Vật: ${merged.relicNote}` : null,
    merged.equippedSkillsNote ? `- Bộ Skill: ${merged.equippedSkillsNote}` : null,
    merged.fantomonTeamNote ? `- Đội hình Ảo Thú: ${merged.fantomonTeamNote}` : null,
  ].filter(Boolean);

  const topAction = report.realPowerActions[0]
    ? `Ưu tiên Real DPS: ${report.realPowerActions[0]}`
    : null;

  return [
    `Hồ sơ nhân vật đang gắn: Cấp ${merged.level} (${report.detectedTier}), Lực Chiến ${merged.combatPower.toLocaleString("vi-VN")} (${report.lcRatioPct}% mốc chuẩn), Nhánh ${merged.classBranch}, Ngân sách ${merged.budget}, Ngày SV ${merged.serverDay}, Map: ${merged.currentMap || "Chưa ghi"}, Tổng cấp nghề ${merged.totalClassLevel}/48 (T2 ${merged.t2ClassLevel}/16).`,
    `Chỉ số chính: Crit ${merged.critRatePct}%, Chính Xác ${merged.accuracyPct}%, Chặn ${merged.blockRatePct}%, SPD ${merged.playerSpd} (Boss ${merged.bossSpd}).`,
    `Chỉ số nâng cao: ${masteryAndResParts.join(", ")}.`,
    harmonyParts.length > 0 ? `Hòa Hợp Cổ Vật: ${harmonyParts.join(", ")}.` : null,
    `Đánh giá Rule Engine: ${report.lcVerdictSummary}`,
    benchmarkLines.length > 0 ? `Đối chiếu Mốc Chỉ Số:\n${benchmarkLines.join("\n")}` : null,
    warningLines.length > 0 ? `Cảnh báo Rule Engine:\n${warningLines.join("\n")}` : null,
    gachaInventoryLine,
    buildNoteLines.length > 0 ? `Ghi chú Build:\n${buildNoteLines.join("\n")}` : null,
    topAction,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildChatUserPrompt(
  question: string,
  chunks: RetrievedKnowledge[],
  profileSummary: string | null,
  imageCount: number
): string {
  const ragBlock =
    chunks.length > 0
      ? chunks
          .map(
            (c, i) =>
              `[${i + 1}] ${c.title} (Nguồn: ${c.source})\n${c.content}`
          )
          .join("\n\n")
      : "Không tìm thấy đoạn kiến thức khớp trực tiếp trong Wiki nội bộ.";

  return [
    "Bạn là Trợ lý AI chuyên sâu về game Sword x Staff (bản Việt Nam Funtap).",
    "Quy tắc trả lời:",
    "- Trả lời đầy đủ, rõ ràng, thực chiến bằng tiếng Việt, ưu tiên bám sát dữ liệu đối chiếu bên dưới và tuyệt đối không bịa số liệu.",
    "- Giải thích ngắn gọn nhưng trọn vẹn (không bỏ lửng câu), có thể dùng gạch đầu dòng và nêu rõ hành động ưu tiên.",
    imageCount > 0
      ? `- Người chơi đã đính kèm ${imageCount} ảnh chụp màn hình. Hãy đọc kỹ toàn bộ chỉ số, dòng thuộc tính, trang bị/kỹ năng trong ảnh và đưa ra kết luận cụ thể.`
      : "",
    "",
    "=== KIẾN THỨC ĐỐI CHIẾU TỪ WIKI & CƠ CHẾ GAME (RAG) ===",
    ragBlock,
    profileSummary ? `\n=== HỒ SƠ NHÂN VẬT NGƯỜI CHƠI ===\n${profileSummary}` : "",
    "",
    "=== CÂU HỎI HIỆN TẠI ===",
    question || "Hãy đọc và phân tích chi tiết các ảnh chụp màn hình đính kèm cho tài khoản Sword x Staff của mình.",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildLocalRagFallback(
  question: string,
  chunks: RetrievedKnowledge[],
  profileSummary: string | null
): string {
  const lines: string[] = [
    `**Trả lời từ Kho Kiến Thức Nội Bộ (Local RAG)**`,
  ];

  if (chunks.length > 0) {
    lines.push(
      `Dưới đây là thông tin đối chiếu sát nhất cho câu hỏi "${question || "phân tích tài khoản"}":`,
      ""
    );
    for (const chunk of chunks.slice(0, 3)) {
      lines.push(`**• ${chunk.title}** _(${chunk.source})_`);
      lines.push(chunk.content);
      lines.push("");
    }
  } else {
    lines.push(
      "Chưa tìm thấy mục kiến thức trùng khớp trực tiếp trong Wiki nội bộ. Bạn có thể hỏi cụ thể hơn về nghề (Thuật Sĩ, Hiền Giả, Đấu Sĩ, Kỵ Sĩ), Ảo Thú (Nyxarchon, Pandarial), Cổ Vật, SPD hoặc cơ chế sát thương.",
      ""
    );
  }

  if (profileSummary) {
    lines.push("**Tóm tắt Rule Engine từ hồ sơ của bạn:**", profileSummary);
  }

  return lines.join("\n").trim();
}

function extractSseLineText(rawLine: string): string | null {
  const line = rawLine.trim();
  if (!line.startsWith("data:")) return null;
  const jsonStr = line.slice(5).trim();
  if (!jsonStr || jsonStr === "[DONE]") return null;

  try {
    const parsed = JSON.parse(jsonStr) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text =
      parsed.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("") ?? "";
    return text.length > 0 ? text : null;
  } catch {
    // Safely ignore malformed JSON lines in SSE stream
    return null;
  }
}

export async function* streamGameChat(
  payload: ChatRequestPayload,
  options?: { apiKey?: string; fetchFn?: typeof fetch }
): AsyncGenerator<ChatStreamEvent> {
  const question = payload.question.trim();
  const safeImages = (payload.images ?? []).slice(0, 3);
  const hasImages = safeImages.length > 0;
  const cacheable = isCacheableGeneralQuestion(question, hasImages);

  // 1. Server cache & direct static knowledge match (0 fetch calls)
  if (!payload.forceRefresh && cacheable) {
    const cached = getServerCachedAnswer(question);
    if (cached) {
      yield { type: "meta", source: "cache", sourceCitations: [] };
      yield { type: "delta", text: cached.answer };
      yield {
        type: "done",
        fullText: cached.answer,
        source: "cache",
        cacheable: false,
      };
      return;
    }

    const direct = findDirectKnowledgeMatch(question);
    if (direct) {
      const formatted = `${direct.answer}\n\n_Nguồn đối chiếu: ${direct.source}_`;
      yield {
        type: "meta",
        source: "knowledge_base",
        sourceCitations: [direct.source],
      };
      yield { type: "delta", text: formatted };
      yield {
        type: "done",
        fullText: formatted,
        source: "knowledge_base",
        cacheable: false,
      };
      return;
    }
  }

  // 2. Retrieve top-6 RAG chunks + optional profile summary + recent history
  const ragQuery = question || "trang bị chỉ số lực chiến sword x staff";
  const chunks = retrieveKnowledge(ragQuery, 6);
  const sourceCitations = Array.from(new Set(chunks.map((c) => c.source)));
  // Keep cacheable general answers 100% generic so personal stats/history never leak across users
  const profileSummary = cacheable ? null : buildProfileSummary(payload.profile);

  const apiKey = (options?.apiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  const fetchFn = options?.fetchFn ?? fetch;

  if (!apiKey) {
    const fallbackText = buildLocalRagFallback(question, chunks, profileSummary);
    yield { type: "meta", source: "fallback", sourceCitations };
    yield { type: "delta", text: fallbackText };
    yield {
      type: "done",
      fullText: fallbackText,
      source: "fallback",
      cacheable: false,
      fallbackReason: hasImages
        ? "Chưa cấu hình GEMINI_API_KEY nên chưa đọc được ảnh — đang dùng Kho Kiến Thức Nội Bộ (Local RAG)."
        : "Chưa cấu hình GEMINI_API_KEY — đang dùng Kho Kiến Thức Nội Bộ (Local RAG).",
    };
    return;
  }

  const recentHistory = cacheable ? [] : (payload.history ?? []).slice(-6);
  const contents: Array<{
    role: "user" | "model";
    parts: Array<
      { text: string } | { inline_data: { mime_type: string; data: string } }
    >;
  }> = recentHistory.map((turn) => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [{ text: turn.content }],
  }));

  const userParts: Array<
    { text: string } | { inline_data: { mime_type: string; data: string } }
  > = [
    {
      text: buildChatUserPrompt(
        question,
        chunks,
        profileSummary,
        safeImages.length
      ),
    },
  ];

  for (const img of safeImages) {
    userParts.push({
      inline_data: {
        mime_type: img.mimeType,
        data: img.base64,
      },
    });
  }

  contents.push({ role: "user", parts: userParts });

  const candidateModels = getCandidateModels();
  const deadline = Date.now() + 35000;
  let lastStatus = 0;
  let authFailed = false;

  for (const model of candidateModels) {
    if (authFailed) break;

    for (const includeThinking of [true, false]) {
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 1500) break;

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`;
      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(),
        Math.min(25000, remainingMs)
      );

      let metaEmitted = false;
      let fullText = "";

      try {
        const response = await fetchFn(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents,
            generationConfig: buildGenerationConfig(includeThinking, 0.35),
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          lastStatus = response.status;
          if (response.status === 401 || response.status === 403) {
            authFailed = true;
            break;
          }
          // Retry same model once without thinkingConfig on HTTP 400
          if (response.status === 400 && includeThinking) {
            continue;
          }
          break;
        }

        if (!response.body) {
          break;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() ?? "";

              for (const line of lines) {
                const deltaText = extractSseLineText(line);
                if (deltaText) {
                  if (!metaEmitted) {
                    metaEmitted = true;
                    yield {
                      type: "meta",
                      source: "gemini",
                      modelUsed: model,
                      sourceCitations,
                    };
                  }
                  fullText += deltaText;
                  yield { type: "delta", text: deltaText };
                }
              }
            }
          }

          // Flush any remaining buffered bytes/line after EOF
          buffer += decoder.decode();
          if (buffer.trim()) {
            for (const line of buffer.split("\n")) {
              const deltaText = extractSseLineText(line);
              if (deltaText) {
                if (!metaEmitted) {
                  metaEmitted = true;
                  yield {
                    type: "meta",
                    source: "gemini",
                    modelUsed: model,
                    sourceCitations,
                  };
                }
                fullText += deltaText;
                yield { type: "delta", text: deltaText };
              }
            }
          }
        } finally {
          reader.releaseLock();
        }

        if (fullText.trim().length > 0) {
          if (cacheable) {
            setServerCachedAnswer(question, fullText);
          }
          yield {
            type: "done",
            fullText,
            source: "gemini",
            cacheable,
            modelUsed: model,
          };
          return;
        }

        break;
      } catch {
        // If we already streamed partial content to the client, finish cleanly rather than mixing models
        if (metaEmitted && fullText.trim().length > 0) {
          yield {
            type: "done",
            fullText,
            source: "gemini",
            cacheable: false,
            modelUsed: model,
          };
          return;
        }
        break;
      } finally {
        clearTimeout(timer);
      }
    }
  }

  // All candidates failed -> Local RAG fallback
  const fallbackText = buildLocalRagFallback(question, chunks, profileSummary);
  yield { type: "meta", source: "fallback", sourceCitations };
  yield { type: "delta", text: fallbackText };
  yield {
    type: "done",
    fullText: fallbackText,
    source: "fallback",
    cacheable: false,
    fallbackReason:
      lastStatus > 0
        ? `Gemini API trả về mã ${lastStatus} trên các model hỗ trợ — đã chuyển sang Kho Kiến Thức Nội Bộ (Local RAG).`
        : "Không thể kết nối Gemini API (mất mạng hoặc quá thời gian) — đã chuyển sang Kho Kiến Thức Nội Bộ (Local RAG).",
  };
}
