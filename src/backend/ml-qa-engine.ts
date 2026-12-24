import {
  findDirectKnowledgeMatch,
  getKnowledgeCorpus,
  isCacheableGeneralQuestion,
  normalizeQuestionKey,
  retrieveKnowledge,
  type KnowledgeCorpusDoc,
} from "./knowledge-rag";
import { analyzeCurrentPower } from "@/extensions/power-audit";
import type {
  MlQaCitation,
  MlQaMode,
  MlQaResponse,
  PowerAuditInput,
  QaIntent,
} from "@/database/types";

export interface SemanticScoreItem {
  id: string;
  score: number;
}

export interface RrfFusedItem {
  id: string;
  rrfScore: number;
  semanticScore: number;
}

export interface ComposeMlAnswerInput {
  question: string;
  semanticScores?: SemanticScoreItem[];
  profile?: Partial<PowerAuditInput>;
  latencyMs?: number;
}

interface IntentRule {
  intent: Exclude<QaIntent, "general">;
  terms: ReadonlyArray<readonly [string, number]>;
}

const INTENT_RULES: readonly IntentRule[] = [
  {
    intent: "profile_advice",
    terms: [
      ["acc minh", 6],
      ["acc cua", 6],
      ["phan tich acc", 6],
      ["kiem tra acc", 6],
      ["tai khoan", 5],
      ["cua minh", 5],
      ["cua toi", 5],
      ["ho so", 5],
      ["audit", 5],
      ["minh dang", 4],
      ["toi dang", 4],
      ["nen lam gi", 3],
    ],
  },
  {
    intent: "codes",
    terms: [
      ["giftcode", 4],
      ["gift code", 4],
      ["ma qua tang", 4],
      ["nhap code", 4],
      ["code", 3],
      ["redeem", 3],
      ["doi qua", 2],
    ],
  },
  {
    intent: "build_combo",
    terms: [
      ["combo", 4],
      ["rotation", 4],
      ["chien ky", 4],
      ["bi thuat", 4],
      ["bo chieu", 4],
      ["skill", 3],
      ["ky nang", 3],
      ["build", 3],
      ["thuat si", 2],
      ["hien triet", 2],
      ["kiem si", 2],
      ["ky si", 2],
      ["phap su", 2],
      ["sorcerer", 2],
      ["sage", 2],
      ["duelist", 2],
      ["knight", 2],
      ["t1", 1],
      ["t2", 1],
      ["t3", 1],
      ["t4", 1],
    ],
  },
  {
    intent: "tier_list",
    terms: [
      ["tier list", 5],
      ["tier s", 5],
      ["tier a", 4],
      ["tier", 4],
      ["xep hang", 4],
      ["manh nhat", 4],
      ["top pet", 4],
      ["meta", 3],
      ["ao thu", 2],
      ["fantomon", 2],
      ["nyxarchon", 2],
      ["pandarial", 2],
      ["aegiswing", 2],
    ],
  },
  {
    intent: "equipment_stats",
    terms: [
      ["dong nen", 4],
      ["dong phu", 4],
      ["trang bi", 4],
      ["micaela", 4],
      ["chuyen dong", 4],
      ["khang nguyen to", 4],
      ["khang vat ly", 4],
      ["ao giap", 3],
      ["vu khi", 3],
      ["helmet", 3],
      ["armor", 3],
      ["weapon", 3],
      ["boots", 3],
      ["offhand", 3],
      ["mu", 3],
      ["giay", 3],
      ["chi mang", 2],
      ["chinh xac", 2],
      ["tinh thong", 2],
      ["ty le chan", 2],
      ["crit", 2],
      ["accuracy", 2],
      ["block", 2],
      ["spd", 2],
      ["toc do", 2],
      ["khang", 2],
      ["ngoc", 2],
    ],
  },
  {
    intent: "gacha_resource",
    terms: [
      ["gacha", 4],
      ["stellatie", 4],
      ["da uoc nguyen", 4],
      ["tinh le", 4],
      ["tinh the", 4],
      ["dawnium", 4],
      ["than tinh", 4],
      ["ve manh", 4],
      ["trai dinh menh", 4],
      ["lucky bingo", 4],
      ["bi bao", 4],
      ["aurodrasil", 4],
      ["molly", 4],
      ["tich", 3],
      ["quay", 3],
      ["xa", 3],
      ["kim cuong", 3],
      ["tai nguyen", 3],
      ["co vat", 2],
      ["relic", 2],
      ["pet", 1],
    ],
  },
];

