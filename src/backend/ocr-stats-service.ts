import type { ClassBranchSlug, PowerAuditInput } from "@/database/types";
import { CATALOG_SKILLS } from "@/database/catalog/index";
import { FANTOMONS } from "@/database/fantomons";
import {
  matchFantomonFromOcrText,
  matchSkillsFromOcrText,
  normalizeForMatch,
} from "@/extensions/local-ocr-parser";

export const MAX_OCR_IMAGE_BYTES = 3_500_000;
export const MAX_OCR_IMAGES = 7;

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const VALID_CLASS_BRANCHES = new Set<ClassBranchSlug>([
  "sorcerer",
  "sage",
  "duelist",
  "knight",
]);
const DEFAULT_DEADLINE_MS = 22_000;

export interface OcrImageInput {
  imageBase64: string;
  mimeType: string;
}

export interface OcrStatsRequest {
  images?: OcrImageInput[];
  imageBase64?: string;
  mimeType?: string;
}

export type OcrStatsResult =
  | {
      ok: true;
      stats: Partial<PowerAuditInput>;
      detectedFieldsCount: number;
      modelUsed: string;
      warningsVi: string[];
    }
  | {
      ok: false;
      status: 400 | 401 | 502 | 503;
      errorVi: string;
      needsApiKey?: boolean;
    };

export function validateOcrImagePayload(
  imageBase64: unknown,
  mimeType: unknown
): { ok: true; base64: string; mimeType: string } | { ok: false; errorVi: string } {
  if (typeof mimeType !== "string" || !ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())) {
    return {
      ok: false,
      errorVi: "Định dạng ảnh không hợp lệ (chỉ hỗ trợ PNG, JPEG hoặc WebP).",
    };
  }
  if (typeof imageBase64 !== "string") {
    return { ok: false, errorVi: "Thiếu dữ liệu ảnh Base64." };
  }

  const stripped = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "").trim();
  if (!stripped || !/^[A-Za-z0-9+/=]+$/.test(stripped)) {
    return { ok: false, errorVi: "Dữ liệu ảnh Base64 không hợp lệ." };
  }

  const estimatedBytes = Math.floor((stripped.length * 3) / 4);
  if (estimatedBytes > MAX_OCR_IMAGE_BYTES) {
    return {
      ok: false,
      errorVi: "Ảnh vượt quá giới hạn 3.5MB. Vui lòng cắt gọn hoặc giảm kích thước ảnh.",
    };
  }

  return { ok: true, base64: stripped, mimeType: mimeType.toLowerCase() };
}

export function validateOcrImagesPayload(
  req: OcrStatsRequest
):
  | { ok: true; images: Array<{ base64: string; mimeType: string }> }
  | { ok: false; errorVi: string } {
  if (req.images !== undefined) {
    if (!Array.isArray(req.images) || req.images.length === 0) {
      return { ok: false, errorVi: "Cần ít nhất 1 ảnh để quét chỉ số." };
    }
    if (req.images.length > MAX_OCR_IMAGES) {
      return {
        ok: false,
        errorVi: `Chỉ hỗ trợ tối đa ${MAX_OCR_IMAGES} ảnh mỗi lần quét.`,
      };
    }

    const validated: Array<{ base64: string; mimeType: string }> = [];
    for (const item of req.images) {
      if (!item || typeof item !== "object") {
        return { ok: false, errorVi: "Dữ liệu ảnh trong danh sách không hợp lệ." };
      }
      const single = validateOcrImagePayload(item.imageBase64, item.mimeType);
      if (!single.ok) return single;
      validated.push({ base64: single.base64, mimeType: single.mimeType });
    }
    return { ok: true, images: validated };
  }

  if (req.imageBase64 !== undefined || req.mimeType !== undefined) {
    const single = validateOcrImagePayload(req.imageBase64, req.mimeType);
    if (!single.ok) return single;
    return { ok: true, images: [{ base64: single.base64, mimeType: single.mimeType }] };
  }

  return { ok: false, errorVi: "Thiếu dữ liệu ảnh để quét." };
}

function parseSanitizedNumber(raw: unknown, min = 0, max = 500_000_000): number | undefined {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return undefined;
    return Math.min(max, Math.max(min, raw));
  }
  if (typeof raw === "string") {
    const cleaned = raw.trim().toLowerCase().replace(/,/g, "").replace(/%/g, "").replace(/\s+/g, "");
    if (!cleaned) return undefined;
    const m = cleaned.match(/^(-?\d+(?:\.\d+)?)([km])?$/);
    if (m) {
      let val = Number(m[1]);
      if (m[2] === "k") val *= 1000;
      if (m[2] === "m") val *= 1_000_000;
      if (Number.isFinite(val)) return Math.min(max, Math.max(min, Math.round(val * 100) / 100));
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) {
      return Math.min(max, Math.max(min, parsed));
    }
  }
  return undefined;
}

