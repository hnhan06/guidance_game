import { streamGameChat } from "@/backend/gemini-advisor";
import type {
  BudgetTier,
  ChatRequestPayload,
  ClassBranchSlug,
  PowerAuditInput,
} from "@/database/types";

const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
const VALID_CLASSES = new Set<ClassBranchSlug>([
  "sorcerer",
  "sage",
  "duelist",
  "knight",
]);
const VALID_BUDGETS = new Set<BudgetTier>(["f2p", "light", "mid"]);
const BASE64_REGEX = /^[A-Za-z0-9+/=\r\n]+$/;
const MAX_QUESTION_LEN = 1500;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_CONTENT_LEN = 2000;
const MAX_IMAGES = 3;
const MAX_TOTAL_IMAGE_BASE64_LEN = 3_500_000;
const MAX_PROFILE_NOTE_LEN = 300;

function finiteNonNeg(val: unknown): number | undefined {
  return typeof val === "number" && Number.isFinite(val)
    ? Math.max(0, val)
    : undefined;
}

function safeNote(val: unknown): string | undefined {
  return typeof val === "string"
    ? val.trim().slice(0, MAX_PROFILE_NOTE_LEN)
    : undefined;
}

const PROFILE_NUMERIC_KEYS = [
  "level",
  "combatPower",
  "serverDay",
  "totalClassLevel",
  "t2ClassLevel",
  "atkFlat",
  "defFlat",
  "hpFlat",
  "playerSpd",
  "bossSpd",
  "critRatePct",
  "critDmgPct",
  "critResPct",
  "blockRatePct",
  "blockDmgResPct",
  "accuracyPct",
  "buffDmgPct",
  "dmgResPct",
  "healBuffPct",
  "monsterDmgPct",
  "monsterDmgResPct",
  "effectHitFlat",
  "effectResFlat",
  "elementalMasteryFlat",
  "elementalMasteryPct",
  "elementalResFlat",
  "physicalMasteryFlat",
  "physicalResFlat",
  "harmonyWind",
  "harmonyWater",
  "harmonyFire",
  "harmonyLight",
  "harmonyDark",
  "stellatie",
  "skillTickets",
  "dawnium",
  "fateFruits",
  "petCrystals",
  "aurodrasilEnergy",
  "spareGearShards",
  "relicRollPct",
] as const;

const PROFILE_STRING_KEYS = [
  "currentMap",
  "equipmentNote",
  "relicNote",
  "equippedSkillsNote",
  "fantomonTeamNote",
  "userQuestion",
] as const;

function sanitizeProfile(raw: Record<string, unknown>): Partial<PowerAuditInput> {
  const clean: Partial<PowerAuditInput> = {};

  if (
    typeof raw.classBranch === "string" &&
    VALID_CLASSES.has(raw.classBranch as ClassBranchSlug)
  ) {
    clean.classBranch = raw.classBranch as ClassBranchSlug;
  }
  if (
    typeof raw.budget === "string" &&
    VALID_BUDGETS.has(raw.budget as BudgetTier)
  ) {
    clean.budget = raw.budget as BudgetTier;
  }

  for (const key of PROFILE_NUMERIC_KEYS) {
    const num = finiteNonNeg(raw[key]);
    if (num !== undefined) {
      clean[key] = key === "relicRollPct" ? Math.min(100, num) : num;
    }
  }

  for (const key of PROFILE_STRING_KEYS) {
    const str = safeNote(raw[key]);
    if (str !== undefined) {
      clean[key] = str;
    }
  }

  return clean;
}

