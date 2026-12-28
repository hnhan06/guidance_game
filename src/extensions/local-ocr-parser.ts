import { CATALOG_SKILLS } from "@/database/catalog/index";
import { FANTOMONS } from "@/database/fantomons";
import type { ClassBranchSlug, PowerAuditInput } from "@/database/types";

export const OCR_SLOTS = [
  "stats_top",
  "stats_bottom",
  "tech_1",
  "tech_2",
  "arcana_1",
  "arcana_2",
  "fantomon",
] as const;

export type OcrSlotId = (typeof OCR_SLOTS)[number];

export interface SevenSlotOcrResult {
  stats: Partial<PowerAuditInput>;
  detectedFieldsCount: number;
  missingSlots: OcrSlotId[];
  rawTextBySlot?: Partial<Record<OcrSlotId, string>>;
}

type NumericStatKey = Exclude<
  keyof PowerAuditInput,
  | "classBranch"
  | "budget"
  | "currentMap"
  | "equipmentNote"
  | "relicNote"
  | "equippedSkillsNote"
  | "fantomonTeamNote"
  | "userQuestion"
  | "equippedLoadout"
  | "targetBossId"
  | "characterName"
  | "serverTag"
>;

interface StatPattern {
  key: NumericStatKey;
  labels: string[];
  isPercent?: boolean;
}

/**
 * Ordered longest/most-specific labels first so shorter labels never steal matches.
 */
const STAT_PATTERNS: StatPattern[] = [
  { key: "elementalMasteryFlat", labels: ["tinh thong nguyen to", "elemental mastery", "tt nguyen to"] },
  { key: "physicalMasteryFlat", labels: ["tinh thong vat ly", "physical mastery", "tt vat ly"] },
  { key: "elementalResFlat", labels: ["khang nguyen to", "elemental resistance", "elemental res"] },
  { key: "physicalResFlat", labels: ["khang vat ly", "physical resistance", "physical res"] },
  { key: "harmonyLight", labels: ["hoa hop anh sang", "hoa hop quang", "light harmony"] },
  { key: "harmonyDark", labels: ["hoa hop bong toi", "hoa hop am", "dark harmony"] },
  { key: "harmonyFire", labels: ["hoa hop lua", "hoa hop hoa", "fire harmony"] },
  { key: "harmonyWater", labels: ["hoa hop nuoc", "hoa hop thuy", "water harmony"] },
  { key: "harmonyWind", labels: ["hoa hop gio", "hoa hop phong", "wind harmony"] },
  { key: "monsterDmgResPct", labels: ["khang st tu quai", "khang st quai", "monster dmg res"], isPercent: true },
  { key: "monsterDmgPct", labels: ["tang st voi quai vat", "st quai vat", "monster dmg"], isPercent: true },
  { key: "critRatePct", labels: ["ty le chi mang", "ti le chi mang", "crit rate"], isPercent: true },
  { key: "critDmgPct", labels: ["st chi mang", "sat thuong chi mang", "crit dmg", "crit damage"], isPercent: true },
  { key: "critResPct", labels: ["khang chi mang", "crit resistance", "crit res"], isPercent: true },
  { key: "blockDmgResPct", labels: ["khang chan st", "khang chan", "block dmg res", "block res"], isPercent: true },
  { key: "blockRatePct", labels: ["ty le chan", "ti le chan", "block rate"], isPercent: true },
  { key: "healBuffPct", labels: ["buff tri lieu", "heal buff"], isPercent: true },
  { key: "buffDmgPct", labels: ["buff st", "buff dmg", "dmg buff"], isPercent: true },
  { key: "dmgResPct", labels: ["khang st", "damage res", "dmg res"], isPercent: true },
  { key: "effectHitFlat", labels: ["trung hieu qua", "effect hit"] },
  { key: "effectResFlat", labels: ["khang hieu qua", "effect res"] },
  { key: "accuracyPct", labels: ["chinh xac", "accuracy"], isPercent: true },
  { key: "combatPower", labels: ["luc chien", "combat power"] },
  { key: "atkFlat", labels: ["tan cong", "attack", "atk"] },
  { key: "defFlat", labels: ["phong thu", "defense", "def"] },
  { key: "hpFlat", labels: ["sinh luc", "health", "hp"] },
  { key: "playerSpd", labels: ["toc do", "speed", "spd"] },
  { key: "level", labels: ["cap do", "cap", "level", "lv"] },
];