const PERSONAL_STAT_SIGNALS: readonly RegExp[] = [
  /\b(?:cap|lv)\s*\d+\b/,
  /\b\d+(?:[.,]\d+)?\s*[km]\b/,
  /\b\d+(?:[.,]\d+)?\s*(?:lc|luc chien)\b/,
];

const RELATED_QUESTIONS_BY_INTENT: Record<QaIntent, readonly string[]> = {
  build_combo: [
    "Combo kỹ năng Thuật Sĩ T3 đánh Boss nên xếp thứ tự ra sao?",
    "Kỵ Sĩ cần tối thiểu bao nhiêu % Tỷ Lệ Chặn để hủy Chí Mạng Boss?",
    "Hiền Triết khác gì Thuật Sĩ khi đi Phó Bản và đánh Boss?",
    "Kiếm Sĩ T3 nên ưu tiên Tinh Thông Vật Lý hay Chí Mạng trước?",
  ],
  tier_list: [
    "Ảo Thú Thần Thoại nào nên đổi đầu tiên với 60 Tinh Thể?",
    "Cách xếp đội hình Ảo Thú 100/50/20 để tối ưu Lực Chiến thực?",
    "Nên đổi Nyxarchon hay Pandarial cho nghề Thuật Sĩ?",
    "Aegiswing phù hợp với Kỵ Sĩ ở giai đoạn nào?",
  ],
  codes: [
    "Cách nhập Giftcode Sword x Staff và nhận quà ở Hòm Thư?",
    "Quỹ Dawnium nên giữ tối thiểu bao nhiêu để săn Kèo Molly?",
    "Mới chơi ngày đầu nên ưu tiên tiêu Dawnium vào đâu?",
    "Giai đoạn T1–T2 có nên đúc đủ 5 món trang bị trung gian không?",
  ],
  equipment_stats: [
    "Mũ và Áo Giáp nên chọn dòng nền Kháng Nguyên Tố hay Kháng Vật Lý?",
    "Chuyển Dòng trang bị tại thợ rèn Micaela có tốn tài nguyên không?",
    "Thứ tự xét đòn Né → Chặn → Chí Mạng và vai trò của Chính Xác %?",
    "Tốc Độ (SPD) bao nhiêu so với Boss là tối ưu tránh LC ảo?",
  ],
  gacha_resource: [
    "Mốc dừng 48 / 16 cho Đá Ước Nguyện (Stellatie) hoạt động như thế nào?",
    "Cần tích bao nhiêu Năng Lượng Bí Bảo (Aurodrasil) trước khi xả 5 tầng?",
    "Trái Định Mệnh nên tích bao nhiêu cho sự kiện Lucky Bingo?",
    "Khi nào nên chuyển vương quốc quay Cổ Vật mới?",
  ],
  profile_advice: [
    "Cách kéo nhanh Lực Chiến thực khi đang hụt nhịp so với cấp độ?",
    "Mẹo vượt ải chênh 20–25% Lực Chiến bằng Tượng và Thức Ăn?",
    "Làm sao phát hiện và loại bỏ dòng Lực Chiến ảo trên trang bị?",
    "Thu hoạch EXP Giường lúc nào để không bị mất sản lượng?",
  ],
  general: [
    "Giftcode Sword x Staff mới nhất hôm nay và cách nhập code ở đâu?",
    "Mũ và Áo Giáp nên chọn dòng nền Kháng Nguyên Tố hay Kháng Vật Lý?",
    "Mốc dừng 48 / 16 cho Stellatie và Vé Mảnh Kỹ Năng là gì?",
    "Ảo Thú Thần Thoại Tier S nào mạnh nhất cho người chơi F2P?",
  ],
};

