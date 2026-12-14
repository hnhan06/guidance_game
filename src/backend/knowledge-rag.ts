import {
  CLASS_BRANCHES,
  DAMAGE_LAYERS,
  FANTOMONS,
  FAQ_ITEMS,
  GLOSSARY_TERMS,
  RELICS_AND_TREASURES,
  ROADMAP_PHASES,
  VERIFIED_KNOWLEDGE_CHUNKS,
} from "@/database/index";

export interface RetrievedKnowledge {
  id: string;
  title: string;
  source: string;
  content: string;
  score: number;
}

export interface DirectKnowledgeMatch {
  id: string;
  title: string;
  source: string;
  answer: string;
  score: number;
}

export interface CachedQaEntry {
  answer: string;
  createdAt: number;
}

type DocOrigin = "verified_chunk" | "faq" | "wiki";

interface IndexedKnowledgeDoc {
  id: string;
  origin: DocOrigin;
  title: string;
  source: string;
  content: string;
  directAnswer?: string;
  baseWeight: number;
  normTitle: string;
  normKeywords: string;
  normContent: string;
}

interface ScoredDoc {
  doc: IndexedKnowledgeDoc;
  score: number;
  coverage: number;
  effectiveHits: number;
}

const SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ["crit", "chi mang", "hoi tam", "bao kich"],
  ["accuracy", "chinh xac", "chuan xac"],
  ["block", "chan", "do don"],
  ["mastery", "tinh thong"],
  ["fantomon", "ao thu", "pet"],
  ["relic", "co vat"],
  ["cp", "lc", "luc chien"],
  ["spd", "toc do"],
  ["dawnium", "than tinh", "kim cuong"],
  ["micaela", "chuyen dong", "tho ren"],
];

const STOPWORDS = new Set([
  "la",
  "gi",
  "the",
  "nao",
  "co",
  "khong",
  "nen",
  "hay",
  "va",
  "cua",
  "cho",
  "voi",
  "khi",
  "de",
  "bi",
  "vs",
  "ma",
  "thi",
  "tu",
  "trong",
  "ra",
  "vao",
  "o",
  "can",
  "lam",
  "bao",
  "nhieu",
  "sao",
  "tai",
  "vi",
  "duoc",
  "se",
  "da",
  "dang",
  "moi",
  "nhat",
  "cac",
  "nhung",
  "mot",
  "nay",
  "kia",
  "do",
  "ve",
  "den",
  "bang",
  "nhu",
  "how",
  "what",
  "why",
  "when",
  "where",
  "who",
  "which",
  "is",
  "are",
  "to",
  "a",
  "an",
  "in",
  "for",
  "of",
  "on",
  "or",
  "and",
  "with",
  "should",
  "does",
]);

const PERSONAL_CUES: readonly string[] = [
  "acc cua toi",
  "acc minh",
  "cua minh",
  "cua toi",
  "minh dang",
  "toi dang",
  "so sanh 2 mon",
  "mon nay",
  "hinh nay",
  "anh nay",
  "bo do nay",
  "cap nay",
  "hien tai",
  "ho so",
];

const PERSONAL_STAT_PATTERNS: readonly RegExp[] = [
  /\bcap\s*\d+\b/,
  /\blv\s*\d+\b/,
  /\b\d+(?:[.,]\d+)?\s*[km]\b/,
  /\b\d+(?:[.,]\d+)?\s*(?:lc|luc chien|cong|thu|hp|spd)\b/,
];

const DIRECT_MATCH_MIN_SCORE = 160;
const DIRECT_MATCH_MIN_COVERAGE = 0.6;
const DIRECT_MATCH_MIN_HITS = 2;
const SERVER_CACHE_MAX_ENTRIES = 100;

let cachedDocs: IndexedKnowledgeDoc[] | null = null;
const serverQaCache = new Map<string, CachedQaEntry>();