export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeLineKeepNumbers(line: string): string {
  return line
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.,%\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseCompactNumber(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/%$/, "").replace(/\s+/g, "");
  if (!cleaned) return undefined;

  const suffixMatch = cleaned.match(/^([\d.,]+)([kmb])$/i);
  let numStr = suffixMatch ? suffixMatch[1] : cleaned;
  const suffix = suffixMatch ? suffixMatch[2].toLowerCase() : "";

  // Handle thousand separators vs decimals:
  // - If comma + 3 digits repeated (e.g. 62,500 or 1,200,000), strip commas.
  // - If dot + 3 digits repeated without suffix (e.g. 640.000), strip dots.
  // - Otherwise replace comma with dot for decimal parsing (e.g. 48,5 -> 48.5).
  if (/^\d{1,3}(,\d{3})+$/.test(numStr)) {
    numStr = numStr.replace(/,/g, "");
  } else if (!suffix && /^\d{1,3}(\.\d{3})+$/.test(numStr)) {
    numStr = numStr.replace(/\./g, "");
  } else {
    numStr = numStr.replace(/,/g, ".");
  }

  const base = Number.parseFloat(numStr);
  if (!Number.isFinite(base)) return undefined;

  const multiplier =
    suffix === "b" ? 1_000_000_000 : suffix === "m" ? 1_000_000 : suffix === "k" ? 1_000 : 1;

  return Math.round(base * multiplier * 100) / 100;
}