const DEFAULT_PROFILE_INPUT: PowerAuditInput = {
  level: 50,
  combatPower: 200000,
  serverDay: 14,
  classBranch: "sorcerer",
  budget: "f2p",
  currentMap: "",
  totalClassLevel: 30,
  t2ClassLevel: 10,
  playerSpd: 1000,
  bossSpd: 1000,
  critRatePct: 15,
  blockRatePct: 0,
  accuracyPct: 15,
  elementalMasteryPct: 50,
  stellatie: 0,
  skillTickets: 0,
  dawnium: 0,
  fateFruits: 0,
  petCrystals: 0,
  aurodrasilEnergy: 0,
  spareGearShards: 0,
  relicRollPct: 0,
};

function hasWordOrPhrase(paddedNorm: string, term: string): boolean {
  return paddedNorm.includes(` ${term} `);
}

export function classifyIntent(query: string): QaIntent {
  const trimmed = query.trim();
  const norm = normalizeQuestionKey(trimmed);
  if (!norm) return "general";

  const padded = ` ${norm} `;
  const scores: Record<Exclude<QaIntent, "general">, number> = {
    profile_advice: 0,
    codes: 0,
    build_combo: 0,
    tier_list: 0,
    equipment_stats: 0,
    gacha_resource: 0,
  };

  for (const rule of INTENT_RULES) {
    let total = 0;
    for (const [term, weight] of rule.terms) {
      if (hasWordOrPhrase(padded, term)) {
        total += weight;
      }
    }
    scores[rule.intent] = total;
  }

  // Boost profile_advice when personal stat patterns appear alongside non-cacheable personal phrasing
  const dotPreserved = trimmed
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const matchedStatSignals = PERSONAL_STAT_SIGNALS.filter(
    (re) => re.test(norm) || re.test(dotPreserved)
  ).length;

  if (
    !isCacheableGeneralQuestion(trimmed, false) &&
    (matchedStatSignals >= 2 ||
      (matchedStatSignals >= 1 && scores.profile_advice > 0))
  ) {
    scores.profile_advice += 4;
  }

  let bestIntent: QaIntent = "general";
  let bestScore = 0;

  for (const rule of INTENT_RULES) {
    const s = scores[rule.intent];
    if (s > bestScore) {
      bestScore = s;
      bestIntent = rule.intent;
    }
  }

  return bestIntent;
}

export function cosineSimilarity(
  a: ArrayLike<number>,
  b: ArrayLike<number>
): number {
  const len = a.length;
  if (len === 0 || len !== b.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0 || !Number.isFinite(denom)) return 0;

  const sim = dot / denom;
  return Number.isFinite(sim) ? sim : 0;
}

export function quantizeVectorInt8(vec: Float32Array | number[]): Int8Array {
  const len = vec.length;
  const out = new Int8Array(len);
  if (len === 0) return out;

  let normSq = 0;
  for (let i = 0; i < len; i++) {
    const v = vec[i];
    if (Number.isFinite(v)) {
      normSq += v * v;
    }
  }

  const norm = Math.sqrt(normSq);
  if (norm === 0 || !Number.isFinite(norm)) return out;

  for (let i = 0; i < len; i++) {
    const raw = vec[i];
    if (!Number.isFinite(raw)) continue;
    const normalized = raw / norm;
    const scaled = Math.round(normalized * 127);
    out[i] = Math.max(-127, Math.min(127, scaled));
  }

  return out;
}

