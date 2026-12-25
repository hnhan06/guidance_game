import {
  composeMlAnswer,
  type SemanticScoreItem,
} from "@/backend/ml-qa-engine";
import type {
  BudgetTier,
  ClassBranchSlug,
  PowerAuditInput,
} from "@/database/types";

const VALID_CLASSES = new Set<ClassBranchSlug>([
  "sorcerer",
  "sage",
  "duelist",
  "knight",
]);
const VALID_BUDGETS = new Set<BudgetTier>(["f2p", "light", "mid", "whale"]);
const MAX_QUESTION_LEN = 1500;
const MAX_PROFILE_NOTE_LEN = 300;
const MAX_SEMANTIC_ITEMS = 50;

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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

interface ValidatedLocalChatPayload {
  question: string;
  profile?: Partial<PowerAuditInput>;
  semanticScores?: SemanticScoreItem[];
}

function validateLocalChatPayload(
  body: unknown
): { ok: true; data: ValidatedLocalChatPayload } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Payload phải là một JSON object hợp lệ." };
  }

  const b = body as Record<string, unknown>;

  if (typeof b.question !== "string") {
    return { ok: false, error: "Trường question phải là chuỗi ký tự." };
  }
  const question = b.question.trim();
  if (question.length === 0) {
    return { ok: false, error: "Vui lòng nhập câu hỏi cụ thể về Sword x Staff." };
  }
  if (question.length > MAX_QUESTION_LEN) {
    return {
      ok: false,
      error: `Câu hỏi vượt quá giới hạn ${MAX_QUESTION_LEN} ký tự.`,
    };
  }

  let profile: Partial<PowerAuditInput> | undefined;
  if (b.profile !== undefined) {
    if (!b.profile || typeof b.profile !== "object" || Array.isArray(b.profile)) {
      return { ok: false, error: "Trường profile phải là một object." };
    }
    profile = sanitizeProfile(b.profile as Record<string, unknown>);
  }

  let semanticScores: SemanticScoreItem[] | undefined;
  if (b.semanticScores !== undefined) {
    if (!Array.isArray(b.semanticScores)) {
      return { ok: false, error: "Trường semanticScores phải là một mảng." };
    }
    semanticScores = [];
    for (const item of b.semanticScores.slice(0, MAX_SEMANTIC_ITEMS)) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const rec = item as Record<string, unknown>;
      if (
        typeof rec.id === "string" &&
        rec.id.trim().length > 0 &&
        typeof rec.score === "number" &&
        Number.isFinite(rec.score)
      ) {
        semanticScores.push({ id: rec.id.trim(), score: rec.score });
      }
    }
  }

  return {
    ok: true,
    data: {
      question,
      ...(profile ? { profile } : {}),
      ...(semanticScores && semanticScores.length > 0 ? { semanticScores } : {}),
    },
  };
}

export async function POST(req: Request): Promise<Response> {
  const startedAt = Date.now();

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonResponse({ error: "Không thể đọc JSON từ yêu cầu." }, 400);
  }

  const validated = validateLocalChatPayload(rawBody);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const mlResponse = composeMlAnswer({
    question: validated.data.question,
    profile: validated.data.profile,
    semanticScores: validated.data.semanticScores,
    latencyMs: Date.now() - startedAt,
  });

  return jsonResponse({ ...mlResponse }, 200);
}
