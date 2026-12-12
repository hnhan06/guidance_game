import type { PowerAuditInput, PowerAuditReport } from "@/database/types";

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

  const CANDIDATE_MODELS = [
    "gemini-flash-latest",
    "gemini-3-flash-preview",
    "gemini-3.1-flash-lite",
  ];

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
  const deadline = Date.now() + 24000; // Shared 24s budget across candidate models

  for (const model of CANDIDATE_MODELS) {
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
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 1200,
          },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        lastStatus = response.status;
        // Short-circuit on invalid/unauthorized key instead of retrying all models
        if (response.status === 401 || response.status === 403) break;
        continue;
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();

      if (text) {
        return {
          aiMode: "gemini",
          modelUsed: model,
          aiAdvice: text,
          imagesProcessed: safeImages.length,
        };
      }
    } catch {
      // Try next candidate model within shared budget
    } finally {
      clearTimeout(timer);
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