function normalizeClassBranch(raw: unknown): ClassBranchSlug | undefined {
  if (typeof raw !== "string") return undefined;
  const s = raw.trim().toLowerCase();
  if (VALID_CLASS_BRANCHES.has(s as ClassBranchSlug)) return s as ClassBranchSlug;
  if (s.includes("thuật") || s.includes("hủy diệt") || s.includes("sorc") || s.includes("destroy") || s.includes("archmage")) {
    return "sorcerer";
  }
  if (s.includes("hiền") || s.includes("thống trị") || s.includes("sage") || s.includes("dominat")) {
    return "sage";
  }
  if (s.includes("đấu") || s.includes("chinh phục") || s.includes("duel") || s.includes("conquer") || s.includes("swordsman")) {
    return "duelist";
  }
  if (s.includes("kỵ") || s.includes("vệ binh") || s.includes("knight") || s.includes("paladin") || s.includes("guard")) {
    return "knight";
  }
  return undefined;
}

function resolveSkillSlugs(
  rawItems: unknown,
  slotType: "technique" | "arcana",
  classBranch?: ClassBranchSlug
): string[] {
  if (!Array.isArray(rawItems)) return [];
  const resolved: string[] = [];
  const seen = new Set<string>();

  for (const item of rawItems) {
    if (typeof item !== "string" || !item.trim()) continue;
    const trimmed = item.trim();
    const norm = normalizeForMatch(trimmed);

    const exact = CATALOG_SKILLS.find(
      (s) =>
        s.slotType === slotType &&
        (!classBranch || s.classBranch === classBranch) &&
        (s.slug.toLowerCase() === trimmed.toLowerCase() || normalizeForMatch(s.slug) === norm)
    );

    if (exact) {
      if (!seen.has(exact.slug)) {
        seen.add(exact.slug);
        resolved.push(exact.slug);
      }
      continue;
    }

    const fuzzy = matchSkillsFromOcrText(trimmed, slotType, classBranch, 1);
    for (const slug of fuzzy) {
      if (!seen.has(slug)) {
        seen.add(slug);
        resolved.push(slug);
      }
    }
  }

  return resolved.slice(0, 4);
}

function resolveFantomonId(rawFantomon: unknown): string | undefined {
  if (typeof rawFantomon !== "string" || !rawFantomon.trim()) return undefined;
  const trimmed = rawFantomon.trim();
  const norm = normalizeForMatch(trimmed);

  const exact = FANTOMONS.find(
    (f) => f.id.toLowerCase() === trimmed.toLowerCase() || normalizeForMatch(f.id) === norm
  );
  if (exact) return exact.id;

  return matchFantomonFromOcrText(trimmed);
}