export function dotProductInt8Similarity(
  queryFloat: Float32Array | number[],
  matrixInt8: Int8Array,
  docIndex: number,
  dims: number
): number {
  if (
    !Number.isInteger(dims) ||
    dims <= 0 ||
    !Number.isInteger(docIndex) ||
    docIndex < 0 ||
    queryFloat.length !== dims
  ) {
    return 0;
  }

  const offset = docIndex * dims;
  if (offset + dims > matrixInt8.length) return 0;

  let dot = 0;
  let normQ = 0;
  let normD = 0;

  for (let i = 0; i < dims; i++) {
    const q = queryFloat[i];
    const d = matrixInt8[offset + i];
    dot += q * d;
    normQ += q * q;
    normD += d * d;
  }

  const denom = Math.sqrt(normQ) * Math.sqrt(normD);
  if (denom === 0 || !Number.isFinite(denom)) return 0;

  const sim = dot / denom;
  return Number.isFinite(sim) ? sim : 0;
}

export function fuseRankingsRRF(
  lexicalIds: string[],
  semanticScores: SemanticScoreItem[],
  k: number = 60
): RrfFusedItem[] {
  const safeK = Number.isFinite(k) && k > 0 ? k : 60;
  const rrfMap = new Map<string, { rrfScore: number; semanticScore: number }>();

  const seenLexical = new Set<string>();
  let lexRank = 0;
  for (const id of lexicalIds) {
    if (!id || seenLexical.has(id)) continue;
    seenLexical.add(id);
    lexRank++;
    const existing = rrfMap.get(id) ?? { rrfScore: 0, semanticScore: 0 };
    existing.rrfScore += 1 / (safeK + lexRank);
    rrfMap.set(id, existing);
  }

  const sortedSemantic = [...semanticScores].sort((a, b) => b.score - a.score);
  const seenSemantic = new Set<string>();
  let semRank = 0;
  for (const item of sortedSemantic) {
    if (!item.id || seenSemantic.has(item.id)) continue;
    seenSemantic.add(item.id);
    semRank++;
    const safeScore = Number.isFinite(item.score) ? item.score : 0;
    const existing = rrfMap.get(item.id) ?? { rrfScore: 0, semanticScore: 0 };
    existing.rrfScore += 1 / (safeK + semRank);
    existing.semanticScore = safeScore;
    rrfMap.set(item.id, existing);
  }

  const results: RrfFusedItem[] = [];
  for (const [id, data] of rrfMap.entries()) {
    results.push({
      id,
      rrfScore: data.rrfScore,
      semanticScore: data.semanticScore,
    });
  }

  results.sort((a, b) => {
    if (b.rrfScore !== a.rrfScore) return b.rrfScore - a.rrfScore;
    if (b.semanticScore !== a.semanticScore) {
      return b.semanticScore - a.semanticScore;
    }
    return a.id.localeCompare(b.id);
  });

  return results;
}

function pickRelatedQuestions(intent: QaIntent, normQuestion: string): string[] {
  const pool = RELATED_QUESTIONS_BY_INTENT[intent];
  const filtered = pool.filter(
    (q) => normalizeQuestionKey(q) !== normQuestion
  );
  return filtered.slice(0, 3);
}

function truncateExcerpt(text: string, maxLen: number): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function buildProfileSection(profile: Partial<PowerAuditInput>): string {
  const merged: PowerAuditInput = {
    ...DEFAULT_PROFILE_INPUT,
    ...profile,
  };
  const report = analyzeCurrentPower(merged);
  const lines: string[] = [
    `### Phân tích hồ sơ cá nhân (${report.detectedTier} • ${report.lcVerdictTitle})`,
    "",
    report.lcVerdictSummary,
    "",
    "**Hành động ưu tiên ngay:**",
  ];

  const topActions = report.realPowerActions.slice(0, 3);
  for (const action of topActions) {
    lines.push(`- ${action}`);
  }

  if (report.warnings.length > 0) {
    lines.push("", `> **Lưu ý quan trọng:** ${report.warnings[0]}`);
  }

  return lines.join("\n");
}

