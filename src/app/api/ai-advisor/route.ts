import { NextRequest, NextResponse } from "next/server";
import { runPowerAuditWithAI } from "@/backend/audit-service";
import type { EphemeralImageInput } from "@/backend/gemini-advisor";
import type { BudgetTier, ClassBranchSlug, PowerAuditInput } from "@/database/types";

const VALID_CLASSES = new Set<ClassBranchSlug>(["sorcerer", "sage", "duelist", "knight"]);
const VALID_BUDGETS = new Set<BudgetTier>(["f2p", "light", "mid"]);
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_TOTAL_IMAGE_BASE64_LEN = 3_500_000; // Stay safely under 4.5MB serverless payload limit
const BASE64_REGEX = /^[A-Za-z0-9+/=]+$/;

function finiteNum(val: unknown, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val) ? Math.max(0, val) : fallback;
}

function safeStr(val: unknown, maxLen = 400): string {
  return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
}

function parseAuditPayload(body: unknown): { input: PowerAuditInput; images: EphemeralImageInput[] } | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;

  if (
    typeof b.level !== "number" ||
    !Number.isFinite(b.level) ||
    typeof b.combatPower !== "number" ||
    !Number.isFinite(b.combatPower) ||
    typeof b.classBranch !== "string" ||
    !VALID_CLASSES.has(b.classBranch as ClassBranchSlug) ||
    typeof b.budget !== "string" ||
    !VALID_BUDGETS.has(b.budget as BudgetTier)
  ) {
    return null;
  }

  const input: PowerAuditInput = {
    level: finiteNum(b.level, 1),
    combatPower: finiteNum(b.combatPower, 0),
    serverDay: finiteNum(b.serverDay, 1),
    classBranch: b.classBranch as ClassBranchSlug,
    budget: b.budget as BudgetTier,
    currentMap: safeStr(b.currentMap, 120),
    totalClassLevel: finiteNum(b.totalClassLevel, 0),
    t2ClassLevel: finiteNum(b.t2ClassLevel, 0),
    atkFlat: finiteNum(b.atkFlat, 0),
    defFlat: finiteNum(b.defFlat, 0),
    hpFlat: finiteNum(b.hpFlat, 0),
    playerSpd: finiteNum(b.playerSpd, 0),
    bossSpd: finiteNum(b.bossSpd, 0),
    critRatePct: finiteNum(b.critRatePct, 0),
    critDmgPct: finiteNum(b.critDmgPct, 50),
    critResPct: finiteNum(b.critResPct, 0),
    blockRatePct: finiteNum(b.blockRatePct, 0),
    blockDmgResPct: finiteNum(b.blockDmgResPct, 100),
    accuracyPct: finiteNum(b.accuracyPct, 0),
    buffDmgPct: finiteNum(b.buffDmgPct, 0),
    dmgResPct: finiteNum(b.dmgResPct, 0),
    healBuffPct: finiteNum(b.healBuffPct, 0),
    monsterDmgPct: finiteNum(b.monsterDmgPct, 0),
    monsterDmgResPct: finiteNum(b.monsterDmgResPct, 0),
    effectHitFlat: finiteNum(b.effectHitFlat, 0),
    effectResFlat: finiteNum(b.effectResFlat, 0),
    elementalMasteryFlat: finiteNum(b.elementalMasteryFlat, 0),
    elementalMasteryPct: finiteNum(b.elementalMasteryPct, 0),
    elementalResFlat: finiteNum(b.elementalResFlat, 0),
    physicalMasteryFlat: finiteNum(b.physicalMasteryFlat, 0),
    physicalResFlat: finiteNum(b.physicalResFlat, 0),
    harmonyWind: finiteNum(b.harmonyWind, 0),
    harmonyWater: finiteNum(b.harmonyWater, 0),
    harmonyFire: finiteNum(b.harmonyFire, 0),
    harmonyLight: finiteNum(b.harmonyLight, 0),
    harmonyDark: finiteNum(b.harmonyDark, 0),
    equipmentNote: safeStr(b.equipmentNote, 300),
    relicNote: safeStr(b.relicNote, 300),
    equippedSkillsNote: safeStr(b.equippedSkillsNote, 300),
    fantomonTeamNote: safeStr(b.fantomonTeamNote, 300),
    stellatie: finiteNum(b.stellatie, 0),
    skillTickets: finiteNum(b.skillTickets, 0),
    dawnium: finiteNum(b.dawnium, 0),
    fateFruits: finiteNum(b.fateFruits, 0),
    petCrystals: finiteNum(b.petCrystals, 0),
    aurodrasilEnergy: finiteNum(b.aurodrasilEnergy, 0),
    spareGearShards: finiteNum(b.spareGearShards, 0),
    relicRollPct: Math.min(100, finiteNum(b.relicRollPct, 0)),
    userQuestion: safeStr(b.userQuestion, 500),
  };

  const images: EphemeralImageInput[] = [];
  let totalImageLen = 0;
  if (Array.isArray(b.ephemeralImages)) {
    for (const raw of b.ephemeralImages.slice(0, 3)) {
      if (!raw || typeof raw !== "object") continue;
      const img = raw as Record<string, unknown>;
      if (
        typeof img.base64 === "string" &&
        typeof img.mimeType === "string" &&
        ALLOWED_MIME.has(img.mimeType) &&
        img.base64.length > 0 &&
        totalImageLen + img.base64.length <= MAX_TOTAL_IMAGE_BASE64_LEN &&
        BASE64_REGEX.test(img.base64)
      ) {
        images.push({ base64: img.base64, mimeType: img.mimeType });
        totalImageLen += img.base64.length;
      }
    }
  }

  return { input, images };
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Không thể đọc JSON từ yêu cầu." },
      { status: 400 }
    );
  }

  const parsed = parseAuditPayload(rawBody);
  if (!parsed) {
    return NextResponse.json(
      { error: "Dữ liệu đầu vào không hợp lệ (thiếu hoặc sai kiểu level, combatPower, classBranch, budget)." },
      { status: 400 }
    );
  }

  const headerKey = req.headers.get("x-gemini-api-key")?.trim();
  const result = await runPowerAuditWithAI(parsed.input, {
    apiKey: headerKey || process.env.GEMINI_API_KEY,
    images: parsed.images,
  });

  // Zero disk persistence: images live only in this request scope and are GC'd immediately.
  return NextResponse.json(result, { status: 200 });
}
