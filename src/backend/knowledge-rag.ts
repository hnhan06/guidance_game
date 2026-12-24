import {
  CLASS_BRANCHES,
  CODE_REDEEM_STEPS,
  DAMAGE_LAYERS,
  EQUIPMENT_SLOTS,
  FANTOMONS,
  FAQ_ITEMS,
  GIFT_CODES,
  GLOSSARY_TERMS,
  RELICS_AND_TREASURES,
  ROADMAP_PHASES,
  VERIFIED_KNOWLEDGE_CHUNKS,
  getAllEncyclopediaEntries,
  type CatalogCompanionItem,
  type CatalogFoodItem,
  type CatalogMonsterItem,
  type CatalogRelicItem,
  type CatalogSkillItem,
  type GemGuideItem,
  type UnifiedEncyclopediaEntry,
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

export type DocOrigin = "verified_chunk" | "faq" | "wiki" | "catalog";

export interface KnowledgeCorpusDoc {
  id: string;
  origin: DocOrigin;
  title: string;
  source: string;
  content: string;
  passageText: string;
  href: string;
}

interface IndexedKnowledgeDoc extends KnowledgeCorpusDoc {
  directAnswer?: string;
  baseWeight: number;
  normTitle: string;
  normKeywords: string;
  normContent: string;
  weightedTf: Map<string, number>;
  docLen: number;
}

interface KnowledgeIndex {
  docs: IndexedKnowledgeDoc[];
  idfMap: Map<string, number>;
  avgDocLen: number;
}

interface ScoredDoc {
  doc: IndexedKnowledgeDoc;
  score: number;
  coverage: number;
  effectiveHits: number;
}

const BM25_K1 = 1.5;
const BM25_B = 0.75;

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
  ["giftcode", "gift code", "code", "ma qua tang"],
  ["helmet", "mu"],
  ["armor", "ao giap"],
  ["weapon", "vu khi"],
  ["boots", "giay"],
  ["offhand", "off hand", "vu khi phu"],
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

let cachedIndex: KnowledgeIndex | null = null;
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

function topicToHref(topic: string): string {
  switch (topic) {
    case "fantomons":
    case "relics":
      return "/database?tab=items";
    case "gear":
      return "/database?tab=equipment";
    case "classes":
      return "/database?tab=combos";
    case "gacha_discipline":
    case "economy":
      return "/agent";
    default:
      return "/database?tab=guides";
  }
}

function makeIndexedDoc(input: {
  id: string;
  origin: DocOrigin;
  title: string;
  source: string;
  content: string;
  href: string;
  directAnswer?: string;
  baseWeight: number;
  keywords: string[];
}): IndexedKnowledgeDoc {
  const normTitle = normalizeQuestionKey(input.title);
  const normalizedKeywordList = input.keywords
    .map(normalizeQuestionKey)
    .filter(Boolean);
  const normKeywords = normalizedKeywordList.join(" | ");
  const normContent = normalizeQuestionKey(input.content);

  const titleTokens = normTitle ? normTitle.split(" ") : [];
  const keywordTokens = normalizedKeywordList.flatMap((kw) => kw.split(" "));
  const contentTokens = normContent ? normContent.split(" ") : [];

  const weightedTf = new Map<string, number>();
  for (const t of titleTokens) {
    weightedTf.set(t, (weightedTf.get(t) ?? 0) + 3.0);
  }
  for (const t of keywordTokens) {
    weightedTf.set(t, (weightedTf.get(t) ?? 0) + 2.2);
  }
  for (const t of contentTokens) {
    weightedTf.set(t, (weightedTf.get(t) ?? 0) + 1.0);
  }

  const docLen = Math.max(
    1,
    titleTokens.length + keywordTokens.length + contentTokens.length
  );

  return {
    id: input.id,
    origin: input.origin,
    title: input.title,
    source: input.source,
    content: input.content,
    passageText: `${input.title}. ${input.content}`.trim(),
    href: input.href,
    directAnswer: input.directAnswer,
    baseWeight: input.baseWeight,
    normTitle,
    normKeywords,
    normContent,
    weightedTf,
    docLen,
  };
}

const CATALOG_SOURCE_LABELS: Record<UnifiedEncyclopediaEntry["category"], string> = {
  skills: "Bách khoa Kỹ năng",
  relics: "Bách khoa Cổ vật",
  monsters: "Bách khoa Quái & Boss",
  equipment: "Bách khoa Trang bị",
  gems: "Bách khoa Đá quý",
  fantomons: "Bách khoa Ảo thú",
  companions: "Bách khoa Đồng hành",
  food: "Bách khoa Thức ăn",
  codes: "Bách khoa Giftcode",
};

function buildCatalogContent(entry: UnifiedEncyclopediaEntry): string {
  switch (entry.category) {
    case "skills": {
      const s = entry.data as CatalogSkillItem;
      return `${s.effectSummaryVi} ${s.metaUsageVi} Hệ: ${s.element}, Bậc: ${s.tier}, Phẩm: ${s.rarity}, Hồi chiêu: ${s.cooldownTurns} lượt, ${s.hitCountEst} hit, ${s.rangeLabelVi}.`;
    }
    case "monsters": {
      const m = entry.data as CatalogMonsterItem;
      return `${m.nameVi} (${m.kind}, ${m.regionVi}, Lv.${m.level}, LC ${m.combatPower.toLocaleString("en-US")}): HP ${m.stats.hp}, ATK ${m.stats.atk}, DEF ${m.stats.def}, SPD ${m.stats.spd}, Block ${m.stats.blockPct}%, BaseMastery ${m.stats.baseMastery}. ${m.counterGuideVi}`;
    }
    case "relics": {
      const r = entry.data as CatalogRelicItem;
      return `${r.nameVi} (${r.regionVi}, ${r.rarity}, hệ ${r.element}): ${r.mainStatLabel} ${r.baseMainStat} → ${r.maxMainStat6Star} (6 sao), Hòa hợp ${r.harmonyStat}. Nguồn: ${r.obtainSourceVi}. ${r.summaryVi}`;
    }
    case "food": {
      const f = entry.data as CatalogFoodItem;
      return `${f.nameVi} (${f.category}, ${f.rarity}, Tier ${f.priorityTier}): ${f.statType} ${f.basePctOrFlat}. Mốc 10 lần ăn: ${f.tenEatBonusVi}. ${f.summaryVi}`;
    }
    case "companions": {
      const c = entry.data as CatalogCompanionItem;
      return `${c.nameVi} (${c.groupVi}, Tier ${c.priorityTier}): ${c.statType} tối đa ${c.maxBonusPct}%. Quà thích: ${c.favoriteGiftVi}. ${c.summaryVi}`;
    }
    case "gems": {
      const g = entry.data as GemGuideItem;
      const dual = g.secondaryStatLabel ? ` + ${g.secondaryStatLabel}` : "";
      return `${g.nameVi} (${g.gameRarity}, tỷ lệ ${g.dropWeightPct}%): ${g.primaryStatLabel}${dual}. ${g.summaryVi} ${g.pityTipVi}`;
    }
    default:
      return entry.summaryVi;
  }
}

function buildCatalogRagDoc(entry: UnifiedEncyclopediaEntry): IndexedKnowledgeDoc {
  const title =
    entry.nameEn && entry.nameEn !== entry.nameVi
      ? `${entry.nameVi} (${entry.nameEn})`
      : entry.nameVi;

  return makeIndexedDoc({
    id: `catalog-${entry.category}-${entry.slug}`,
    origin: "catalog",
    title,
    source: CATALOG_SOURCE_LABELS[entry.category],
    content: buildCatalogContent(entry),
    href: entry.href,
    baseWeight: 0.92,
    keywords: [
      entry.slug,
      entry.nameVi,
      entry.nameEn,
      ...entry.tags,
      entry.element ?? "",
      entry.rarity ?? "",
    ].filter(Boolean),
  });
}

function buildKnowledgeIndex(): KnowledgeIndex {
  if (cachedIndex) return cachedIndex;

  const docs: IndexedKnowledgeDoc[] = [];

  for (const chunk of VERIFIED_KNOWLEDGE_CHUNKS) {
    const content = `${chunk.directAnswer}\n\n${chunk.details}`;
    docs.push(
      makeIndexedDoc({
        id: chunk.id,
        origin: "verified_chunk",
        title: chunk.title,
        source: chunk.source,
        content,
        href: topicToHref(chunk.topic),
        directAnswer: content,
        baseWeight: 1.65,
        keywords: chunk.keywords,
      })
    );
  }

  for (const faq of FAQ_ITEMS) {
    docs.push(
      makeIndexedDoc({
        id: faq.id,
        origin: "faq",
        title: faq.question,
        source: `Wiki FAQ (${faq.categoryLabel})`,
        content: faq.answer,
        href: `/qa?tab=faq#${faq.id}`,
        directAnswer: faq.answer,
        baseWeight: 1.05,
        keywords: [...faq.aliases, faq.categoryLabel],
      })
    );
  }

  for (const c of CLASS_BRANCHES) {
    const comboSummaries = c.skillCombos
      .map((sc) => `${sc.tier} (${sc.modeLabel}): ${sc.title}`)
      .join("; ");
    const content = `${c.summary} Chỉ số chính: ${c.primarySubstat}. Ưu tiên dòng phụ: ${c.substatPriority.join(" > ")}. Cổ vật: ${c.relicFocus}. Ảo thú endgame: ${c.fantomonEndgame}.${comboSummaries ? ` Bộ combo kỹ năng: ${comboSummaries}.` : ""}`;
    docs.push(
      makeIndexedDoc({
        id: `class-${c.slug}`,
        origin: "wiki",
        title: `${c.nameVi} (${c.nameEn})`,
        source: "Wiki Nghề & Build",
        content,
        href: `/database?tab=combos&class=${c.slug}`,
        baseWeight: 1.0,
        keywords: [
          ...c.aliases,
          c.elementVi,
          c.primarySubstat,
          c.relicFocus,
          c.rootNameVi,
          ...c.skillCombos.map((sc) => sc.title),
          ...c.skillCombos.map((sc) => sc.modeLabel),
        ],
      })
    );
  }

  for (const f of FANTOMONS) {
    const content = `${f.nameVi} (Tier ${f.tier}, ${f.rarity}): ${f.roleVi}. ${f.summary} ${f.skills.join(" ")} (${f.costNote})`;
    docs.push(
      makeIndexedDoc({
        id: `fantomon-${f.id}`,
        origin: "wiki",
        title: `${f.nameVi} (Ảo Thú Tier ${f.tier})`,
        source: "Wiki Ảo Thú",
        content,
        href: `/database?tab=items&item=${f.id}`,
        baseWeight: 1.0,
        keywords: [...f.aliases, f.nameEn, f.roleVi, "ao thu", "fantomon", "pet"],
      })
    );
  }

  for (const r of RELICS_AND_TREASURES) {
    const content = `${r.nameVi} (${r.nameEn} — ${r.regionOrPhase}): ${r.effect} ${r.priorityNote}`;
    docs.push(
      makeIndexedDoc({
        id: `relic-${r.id}`,
        origin: "wiki",
        title: `${r.nameVi} (${r.nameEn})`,
        source: "Wiki Cổ Vật & Bảo Vật",
        content,
        href: `/database?tab=items&item=${r.id}`,
        baseWeight: 1.0,
        keywords: [...r.aliases, r.nameEn, r.regionOrPhase, "co vat", "bao vat", "relic"],
      })
    );
  }

  for (const p of ROADMAP_PHASES) {
    const content = `${p.titleVi} (${p.levelRange}, ${p.dayRange}, ${p.regionVi}): ${p.summary} Ưu tiên: ${p.topPriorities.join("; ")}.`;
    docs.push(
      makeIndexedDoc({
        id: `roadmap-${p.tier.toLowerCase()}`,
        origin: "wiki",
        title: `${p.tier} — ${p.titleVi}`,
        source: "Wiki Lộ trình",
        content,
        href: `/database?tab=guides#${p.tier.toLowerCase()}`,
        baseWeight: 1.0,
        keywords: [p.tier, p.titleEn, p.regionVi, p.regionEn, p.levelRange, p.dayRange],
      })
    );
  }

  for (const layer of DAMAGE_LAYERS) {
    const content = `${layer.title} (${layer.subtitle}): ${layer.mechanism} Quy tắc: ${layer.rule}`;
    docs.push(
      makeIndexedDoc({
        id: `mech-layer-${layer.layer}`,
        origin: "wiki",
        title: layer.title,
        source: "Wiki Cơ chế",
        content,
        href: "/database?tab=guides#damage-pipeline",
        baseWeight: 1.0,
        keywords: [layer.subtitle, "sat thuong", "co che"],
      })
    );
  }

  for (const term of GLOSSARY_TERMS) {
    const content = `${term.vi} (${term.en}): ${term.meaning}`;
    docs.push(
      makeIndexedDoc({
        id: `glossary-${term.id}`,
        origin: "wiki",
        title: `${term.vi} (${term.en})`,
        source: "Wiki Thuật ngữ",
        content,
        href: "/qa?tab=glossary",
        baseWeight: 0.95,
        keywords: [...term.aliases, term.vi, term.en],
      })
    );
  }

  // Giftcode master guide + individual codes
  const activeCodeList = GIFT_CODES.filter((c) => c.status === "active")
    .map((c) => `${c.code} (${c.rewards})`)
    .join("; ");
  const redeemGuideText = CODE_REDEEM_STEPS.join(" ");
  docs.push(
    makeIndexedDoc({
      id: "code-redeem-guide",
      origin: "wiki",
      title: "Giftcode Sword x Staff mới nhất & Cách nhập code ở đâu",
      source: "Wiki Giftcode",
      content: `Các mã Giftcode đang hoạt động: ${activeCodeList}. Cách nhập code đổi quà: ${redeemGuideText}`,
      href: "/database?tab=codes",
      baseWeight: 1.35,
      keywords: [
        "giftcode",
        "gift code",
        "code moi nhat",
        "nhap code o dau",
        "nhap code",
        "ma qua tang",
        "doi qua",
        "mailbox",
        "hom thu",
        "user center",
      ],
    })
  );

  for (const code of GIFT_CODES) {
    const id = code.id.startsWith("code-") ? code.id : `code-${code.id}`;
    const statusVi = code.status === "active" ? "Đang hoạt động" : "Hết hạn";
    const content = `Mã Giftcode ${code.code} (${statusVi}, cập nhật ${code.updatedAt}): ${code.rewards}. ${code.note ?? ""} Cách nhập tại Menu > User Center > Giftcode rồi mở Hòm Thư.`;
    docs.push(
      makeIndexedDoc({
        id,
        origin: "wiki",
        title: `Giftcode ${code.code} (${statusVi})`,
        source: "Wiki Giftcode",
        content,
        href: "/database?tab=codes",
        baseWeight: code.status === "active" ? 1.2 : 0.9,
        keywords: [
          code.code,
          "giftcode",
          "gift code",
          "code",
          "code moi nhat",
          "nhap code",
          "ma qua tang",
          code.status,
        ],
      })
    );
  }

  // 5-slot equipment guides
  for (const slot of EQUIPMENT_SLOTS) {
    const id = slot.id.startsWith("equip-") ? slot.id : `equip-${slot.id}`;
    const roleLabel = slot.role === "offensive" ? "Ô Công" : "Ô Thủ";
    const content = `${slot.slotVi} (${slot.slotEn}, ${roleLabel}): Dòng nền chuẩn là ${slot.coreStat}. Thứ tự ưu tiên dòng phụ: ${slot.substatPriority.join(" > ")}. Mẹo cộng hưởng Micaela: ${slot.resonanceTip} Bẫy Lực Chiến ảo: ${slot.fakeCpTrap}`;
    docs.push(
      makeIndexedDoc({
        id,
        origin: "wiki",
        title: `${slot.slotVi} (${slot.slotEn}) — ${slot.coreStat}`,
        source: "Wiki Trang Bị 5 Ô",
        content,
        href: "/database?tab=equipment",
        baseWeight: 1.3,
        keywords: [
          slot.slotVi,
          slot.slotEn,
          slot.coreStat,
          ...slot.substatPriority,
          "trang bi",
          "dong nen",
          "equipment",
          "micaela",
        ],
      })
    );
  }

  // Full 880+ Encyclopedia Catalog Docs
  for (const entry of getAllEncyclopediaEntries()) {
    docs.push(buildCatalogRagDoc(entry));
  }

  // Compute corpus-wide DF, IDF, and avgDocLen for BM25
  const dfMap = new Map<string, number>();
  let totalLen = 0;

  for (const doc of docs) {
    totalLen += doc.docLen;
    for (const term of doc.weightedTf.keys()) {
      dfMap.set(term, (dfMap.get(term) ?? 0) + 1);
    }
  }

  const N = docs.length;
  const avgDocLen = N > 0 ? totalLen / N : 1;
  const idfMap = new Map<string, number>();

  for (const [term, df] of dfMap.entries()) {
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
    idfMap.set(term, idf);
  }

  cachedIndex = { docs, idfMap, avgDocLen };
  return cachedIndex;
}

function computeCorpusVersion(docs: readonly IndexedKnowledgeDoc[]): string {
  const signature = `${docs.length}:${docs.map((d) => d.id).join(",")}`;
  let hash = 2166136261;
  for (let i = 0; i < signature.length; i++) {
    hash ^= signature.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `kb-v2-${docs.length}-${(hash >>> 0).toString(16)}`;
}

export const KB_VERSION: string = computeCorpusVersion(buildKnowledgeIndex().docs);

export function getKnowledgeCorpus(): KnowledgeCorpusDoc[] {
  return buildKnowledgeIndex().docs.map((doc) => ({
    id: doc.id,
    origin: doc.origin,
    title: doc.title,
    source: doc.source,
    content: doc.content,
    passageText: doc.passageText,
    href: doc.href,
  }));
}

function bm25ScoreTerm(
  term: string,
  doc: IndexedKnowledgeDoc,
  index: KnowledgeIndex
): number {
  const tf = doc.weightedTf.get(term) ?? 0;
  if (tf <= 0) return 0;
  const idf = index.idfMap.get(term) ?? 0;
  const norm = 1 - BM25_B + BM25_B * (doc.docLen / index.avgDocLen);
  return idf * ((tf * (BM25_K1 + 1)) / (tf + BM25_K1 * norm));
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

  const index = buildKnowledgeIndex();
  const scored: ScoredDoc[] = [];

  for (const doc of index.docs) {
    const pTitle = ` ${doc.normTitle} `;
    const pKeywords = ` ${doc.normKeywords} `;
    const pContent = ` ${doc.normContent} `;

    let rawScore = 0;

    if (normQuery.length >= 4) {
      if (doc.normTitle.includes(normQuery)) rawScore += 100;
      else if (doc.normKeywords.includes(normQuery)) rawScore += 75;
      else if (doc.normContent.includes(normQuery)) rawScore += 40;
    }

    let effectiveHits = 0;

    for (const token of meaningfulTokens) {
      let matched = false;
      const bm25 = bm25ScoreTerm(token, doc, index);
      if (bm25 > 0) {
        rawScore += bm25 * 14;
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
      if (hasTerm(pTitle, bigram)) rawScore += 30;
      else if (hasTerm(pKeywords, bigram)) rawScore += 24;
      else if (hasTerm(pContent, bigram)) rawScore += 12;
    }

    for (const syn of expandedSynonyms) {
      if (syn.includes(" ")) {
        if (hasTerm(pTitle, syn)) rawScore += 24;
        else if (hasTerm(pKeywords, syn)) rawScore += 20;
        else if (hasTerm(pContent, syn)) rawScore += 10;
      } else {
        const synBm25 = bm25ScoreTerm(syn, doc, index);
        if (synBm25 > 0) {
          rawScore += synBm25 * 11;
        }
      }
    }

    const coverage =
      meaningfulTokens.length > 0 ? effectiveHits / meaningfulTokens.length : 0;

    if (effectiveHits >= 2) {
      rawScore += coverage * 40;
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