export function composeMlAnswer(input: ComposeMlAnswerInput): MlQaResponse {
  const trimmed = (input.question ?? "").trim();
  const normQuestion = normalizeQuestionKey(trimmed);
  const latencyMs =
    typeof input.latencyMs === "number" && Number.isFinite(input.latencyMs)
      ? Math.max(0, Math.round(input.latencyMs))
      : 0;

  if (!trimmed || !normQuestion) {
    return {
      answerMarkdown: [
        "Hãy nhập câu hỏi cụ thể về **Sword x Staff** để Wiki ML tra cứu ngay cho bạn.",
        "",
        "Ví dụ: *combo skill Thuật Sĩ T3*, *code mới nhất hôm nay*, *Mũ nên chọn Kháng Nguyên Tố hay Vật Lý*, hoặc nhập chỉ số acc của bạn để nhận phân tích Lực Chiến thực.",
      ].join("\n"),
      intent: "general",
      mode: "bm25_instant",
      citations: [],
      relatedQuestions: pickRelatedQuestions("general", ""),
      matchedDocIds: [],
      latencyMs,
    };
  }

  const intent = classifyIntent(trimmed);
  const hasSemantic =
    Array.isArray(input.semanticScores) && input.semanticScores.length > 0;
  const mode: MlQaMode = hasSemantic ? "onnx_hybrid" : "bm25_instant";

  const corpus = getKnowledgeCorpus();
  const corpusById = new Map<string, KnowledgeCorpusDoc>(
    corpus.map((doc) => [doc.id, doc])
  );

  const lexicalDocs = retrieveKnowledge(trimmed, 8);
  const directMatch = findDirectKnowledgeMatch(trimmed);

  const selectedDocs: KnowledgeCorpusDoc[] = [];
  const seenIds = new Set<string>();

  const pushDocById = (id: string) => {
    if (seenIds.has(id) || selectedDocs.length >= 4) return;
    const doc = corpusById.get(id);
    if (!doc) return;
    seenIds.add(id);
    selectedDocs.push(doc);
  };

  if (hasSemantic) {
    const fused = fuseRankingsRRF(
      lexicalDocs.map((d) => d.id),
      input.semanticScores!
    );
    for (const item of fused) {
      pushDocById(item.id);
    }
  } else {
    if (directMatch) {
      pushDocById(directMatch.id);
    }
    for (const lex of lexicalDocs) {
      pushDocById(lex.id);
    }
  }

  const sections: string[] = [];
  const shouldInjectProfile =
    Boolean(input.profile) &&
    (intent === "profile_advice" ||
      !isCacheableGeneralQuestion(trimmed, false));

  if (shouldInjectProfile && input.profile) {
    sections.push(buildProfileSection(input.profile));
  }

  if (selectedDocs.length > 0) {
    const primary = selectedDocs[0];
    const primaryLines: string[] = [`### ${primary.title}`, "", primary.content];

    const supporting = selectedDocs.slice(1, 3);
    if (supporting.length > 0) {
      primaryLines.push("", "**Thông tin liên quan trong Wiki:**");
      for (const doc of supporting) {
        primaryLines.push(
          `- **${doc.title}**: ${truncateExcerpt(doc.content, 180)}`
        );
      }
    }

    sections.push(primaryLines.join("\n"));
  } else if (sections.length === 0) {
    sections.push(
      "Chưa tìm thấy mục khớp trực tiếp trong kho dữ liệu Wiki cho câu hỏi này. Bạn hãy thử dùng từ khóa cụ thể hơn (ví dụ: tên nghề, tên Ảo Thú, ô trang bị, hoặc Giftcode) hoặc chọn một câu hỏi gợi ý bên dưới."
    );
  }

  const citations: MlQaCitation[] = [];
  const seenCitations = new Set<string>();
  for (const doc of selectedDocs) {
    const key = `${doc.title}|${doc.href}`;
    if (seenCitations.has(key)) continue;
    seenCitations.add(key);
    citations.push({
      title: doc.title,
      source: doc.source,
      href: doc.href,
    });
  }

  return {
    answerMarkdown: sections.join("\n\n"),
    intent,
    mode,
    citations,
    relatedQuestions: pickRelatedQuestions(intent, normQuestion),
    matchedDocIds: selectedDocs.map((d) => d.id),
    latencyMs,
  };
}