export function sanitizeExtractedStatsJson(rawObj: unknown): {
  stats: Partial<PowerAuditInput>;
  detectedFieldsCount: number;
  warningsVi: string[];
} {
  if (!rawObj || typeof rawObj !== "object" || Array.isArray(rawObj)) {
    return { stats: {}, detectedFieldsCount: 0, warningsVi: ["Không đọc được cấu trúc chỉ số từ ảnh."] };
  }

  const r = rawObj as Record<string, unknown>;
  const stats: Partial<PowerAuditInput> = {};
  const warningsVi: string[] = [];

  if (typeof r.characterName === "string" && r.characterName.trim().length > 0) {
    stats.characterName = r.characterName.trim().slice(0, 40);
  }
  const branch = normalizeClassBranch(r.classBranch);
  if (branch) stats.classBranch = branch;

  const flatSpecs: Array<[keyof PowerAuditInput, number, number]> = [
    ["level", 1, 250],
    ["combatPower", 0, 500_000_000],
    ["atkFlat", 0, 50_000_000],
    ["defFlat", 0, 50_000_000],
    ["hpFlat", 0, 500_000_000],
    ["playerSpd", 0, 1_000_000],
    ["elementalMasteryFlat", 0, 1_000_000],
    ["physicalMasteryFlat", 0, 1_000_000],
    ["elementalResFlat", 0, 1_000_000],
    ["physicalResFlat", 0, 1_000_000],
    ["effectHitFlat", 0, 1_000_000],
    ["effectResFlat", 0, 1_000_000],
    ["harmonyLight", 0, 500_000],
    ["harmonyDark", 0, 500_000],
    ["harmonyFire", 0, 500_000],
    ["harmonyWater", 0, 500_000],
    ["harmonyWind", 0, 500_000],
  ];

  for (const [key, min, max] of flatSpecs) {
    const val = parseSanitizedNumber(r[key], min, max);
    if (val !== undefined) {
      (stats as Record<string, number>)[key] = Math.round(val);
    }
  }

  const pctSpecs: Array<[keyof PowerAuditInput, number, number]> = [
    ["critRatePct", 0, 200],
    ["critDmgPct", 0, 600],
    ["critResPct", 0, 200],
    ["accuracyPct", 0, 200],
    ["blockRatePct", 0, 250],
    ["blockDmgResPct", 0, 250],
    ["buffDmgPct", 0, 400],
    ["dmgResPct", 0, 150],
    ["healBuffPct", 0, 400],
    ["monsterDmgPct", 0, 400],
    ["monsterDmgResPct", 0, 150],
  ];

  for (const [key, min, max] of pctSpecs) {
    const val = parseSanitizedNumber(r[key], min, max);
    if (val !== undefined) {
      (stats as Record<string, number>)[key] = Math.round(val * 100) / 100;
    }
  }

  const loadoutRaw =
    r.equippedLoadout && typeof r.equippedLoadout === "object" && !Array.isArray(r.equippedLoadout)
      ? (r.equippedLoadout as Record<string, unknown>)
      : r;

  const techniques = resolveSkillSlugs(loadoutRaw.techniques, "technique", branch);
  const arcana = resolveSkillSlugs(loadoutRaw.arcana, "arcana", branch);
  const mainFantomonId = resolveFantomonId(
    loadoutRaw.mainFantomonId ?? loadoutRaw.mainFantomon
  );

  if (techniques.length > 0 || arcana.length > 0 || mainFantomonId) {
    stats.equippedLoadout = {
      techniques,
      arcana,
      ...(mainFantomonId ? { mainFantomonId } : {}),
    };
  }

  const scalarKeysCount = Object.keys(stats).filter(
    (k) => k !== "equippedLoadout" && stats[k as keyof PowerAuditInput] !== undefined
  ).length;
  const loadoutCount =
    techniques.length + arcana.length + (mainFantomonId ? 1 : 0);
  const detectedFieldsCount = scalarKeysCount + loadoutCount;

  if (detectedFieldsCount === 0) {
    warningsVi.push("Không tìm thấy chỉ số nhân vật rõ ràng trong ảnh.");
  } else if (detectedFieldsCount < 4) {
    warningsVi.push("Chỉ nhận diện được một số ít chỉ số; hãy kiểm tra và bổ sung các ô còn lại.");
  }

  return { stats, detectedFieldsCount, warningsVi };
}

const OCR_SYSTEM_PROMPT = `You are a game screenshot stat extractor for the RPG "Sword x Staff" (Vietnamese / English SEA UI).
Extract character stats and equipped loadout from the provided 1-7 screenshots and return ONLY valid JSON (no markdown fences, no commentary).
IMPORTANT UNIT RULES:
- Flat stats (no %): level, combatPower (Lực Chiến / CP / Power), atkFlat (Tấn Công / ATK), defFlat (Phòng Thủ / DEF), hpFlat (Sinh Lực / HP), playerSpd (Tốc Độ / SPD), elementalMasteryFlat (Tinh Thông Nguyên Tố / Elemental Mastery), physicalMasteryFlat (Tinh Thông Vật Lý / Physical Mastery), elementalResFlat (Kháng Nguyên Tố / Elem RES), physicalResFlat (Kháng Vật Lý / Phys RES), effectHitFlat (Trúng Hiệu Quả / Effect Hit), effectResFlat (Kháng Hiệu Quả / Effect RES), harmonyLight, harmonyDark, harmonyFire, harmonyWater, harmonyWind.
- Percentage stats (%): critRatePct (Tỷ Lệ Chí Mạng / Crit Rate), critDmgPct (ST Chí Mạng / Crit DMG), critResPct (Kháng Chí Mạng / Crit RES), accuracyPct (Chính Xác / Accuracy), blockRatePct (Tỷ Lệ Chặn / Block Rate), blockDmgResPct (Kháng Chặn ST / Block DMG RES), buffDmgPct (BUFF ST / DMG Bonus), dmgResPct (Kháng ST / DMG RES), healBuffPct (BUFF Trị Liệu / Heal Bonus), monsterDmgPct (ST Quái / Monster DMG), monsterDmgResPct (Kháng ST Quái / Monster DMG RES).
- classBranch must be one of: "sorcerer", "sage", "duelist", "knight" (or null if unknown).
- characterName: string or null.
- equippedLoadout: { techniques: string[], arcana: string[], mainFantomonId: string | null } using the visible skill/fantomon names in Vietnamese or English.
Omit or set null for any stat not clearly visible in the screenshots. Return plain numbers (e.g. "2.1M" -> 2100000, "26.5%" -> 26.5).`;