function jsonError(message: string, status = 400): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function validateChatPayload(
  body: unknown
): { ok: true; data: ChatRequestPayload } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Payload phải là một JSON object hợp lệ." };
  }

  const b = body as Record<string, unknown>;

  // Validate images (optional, max 3, strict MIME + base64 + total size)
  const images: Array<{ base64: string; mimeType: string }> = [];
  if (b.images !== undefined) {
    if (!Array.isArray(b.images)) {
      return { ok: false, error: "Trường images phải là một mảng." };
    }
    if (b.images.length > MAX_IMAGES) {
      return {
        ok: false,
        error: `Chỉ hỗ trợ tối đa ${MAX_IMAGES} ảnh đính kèm mỗi lượt hỏi.`,
      };
    }

    let totalBase64Len = 0;
    for (const raw of b.images) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return { ok: false, error: "Phần tử trong images không hợp lệ." };
      }
      const img = raw as Record<string, unknown>;
      if (
        typeof img.mimeType !== "string" ||
        !ALLOWED_MIME.has(img.mimeType)
      ) {
        return {
          ok: false,
          error: "Định dạng ảnh không được hỗ trợ (chỉ chấp nhận PNG, JPEG, WEBP).",
        };
      }
      if (
        typeof img.base64 !== "string" ||
        img.base64.length === 0 ||
        !BASE64_REGEX.test(img.base64)
      ) {
        return { ok: false, error: "Dữ liệu base64 của ảnh không hợp lệ." };
      }
      totalBase64Len += img.base64.length;
      if (totalBase64Len > MAX_TOTAL_IMAGE_BASE64_LEN) {
        return {
          ok: false,
          error: "Tổng dung lượng ảnh vượt quá giới hạn cho phép (3.5MB base64).",
        };
      }
      images.push({ base64: img.base64, mimeType: img.mimeType });
    }
  }

  // Validate question (trimmed; required unless images >= 1; max 1500 chars)
  let question = "";
  if (b.question !== undefined) {
    if (typeof b.question !== "string") {
      return { ok: false, error: "Trường question phải là chuỗi ký tự." };
    }
    question = b.question.trim();
  }
  if (question.length === 0 && images.length === 0) {
    return {
      ok: false,
      error: "Vui lòng nhập câu hỏi hoặc đính kèm ít nhất 1 ảnh chụp màn hình.",
    };
  }
  if (question.length > MAX_QUESTION_LEN) {
    return {
      ok: false,
      error: `Câu hỏi vượt quá giới hạn ${MAX_QUESTION_LEN} ký tự.`,
    };
  }

  // Validate history (optional, max 12 items)
  let history: Array<{ role: "user" | "assistant"; content: string }> | undefined;
  if (b.history !== undefined) {
    if (!Array.isArray(b.history)) {
      return { ok: false, error: "Trường history phải là một mảng." };
    }
    if (b.history.length > MAX_HISTORY_ITEMS) {
      return {
        ok: false,
        error: `Lịch sử hội thoại vượt quá giới hạn ${MAX_HISTORY_ITEMS} lượt.`,
      };
    }
    history = [];
    for (const item of b.history) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return { ok: false, error: "Phần tử trong history không hợp lệ." };
      }
      const turn = item as Record<string, unknown>;
      if (turn.role !== "user" && turn.role !== "assistant") {
        return {
          ok: false,
          error: "role trong history phải là 'user' hoặc 'assistant'.",
        };
      }
      if (
        typeof turn.content !== "string" ||
        turn.content.length > MAX_HISTORY_CONTENT_LEN
      ) {
        return {
          ok: false,
          error: `Nội dung mỗi lượt history phải là chuỗi tối đa ${MAX_HISTORY_CONTENT_LEN} ký tự.`,
        };
      }
      history.push({ role: turn.role, content: turn.content });
    }
  }

  // Validate forceRefresh (optional boolean)
  let forceRefresh: boolean | undefined;
  if (b.forceRefresh !== undefined) {
    if (typeof b.forceRefresh !== "boolean") {
      return { ok: false, error: "Trường forceRefresh phải là boolean." };
    }
    forceRefresh = b.forceRefresh;
  }

  // Validate & sanitize profile (optional plain object)
  let profile: Partial<PowerAuditInput> | undefined;
  if (b.profile !== undefined) {
    if (!b.profile || typeof b.profile !== "object" || Array.isArray(b.profile)) {
      return { ok: false, error: "Trường profile phải là một object." };
    }
    profile = sanitizeProfile(b.profile as Record<string, unknown>);
  }

  return {
    ok: true,
    data: {
      question,
      ...(history ? { history } : {}),
      ...(profile ? { profile } : {}),
      ...(images.length > 0 ? { images } : {}),
      ...(forceRefresh !== undefined ? { forceRefresh } : {}),
    },
  };
}

export async function POST(req: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonError("Không thể đọc JSON từ yêu cầu.", 400);
  }

  const validated = validateChatPayload(rawBody);
  if (!validated.ok) {
    return jsonError(validated.error, 400);
  }

  const headerKey = req.headers.get("x-gemini-api-key")?.trim();
  const apiKey = headerKey || process.env.GEMINI_API_KEY;
  const encoder = new TextEncoder();

  let cancelled = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const evt of streamGameChat(validated.data, { apiKey })) {
          if (cancelled) break;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(evt)}\n\n`));
        }
      } catch {
        if (!cancelled) {
          const errEvt = {
            type: "done",
            fullText:
              "Đã xảy ra lỗi ngoài ý muốn trong quá trình tạo câu trả lời. Vui lòng thử lại.",
            source: "fallback",
            cacheable: false,
            fallbackReason: "Lỗi luồng SSE nội bộ.",
          };
          try {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(errEvt)}\n\n`)
            );
          } catch {
            // Stream already closed by client disconnect
          }
        }
      } finally {
        if (!cancelled) {
          try {
            controller.close();
          } catch {
            // Stream already closed
          }
        }
      }
    },
    cancel() {
      cancelled = true;
    },
  });

  // Zero disk persistence: images live only in request scope and are GC'd after response closes.
  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