export function normalizeQuestionKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripDiacriticsKeepDots(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function hasTerm(paddedHaystack: string, term: string): boolean {
  if (!term) return false;
  return paddedHaystack.includes(` ${term} `);
}

function buildKnowledgeIndex(): IndexedKnowledgeDoc[] {
  if (cachedDocs) return cachedDocs;

  const docs: IndexedKnowledgeDoc[] = [];

  for (const chunk of VERIFIED_KNOWLEDGE_CHUNKS) {
    const content = `${chunk.directAnswer}\n\n${chunk.details}`;
    docs.push({
      id: chunk.id,
      origin: "verified_chunk",
      title: chunk.title,
      source: chunk.source,
      content,
      directAnswer: content,
      baseWeight: 1.55,
      normTitle: normalizeQuestionKey(chunk.title),
      normKeywords: chunk.keywords.map(normalizeQuestionKey).join(" | "),
      normContent: normalizeQuestionKey(content),
    });
  }

  for (const faq of FAQ_ITEMS) {
    docs.push({
      id: faq.id,
      origin: "faq",
      title: faq.question,
      source: `Wiki FAQ (${faq.categoryLabel})`,
      content: faq.answer,
      directAnswer: faq.answer,
      baseWeight: 1.05,
      normTitle: normalizeQuestionKey(faq.question),
      normKeywords: [...faq.aliases, faq.categoryLabel]
        .map(normalizeQuestionKey)
        .join(" | "),
      normContent: normalizeQuestionKey(faq.answer),
    });
  }

  for (const c of CLASS_BRANCHES) {
    const content = `${c.summary} Chỉ số chính: ${c.primarySubstat}. Ưu tiên dòng phụ: ${c.substatPriority.join(" > ")}. Cổ vật: ${c.relicFocus}. Ảo thú endgame: ${c.fantomonEndgame}.`;
    docs.push({
      id: `class-${c.slug}`,
      origin: "wiki",
      title: `${c.nameVi} (${c.nameEn})`,
      source: "Wiki Nghề & Build",
      content,
      baseWeight: 1.0,
      normTitle: normalizeQuestionKey(`${c.nameVi} ${c.nameEn}`),
      normKeywords: [
        ...c.aliases,
        c.elementVi,
        c.primarySubstat,
        c.relicFocus,
        c.rootNameVi,
      ]
        .map(normalizeQuestionKey)
        .join(" | "),
      normContent: normalizeQuestionKey(content),
    });
  }

  for (const f of FANTOMONS) {
    const content = `${f.nameVi} (Tier ${f.tier}, ${f.rarity}): ${f.roleVi}. ${f.summary} ${f.skills.join(" ")} (${f.costNote})`;
    docs.push({
      id: `fantomon-${f.id}`,
      origin: "wiki",
      title: `${f.nameVi} (Ảo Thú Tier ${f.tier})`,
      source: "Wiki Ảo Thú",
      content,
      baseWeight: 1.0,
      normTitle: normalizeQuestionKey(`${f.nameVi} ${f.nameEn} ao thu fantomon`),
      normKeywords: [...f.aliases, f.roleVi, "ao thu", "fantomon", "pet"]
        .map(normalizeQuestionKey)
        .join(" | "),
      normContent: normalizeQuestionKey(content),
    });
  }

  for (const r of RELICS_AND_TREASURES) {
    const content = `${r.nameVi} (${r.nameEn} — ${r.regionOrPhase}): ${r.effect} ${r.priorityNote}`;
    docs.push({
      id: `relic-${r.id}`,
      origin: "wiki",
      title: `${r.nameVi} (${r.nameEn})`,
      source: "Wiki Cổ Vật & Bảo Vật",
      content,
      baseWeight: 1.0,
      normTitle: normalizeQuestionKey(`${r.nameVi} ${r.nameEn}`),
      normKeywords: [...r.aliases, r.regionOrPhase, "co vat", "bao vat", "relic"]
        .map(normalizeQuestionKey)
        .join(" | "),
      normContent: normalizeQuestionKey(content),
    });
  }

  for (const p of ROADMAP_PHASES) {
    const content = `${p.titleVi} (${p.levelRange}, ${p.dayRange}, ${p.regionVi}): ${p.summary} Ưu tiên: ${p.topPriorities.join("; ")}.`;
    docs.push({
      id: `roadmap-${p.tier.toLowerCase()}`,
      origin: "wiki",
      title: `${p.tier} — ${p.titleVi}`,
      source: "Wiki Lộ trình",
      content,
      baseWeight: 1.0,
      normTitle: normalizeQuestionKey(`${p.tier} ${p.titleVi} ${p.regionVi}`),
      normKeywords: [p.tier, p.titleEn, p.regionEn, p.levelRange, p.dayRange]
        .map(normalizeQuestionKey)
        .join(" | "),
      normContent: normalizeQuestionKey(content),
    });
  }

  for (const layer of DAMAGE_LAYERS) {
    const content = `${layer.title} (${layer.subtitle}): ${layer.mechanism} Quy tắc: ${layer.rule}`;
    docs.push({
      id: `mech-layer-${layer.layer}`,
      origin: "wiki",
      title: layer.title,
      source: "Wiki Cơ chế",
      content,
      baseWeight: 1.0,
      normTitle: normalizeQuestionKey(`${layer.title} ${layer.subtitle}`),
      normKeywords: [layer.subtitle, "sat thuong", "co che"]
        .map(normalizeQuestionKey)
        .join(" | "),
      normContent: normalizeQuestionKey(content),
    });
  }

  for (const term of GLOSSARY_TERMS) {
    const content = `${term.vi} (${term.en}): ${term.meaning}`;
    docs.push({
      id: `glossary-${term.id}`,
      origin: "wiki",
      title: `${term.vi} (${term.en})`,
      source: "Wiki Thuật ngữ",
      content,
      baseWeight: 0.95,
      normTitle: normalizeQuestionKey(`${term.vi} ${term.en}`),
      normKeywords: [...term.aliases, term.vi, term.en]
        .map(normalizeQuestionKey)
        .join(" | "),
      normContent: normalizeQuestionKey(term.meaning),
    });
  }

  cachedDocs = docs;
  return docs;
}

function scoreAllDocs(query: string): ScoredDoc[] {
  const normQuery = normalizeQuestionKey(query);
  if (!normQuery) return [];

  const paddedQuery = ` ${normQuery} `;
  const rawTokens = normQuery.split(" ").filter(Boolean);
  const meaningfulTokens = Array.from(
    new Set(rawTokens.filter((t) => !STOPWORDS.has(t) && t.length >= 2))
  );

  // Build bigrams from the original normalized query
  const bigrams: string[] = [];
  for (let i = 0; i < rawTokens.length - 1; i++) {
    const a = rawTokens[i];
    const b = rawTokens[i + 1];
    if (STOPWORDS.has(a) && STOPWORDS.has(b)) continue;
    bigrams.push(`${a} ${b}`);
  }

  // Bilingual synonym expansion
  const expandedSynonyms = new Set<string>();
  const tokenToSynonyms = new Map<string, string[]>();

  for (const group of SYNONYM_GROUPS) {
    const matchedTerms = group.filter((term) => hasTerm(paddedQuery, term));
    if (matchedTerms.length === 0) continue;

    for (const term of group) {
      if (!hasTerm(paddedQuery, term)) {
        expandedSynonyms.add(term);
      }
    }

    for (const matched of matchedTerms) {
      const parts = matched.split(" ");
      for (const part of parts) {
        if (!tokenToSynonyms.has(part)) tokenToSynonyms.set(part, []);
        tokenToSynonyms.get(part)!.push(...group);
      }
    }
  }

  const docs = buildKnowledgeIndex();
  const scored: ScoredDoc[] = [];

  for (const doc of docs) {
    const pTitle = ` ${doc.normTitle} `;
    const pKeywords = ` ${doc.normKeywords} `;
    const pContent = ` ${doc.normContent} `;

    let rawScore = 0;

    if (normQuery.length >= 4) {
      if (doc.normTitle.includes(normQuery)) rawScore += 120;
      else if (doc.normKeywords.includes(normQuery)) rawScore += 90;
      else if (doc.normContent.includes(normQuery)) rawScore += 45;
    }

    let effectiveHits = 0;

    for (const token of meaningfulTokens) {
      let matched = false;
      if (hasTerm(pTitle, token)) {
        rawScore += 30;
        matched = true;
      } else if (hasTerm(pKeywords, token)) {
        rawScore += 24;
        matched = true;
      } else if (hasTerm(pContent, token)) {
        rawScore += 12;
        matched = true;
      }

      if (!matched) {
        const synGroup = tokenToSynonyms.get(token);
        if (
          synGroup &&
          synGroup.some(
            (syn) =>
              hasTerm(pTitle, syn) ||
              hasTerm(pKeywords, syn) ||
              hasTerm(pContent, syn)
          )
        ) {
          matched = true;
        }
      }

      if (matched) effectiveHits++;
    }

    for (const bigram of bigrams) {
      if (hasTerm(pTitle, bigram)) rawScore += 35;
      else if (hasTerm(pKeywords, bigram)) rawScore += 28;
      else if (hasTerm(pContent, bigram)) rawScore += 14;
    }

    for (const syn of expandedSynonyms) {
      if (hasTerm(pTitle, syn)) rawScore += 26;
      else if (hasTerm(pKeywords, syn)) rawScore += 22;
      else if (hasTerm(pContent, syn)) rawScore += 10;
    }

    const coverage =
      meaningfulTokens.length > 0 ? effectiveHits / meaningfulTokens.length : 0;

    if (effectiveHits >= 2) {
      rawScore += Math.round(coverage * 45);
    }

    const finalScore = Math.round(rawScore * doc.baseWeight);
    if (finalScore > 0) {
      scored.push({
        doc,
        score: finalScore,
        coverage,
        effectiveHits,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function retrieveKnowledge(
  query: string,
  topK: number = 6
): RetrievedKnowledge[] {
  if (topK <= 0) return [];
  return scoreAllDocs(query)
    .slice(0, topK)
    .map(({ doc, score }) => ({
      id: doc.id,
      title: doc.title,
      source: doc.source,
      content: doc.content,
      score,
    }));
}

export function isCacheableGeneralQuestion(
  question: string,
  hasImages: boolean
): boolean {
  if (hasImages) return false;

  const trimmed = question.trim();
  if (trimmed.length < 8 || trimmed.length > 260) return false;

  const norm = normalizeQuestionKey(trimmed);
  if (!norm) return false;

  const paddedNorm = ` ${norm} `;
  for (const cue of PERSONAL_CUES) {
    if (hasTerm(paddedNorm, cue)) return false;
  }

  const dotPreserved = stripDiacriticsKeepDots(trimmed);
  for (const pattern of PERSONAL_STAT_PATTERNS) {
    if (pattern.test(norm) || pattern.test(dotPreserved)) {
      return false;
    }
  }

  return true;
}

export function findDirectKnowledgeMatch(
  query: string
): DirectKnowledgeMatch | null {
  if (!isCacheableGeneralQuestion(query, false)) return null;

  const qualifying = scoreAllDocs(query).filter(
    (entry) =>
      (entry.doc.origin === "verified_chunk" || entry.doc.origin === "faq") &&
      entry.score >= DIRECT_MATCH_MIN_SCORE &&
      entry.coverage >= DIRECT_MATCH_MIN_COVERAGE &&
      entry.effectiveHits >= DIRECT_MATCH_MIN_HITS
  );

  if (qualifying.length === 0) return null;

  // Prefer curated verified knowledge chunks (with explicit citations) over generic FAQ entries
  const best =
    qualifying.find((entry) => entry.doc.origin === "verified_chunk") ??
    qualifying[0];

  return {
    id: best.doc.id,
    title: best.doc.title,
    source: best.doc.source,
    answer: best.doc.directAnswer ?? best.doc.content,
    score: best.score,
  };
}

export function getServerCachedAnswer(question: string): CachedQaEntry | null {
  const key = normalizeQuestionKey(question);
  if (!key) return null;

  const existing = serverQaCache.get(key);
  if (!existing) return null;

  // Refresh recency (LRU)
  serverQaCache.delete(key);
  serverQaCache.set(key, existing);
  return existing;
}

export function setServerCachedAnswer(question: string, answer: string): void {
  const key = normalizeQuestionKey(question);
  const trimmedAnswer = answer.trim();
  if (!key || !trimmedAnswer) return;

  if (serverQaCache.has(key)) {
    serverQaCache.delete(key);
  }

  serverQaCache.set(key, {
    answer: trimmedAnswer,
    createdAt: Date.now(),
  });

  while (serverQaCache.size > SERVER_CACHE_MAX_ENTRIES) {
    const oldestKey = serverQaCache.keys().next().value;
    if (oldestKey === undefined) break;
    serverQaCache.delete(oldestKey);
  }
}

export function clearServerCache(): void {
  serverQaCache.clear();
}