function buildCandidateModels(): string[] {
  const candidates = [
    process.env.OPENROUTER_VISION_MODEL?.trim(),
    "openai/gpt-4o-mini",
    "qwen/qwen2.5-vl-72b-instruct:free",
  ].filter((m): m is string => Boolean(m));
  return Array.from(new Set(candidates));
}

function extractMessageText(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) =>
        part && typeof part === "object" && "text" in part && typeof part.text === "string"
          ? part.text
          : ""
      )
      .join("\n");
  }
  return "";
}

export async function extractStatsFromScreenshot(
  req: OcrStatsRequest,
  options?: {
    apiKey?: string;
    fetchImpl?: typeof fetch;
    deadlineMs?: number;
  }
): Promise<OcrStatsResult> {
  const validated = validateOcrImagesPayload(req);
  if (!validated.ok) {
    return { ok: false, status: 400, errorVi: validated.errorVi };
  }

  const apiKey = (options?.apiKey ?? process.env.OPENROUTER_API_KEY ?? "").trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      needsApiKey: true,
      errorVi:
        "Chưa cấu hình OPENROUTER_API_KEY trong .env.local nên chưa thể quét ảnh bằng AI. Bạn vẫn có thể dùng Quét nhanh hoặc nhập chỉ số trực tiếp bên dưới.",
    };
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const deadlineAt = Date.now() + (options?.deadlineMs ?? DEFAULT_DEADLINE_MS);
  const models = buildCandidateModels();
  let lastErrorMsg = "Không thể kết nối dịch vụ quét ảnh AI.";

  for (const model of models) {
    const remainingMs = deadlineAt - Date.now();
    if (remainingMs <= 500) {
      return {
        ok: false,
        status: 502,
        errorVi: "Hết thời gian chờ phản hồi từ dịch vụ quét ảnh AI. Vui lòng thử lại.",
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remainingMs);

    try {
      const res = await fetchFn(OPENROUTER_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "X-Title": "Sword x Staff Wiki OCR",
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: OCR_SYSTEM_PROMPT,
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Extract all visible character stats, equipped techniques, arcana, and main fantomon from these screenshots into JSON.",
                },
                ...validated.images.map((img) => ({
                  type: "image_url",
                  image_url: {
                    url: `data:${img.mimeType};base64,${img.base64}`,
                  },
                })),
              ],
            },
          ],
        }),
      });

      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          status: 401,
          needsApiKey: true,
          errorVi: "OPENROUTER_API_KEY không hợp lệ hoặc đã bị từ chối quyền truy cập.",
        };
      }

      if (res.status === 404 || res.status === 429 || res.status >= 500) {
        lastErrorMsg = `Dịch vụ AI tạm thời quá tải (HTTP ${res.status}).`;
        continue;
      }

      if (!res.ok) {
        return {
          ok: false,
          status: 502,
          errorVi: `Dịch vụ quét ảnh AI trả về lỗi HTTP ${res.status}.`,
        };
      }

      const data = (await res.json()) as {
        choices?: Array<{
          message?: {
            content?: unknown;
          };
        }>;
      };
      const text = extractMessageText(data.choices?.[0]?.message?.content);
      const cleanedJson = text
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      const parsed = JSON.parse(cleanedJson);
      const { stats, detectedFieldsCount, warningsVi } = sanitizeExtractedStatsJson(parsed);

      return {
        ok: true,
        stats,
        detectedFieldsCount,
        modelUsed: model,
        warningsVi,
      };
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        lastErrorMsg = "Quá thời gian chờ phân tích ảnh.";
        break;
      }
      lastErrorMsg = "Lỗi xử lý dữ liệu phản hồi từ dịch vụ AI.";
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    ok: false,
    status: 502,
    errorVi: `Không thể phân tích ảnh lúc này (${lastErrorMsg}). Vui lòng thử Quét nhanh hoặc nhập tay.`,
  };
}