export function parseStatsFromOcrText(text: string): Partial<PowerAuditInput> {
  const result: Partial<PowerAuditInput> = {};
  if (!text || !text.trim()) return result;

  const lines = text.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = normalizeLineKeepNumbers(rawLine);
    if (!line) continue;

    // Mask matched spans so shorter labels don't re-match the same substring
    let working = line;
    for (const pattern of STAT_PATTERNS) {
      for (const label of pattern.labels) {
        const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s*[:.\\-]?\\s*)([\\d.,]+\\s*[kmbKMB]?%?)`);
        const match = working.match(regex);
        if (match && match[1]) {
          const parsed = parseCompactNumber(match[1]);
          if (parsed !== undefined && result[pattern.key] === undefined) {
            result[pattern.key] = parsed;
          }
          working = working.replace(match[0], " ");
          break;
        }
      }
    }
  }

  return result;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function scoreNameAgainstLines(targetNorm: string, linesNorm: string[]): number {
  if (!targetNorm || targetNorm.length < 3) return 0;
  const targetWords = targetNorm.split(" ");
  let best = 0;

  for (const line of linesNorm) {
    if (!line) continue;
    if (line.includes(targetNorm)) {
      return 1;
    }

    const lineWords = line.split(" ");
    const minWin = Math.max(1, targetWords.length - 1);
    const maxWin = Math.min(lineWords.length, targetWords.length + 1);

    for (let win = minWin; win <= maxWin; win++) {
      for (let i = 0; i <= lineWords.length - win; i++) {
        const candidate = lineWords.slice(i, i + win).join(" ");
        const maxLen = Math.max(candidate.length, targetNorm.length);
        const dist = levenshtein(candidate, targetNorm);
        const sim = 1 - dist / maxLen;
        if (sim > best) best = sim;
      }
    }
  }

  return best;
}

export function matchSkillsFromOcrText(
  text: string,
  slotType: "technique" | "arcana",
  classBranch?: ClassBranchSlug,
  maxResults = 4
): string[] {
  if (!text || !text.trim()) return [];
  const linesNorm = text
    .split(/\r?\n/)
    .map(normalizeForMatch)
    .filter(Boolean);

  if (linesNorm.length === 0) return [];

  const candidates = CATALOG_SKILLS.filter(
    (s) => s.slotType === slotType && (!classBranch || s.classBranch === classBranch)
  );

  const scored: Array<{ slug: string; score: number }> = [];
  for (const skill of candidates) {
    const viScore = scoreNameAgainstLines(normalizeForMatch(skill.nameVi), linesNorm);
    const enScore = scoreNameAgainstLines(normalizeForMatch(skill.nameEn), linesNorm);
    const best = Math.max(viScore, enScore);
    if (best >= 0.78) {
      scored.push({ slug: skill.slug, score: best });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of scored) {
    if (!seen.has(item.slug)) {
      seen.add(item.slug);
      out.push(item.slug);
      if (out.length >= maxResults) break;
    }
  }
  return out;
}

export function matchFantomonFromOcrText(text: string): string | undefined {
  if (!text || !text.trim()) return undefined;
  const linesNorm = text
    .split(/\r?\n/)
    .map(normalizeForMatch)
    .filter(Boolean);

  if (linesNorm.length === 0) return undefined;

  let bestId: string | undefined;
  let bestScore = 0;

  for (const f of FANTOMONS) {
    const names = [f.nameVi, f.nameEn, ...f.aliases.filter((a) => a.length >= 4)];
    for (const name of names) {
      const score = scoreNameAgainstLines(normalizeForMatch(name), linesNorm);
      if (score >= 0.78 && score > bestScore) {
        bestScore = score;
        bestId = f.id;
      }
    }
  }

  return bestId;
}

export function mergeSevenSlotOcrResults(
  slotTexts: Partial<Record<OcrSlotId, string>>,
  classBranch?: ClassBranchSlug
): SevenSlotOcrResult {
  const topStats = slotTexts.stats_top ? parseStatsFromOcrText(slotTexts.stats_top) : {};
  const bottomStats = slotTexts.stats_bottom ? parseStatsFromOcrText(slotTexts.stats_bottom) : {};

  const stats: Partial<PowerAuditInput> = {
    ...topStats,
    ...bottomStats,
  };

  const tech1 = slotTexts.tech_1
    ? matchSkillsFromOcrText(slotTexts.tech_1, "technique", classBranch, 4)
    : [];
  const tech2 = slotTexts.tech_2
    ? matchSkillsFromOcrText(slotTexts.tech_2, "technique", classBranch, 4)
    : [];
  const techniques = Array.from(new Set([...tech1, ...tech2]));

  const arc1 = slotTexts.arcana_1
    ? matchSkillsFromOcrText(slotTexts.arcana_1, "arcana", classBranch, 4)
    : [];
  const arc2 = slotTexts.arcana_2
    ? matchSkillsFromOcrText(slotTexts.arcana_2, "arcana", classBranch, 4)
    : [];
  const arcana = Array.from(new Set([...arc1, ...arc2]));

  const mainFantomonId = slotTexts.fantomon
    ? matchFantomonFromOcrText(slotTexts.fantomon)
    : undefined;

  if (techniques.length > 0 || arcana.length > 0 || mainFantomonId) {
    stats.equippedLoadout = {
      techniques,
      arcana,
      ...(mainFantomonId ? { mainFantomonId } : {}),
    };
  }

  const missingSlots = OCR_SLOTS.filter(
    (slot) => !slotTexts[slot] || !slotTexts[slot]!.trim()
  );

  const scalarKeysCount = Object.keys(stats).filter(
    (k) => k !== "equippedLoadout" && stats[k as keyof PowerAuditInput] !== undefined
  ).length;
  const loadoutCount =
    techniques.length + arcana.length + (mainFantomonId ? 1 : 0);

  return {
    stats,
    detectedFieldsCount: scalarKeysCount + loadoutCount,
    missingSlots,
    rawTextBySlot: slotTexts,
  };
}
