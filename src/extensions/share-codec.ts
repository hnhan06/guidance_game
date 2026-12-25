import type {
  ClassBranchSlug,
  PlayerLoadout,
  PowerAuditInput,
  SpendTier,
} from "@/database/types";

const VALID_CLASSES = new Set<ClassBranchSlug>(["sorcerer", "sage", "duelist", "knight"]);
const VALID_BUDGETS = new Set<SpendTier>(["f2p", "light", "mid", "whale"]);
const MAX_SHARE_PARAM_LENGTH = 8000;

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const pad = base64.length % 4 === 0 ? "" : "=".repeat(4 - (base64.length % 4));
  const binary = atob(base64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function cleanNonNegNumber(
  raw: unknown,
  fallback: number | undefined,
  min = 0
): number | undefined {
  if (raw === undefined) return fallback;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < min) {
    return fallback;
  }
  return raw;
}

function cleanSlugArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim().slice(0, 80))
    .filter((v) => v.length > 0)
    .slice(0, 4);
}

function cleanLoadout(raw: unknown, fallback?: PlayerLoadout): PlayerLoadout | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fallback;
  const obj = raw as Record<string, unknown>;
  const main =
    typeof obj.mainFantomonId === "string" ? obj.mainFantomonId.trim().slice(0, 60) : "";
  return {
    techniques: cleanSlugArray(obj.techniques),
    arcana: cleanSlugArray(obj.arcana),
    ...(main ? { mainFantomonId: main } : {}),
  };
}

export function encodeProfileShareParam(input: PowerAuditInput): string {
  return toBase64Url(JSON.stringify(input));
}

export function decodeProfileShareParam(
  encoded: string | null | undefined,
  fallback: PowerAuditInput
): PowerAuditInput {
  if (!encoded || typeof encoded !== "string") return fallback;
  const trimmed = encoded.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_SHARE_PARAM_LENGTH) return fallback;
  if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) return fallback;

  let parsed: unknown;
  try {
    parsed = JSON.parse(fromBase64Url(trimmed));
  } catch {
    return fallback;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return fallback;
  }

  const b = parsed as Record<string, unknown>;

  return {
    ...fallback,
    level: cleanNonNegNumber(b.level, fallback.level, 1) ?? fallback.level,
    combatPower:
      cleanNonNegNumber(b.combatPower, fallback.combatPower, 0) ?? fallback.combatPower,
    serverDay: cleanNonNegNumber(b.serverDay, fallback.serverDay, 1) ?? fallback.serverDay,
    classBranch:
      typeof b.classBranch === "string" && VALID_CLASSES.has(b.classBranch as ClassBranchSlug)
        ? (b.classBranch as ClassBranchSlug)
        : fallback.classBranch,
    budget:
      typeof b.budget === "string" && VALID_BUDGETS.has(b.budget as SpendTier)
        ? (b.budget as SpendTier)
        : fallback.budget,
    currentMap:
      typeof b.currentMap === "string" ? b.currentMap.trim().slice(0, 120) : fallback.currentMap,
    totalClassLevel:
      cleanNonNegNumber(b.totalClassLevel, fallback.totalClassLevel, 0) ??
      fallback.totalClassLevel,
    t2ClassLevel:
      cleanNonNegNumber(b.t2ClassLevel, fallback.t2ClassLevel, 0) ?? fallback.t2ClassLevel,
    atkFlat: cleanNonNegNumber(b.atkFlat, fallback.atkFlat, 0),
    defFlat: cleanNonNegNumber(b.defFlat, fallback.defFlat, 0),
    hpFlat: cleanNonNegNumber(b.hpFlat, fallback.hpFlat, 0),
    playerSpd: cleanNonNegNumber(b.playerSpd, fallback.playerSpd, 0) ?? fallback.playerSpd,
    bossSpd: cleanNonNegNumber(b.bossSpd, fallback.bossSpd, 0) ?? fallback.bossSpd,
    critRatePct:
      cleanNonNegNumber(b.critRatePct, fallback.critRatePct, 0) ?? fallback.critRatePct,
    critDmgPct: cleanNonNegNumber(b.critDmgPct, fallback.critDmgPct, 0),
    critResPct: cleanNonNegNumber(b.critResPct, fallback.critResPct, 0),
    blockRatePct:
      cleanNonNegNumber(b.blockRatePct, fallback.blockRatePct, 0) ?? fallback.blockRatePct,
    blockDmgResPct: cleanNonNegNumber(b.blockDmgResPct, fallback.blockDmgResPct, 0),
    accuracyPct:
      cleanNonNegNumber(b.accuracyPct, fallback.accuracyPct, 0) ?? fallback.accuracyPct,
    buffDmgPct: cleanNonNegNumber(b.buffDmgPct, fallback.buffDmgPct, 0),
    dmgResPct: cleanNonNegNumber(b.dmgResPct, fallback.dmgResPct, 0),
    healBuffPct: cleanNonNegNumber(b.healBuffPct, fallback.healBuffPct, 0),
    monsterDmgPct: cleanNonNegNumber(b.monsterDmgPct, fallback.monsterDmgPct, 0),
    monsterDmgResPct: cleanNonNegNumber(b.monsterDmgResPct, fallback.monsterDmgResPct, 0),
    effectHitFlat: cleanNonNegNumber(b.effectHitFlat, fallback.effectHitFlat, 0),
    effectResFlat: cleanNonNegNumber(b.effectResFlat, fallback.effectResFlat, 0),
    elementalMasteryFlat: cleanNonNegNumber(
      b.elementalMasteryFlat,
      fallback.elementalMasteryFlat,
      0
    ),
    elementalMasteryPct:
      cleanNonNegNumber(b.elementalMasteryPct, fallback.elementalMasteryPct, 0) ??
      fallback.elementalMasteryPct,
    elementalResFlat: cleanNonNegNumber(b.elementalResFlat, fallback.elementalResFlat, 0),
    physicalMasteryFlat: cleanNonNegNumber(
      b.physicalMasteryFlat,
      fallback.physicalMasteryFlat,
      0
    ),
    physicalResFlat: cleanNonNegNumber(b.physicalResFlat, fallback.physicalResFlat, 0),
    harmonyWind: cleanNonNegNumber(b.harmonyWind, fallback.harmonyWind, 0),
    harmonyWater: cleanNonNegNumber(b.harmonyWater, fallback.harmonyWater, 0),
    harmonyFire: cleanNonNegNumber(b.harmonyFire, fallback.harmonyFire, 0),
    harmonyLight: cleanNonNegNumber(b.harmonyLight, fallback.harmonyLight, 0),
    harmonyDark: cleanNonNegNumber(b.harmonyDark, fallback.harmonyDark, 0),
    equippedLoadout: cleanLoadout(b.equippedLoadout, fallback.equippedLoadout),
    targetBossId:
      typeof b.targetBossId === "string" && b.targetBossId.trim()
        ? b.targetBossId.trim().slice(0, 60)
        : fallback.targetBossId,
    characterName:
      typeof b.characterName === "string"
        ? b.characterName.trim().slice(0, 32)
        : fallback.characterName,
    serverTag:
      typeof b.serverTag === "string" ? b.serverTag.trim().slice(0, 10) : fallback.serverTag,
  };
}
