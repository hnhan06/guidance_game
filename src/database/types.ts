export type TierId = "T1" | "T2" | "T3" | "T4";
export type Rarity = "rare" | "epic" | "legendary" | "mythic";
export type ElementType = "light" | "dark" | "fire" | "water" | "physical";
export type ClassBranchSlug = "sorcerer" | "sage" | "duelist" | "knight";
export type BudgetTier = "f2p" | "light" | "mid";
export type AuditSeverity = "good" | "warn" | "critical";
export type VerdictAction = "use_now" | "hoard" | "conditional";

export interface ClassEvolutionStep {
  tier: TierId;
  nameVi: string;
  nameEn: string;
  unlockLevel: number;
  region: string;
  highlight: string;
}

export interface GearSlotRule {
  slotVi: string;
  slotEn: string;
  focusType: "offensive" | "defensive" | "hybrid";
  recommendedBaseStat: string;
  note: string;
}

export interface SkillSlotItem {
  order: number;
  nameVi: string;
  nameEn: string;
  reason: string;
}

export interface SkillComboBuild {
  id: string;
  tier: TierId;
  mode: "boss" | "aoe" | "support" | "pvp";
  modeLabel: string;
  title: string;
  sourceNote: string;
  activeSkills: SkillSlotItem[]; // 4 Chiến Kỹ theo đúng thứ tự ra chiêu 1 -> 4
  passiveCharms: SkillSlotItem[]; // 4 Bí Thuật / Charms
  rotationTip: string;
  statFocus: string;
}

export interface ClassBranch {
  slug: ClassBranchSlug;
  rootPath: "staff" | "sword";
  rootNameVi: string;
  rootNameEn: string;
  nameVi: string;
  nameEn: string;
  aliases: string[];
  roleVi: string;
  element: ElementType;
  elementVi: string;
  newbieFriendly: number; // 1-5
  f2pFriendly: number; // 1-5
  summary: string;
  evolution: ClassEvolutionStep[];
  gearSlots: GearSlotRule[];
  skillCombos: SkillComboBuild[];
  primarySubstat: string;
  substatPriority: string[];
  relicFocus: string;
  mythicRelicPick: string;
  fantomonEarly: string[];
  fantomonEndgame: string;
  bossSkillTips: string[];
  keyStatCheckLabel: string;
  keyStatTarget: string;
  imageUrl?: string;
}

export interface RoadmapPhase {
  tier: TierId;
  titleVi: string;
  titleEn: string;
  dayRange: string;
  levelRange: string;
  regionVi: string;
  regionEn: string;
  summary: string;
  unlockConditions: string[];
  topPriorities: string[];
  criticalMistakes: string[];
  tips: string[];
}

export interface LcBenchmark {
  dayLabel: string;
  minLevel: number;
  targetLc: number;
  targetLcLabel: string;
  tier: TierId;
  note: string;
}

export interface T2T3Stage {
  id: string;
  title: string;
  dayRange: string;
  goal: string;
  actions: string[];
  avoid: string[];
}

export interface DailyTask {
  id: string;
  title: string;
  detail: string;
  tag: string;
}

export interface SecretRealmLadder {
  budget: BudgetTier;
  label: string;
  pattern: string;
  detail: string;
}

export interface Fantomon {
  id: string;
  nameVi: string;
  nameEn: string;
  aliases: string[];
  tier: "S" | "A" | "B";
  rarity: Rarity;
  element: ElementType;
  roleVi: string;
  costNote: string;
  summary: string;
  skills: string[];
  bestFor: ClassBranchSlug[];
  imageUrl?: string;
}

export interface RelicItem {
  id: string;
  nameVi: string;
  nameEn: string;
  aliases: string[];
  category: "special_treasure" | "regional_relic" | "premium_relic";
  rarity: Rarity;
  regionOrPhase: string;
  effect: string;
  priorityNote: string;
  imageUrl?: string;
}

export interface CompanionMilestone {
  level: number;
  scope: string;
  unlockBenefit: string;
  rule: string;
}

export interface GrandTreasureFloor {
  floor: number;
  bestPick: string;
  reason: string;
  warning?: string;
}

export interface ShopRule {
  id: string;
  nameVi: string;
  nameEn: string;
  mustBuy: string;
  avoid: string;
  budgetRule: string;
}

export interface DamageLayer {
  layer: number;
  title: string;
  subtitle: string;
  mechanism: string;
  rule: string;
}

export interface SpdBenchmark {
  spd: number;
  ctPer50Turns: number;
  deltaLabel: string;
}

export interface RoiPack {
  rank: number;
  nameVi: string;
  nameEn: string;
  priceRef: string;
  roiScore: number;
  impact: string;
}

export interface FaqItem {
  id: string;
  category:
    | "newbie"
    | "damage"
    | "gear"
    | "pets"
    | "events"
    | "spending";
  categoryLabel: string;
  question: string;
  aliases: string[];
  answer: string;
  relatedHref: string;
  relatedLabel: string;
}

export interface GlossaryTerm {
  id: string;
  vi: string;
  en: string;
  aliases: string[];
  meaning: string;
}

export interface SearchDocument {
  id: string;
  type: "class" | "fantomon" | "relic" | "roadmap" | "mechanics" | "faq" | "glossary" | "tool";
  typeLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  href: string;
  keywords: string[];
}

export interface PowerAuditInput {
  level: number;
  combatPower: number; // e.g., 195000
  serverDay: number;
  classBranch: ClassBranchSlug;
  budget: BudgetTier;
  currentMap: string;
  totalClassLevel: number;
  t2ClassLevel: number;
  // Thuộc Tính Chính (số phẳng — hỗ trợ nhập 15.4K hoặc 15400)
  atkFlat?: number;
  defFlat?: number;
  hpFlat?: number;
  playerSpd: number;
  bossSpd: number;
  // Thuộc Tính Khác — Nhóm % (khớp y hệt bảng Tổng Hợp trong game)
  critRatePct: number;       // Tỷ Lệ Chí Mạng %
  critDmgPct?: number;       // ST Chí Mạng % (mặc định gốc 50%)
  critResPct?: number;       // Kháng Chí Mạng %
  blockRatePct: number;      // Tỷ Lệ Chặn %
  blockDmgResPct?: number;   // Kháng Chặn ST % (mặc định gốc 100%)
  accuracyPct: number;       // Chính Xác % (chống Boss Chặn đòn)
  buffDmgPct?: number;       // BUFF ST % (từ Đồng Hành, kỹ năng...)
  dmgResPct?: number;        // Kháng ST %
  healBuffPct?: number;      // BUFF Trị Liệu %
  monsterDmgPct?: number;    // Tăng ST Với Quái Vật % (Khám phá bản đồ, Guild, Ngoại hình)
  monsterDmgResPct?: number; // Kháng ST Từ Quái %
  // Thuộc Tính Khác — Nhóm Số Phẳng (khớp y hệt bảng Tổng Hợp trong game)
  effectHitFlat?: number;        // Trúng Hiệu Quả (gắn debuff Ăn Mòn/Làm Chậm)
  effectResFlat?: number;        // Kháng Hiệu Quả
  elementalMasteryFlat?: number; // Tinh Thông Nguyên Tố (số phẳng trong game)
  elementalMasteryPct: number;   // Giữ tương thích ngược (% tổng nếu người chơi ước lượng)
  elementalResFlat?: number;     // Kháng Nguyên Tố (số phẳng)
  physicalMasteryFlat?: number;  // Tinh Thông Vật Lý (số phẳng)
  physicalResFlat?: number;      // Kháng Vật Lý (số phẳng)
  // Hòa Hợp 5 Nguyên Tố (từ Cổ Vật — số phẳng)
  harmonyWind?: number;
  harmonyWater?: number;
  harmonyFire?: number;
  harmonyLight?: number;
  harmonyDark?: number;
  // Deep build details (Gear, Relics, Skills, Fantomons)
  equipmentNote?: string;
  relicNote?: string;
  equippedSkillsNote?: string;
  fantomonTeamNote?: string;
  // Surplus / current inventory
  stellatie: number;
  skillTickets: number;
  dawnium: number;
  fateFruits: number;
  petCrystals: number;
  aurodrasilEnergy: number;
  spareGearShards: number;
  relicRollPct: number; // % completion of current region relics
  userQuestion?: string;
}

export interface GachaDecision {
  channel: "skill" | "pet" | "relic";
  title: string;
  action: VerdictAction;
  actionLabel: string;
  reason: string;
}

export interface InventoryVerdict {
  item: string;
  amountLabel: string;
  action: VerdictAction;
  actionLabel: string;
  advice: string;
}

export type StatBenchmarkStatus =
  | "critical_low"
  | "low"
  | "optimal"
  | "excess"
  | "wasted";

export interface StatBenchmarkItem {
  id: string;
  label: string;
  currentDisplay: string;
  targetDisplay: string;
  status: StatBenchmarkStatus;
  statusLabel: string;
  fillPct: number; // 0-100 finite integer
  sourceNote: string;
  actionTip: string;
}

export interface CpRecoveryStage {
  stage: 1 | 2 | 3;
  title: string;
  badge: string;
  actions: string[];
}

export interface VerifiedKnowledgeChunk {
  id: string;
  topic: string;
  title: string;
  source: string;
  keywords: string[];
  directAnswer: string;
  details: string;
}

export type ChatSourceType = "knowledge_base" | "cache" | "gemini" | "fallback";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  source?: ChatSourceType;
  modelUsed?: string;
  sourceCitations?: string[];
  questionForRefresh?: string;
  createdAt: number;
}

export interface LearnedQaEntry {
  key: string;
  question: string;
  answer: string;
  createdAt: number;
}

export interface ChatRequestPayload {
  question: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  profile?: Partial<PowerAuditInput>;
  images?: Array<{ base64: string; mimeType: string }>;
  forceRefresh?: boolean;
}

export interface PowerAuditReport {
  detectedTier: TierId;
  expectedLcForLevel: number;
  lcRatioPct: number;
  lcStatus: AuditSeverity;
  lcVerdictTitle: string;
  lcVerdictSummary: string;
  realPowerActions: string[];
  mapAndGearPlan: string[];
  gachaDecisions: GachaDecision[];
  inventoryVerdicts: InventoryVerdict[];
  warnings: string[];
  statBenchmarks: StatBenchmarkItem[];
  cpRecoveryPlan: CpRecoveryStage[];
}

export interface GiftCodeItem {
  id: string;
  code: string;
  rewards: string;
  status: "active" | "expired";
  updatedAt: string;
  note?: string;
}

export interface EquipmentSlotGuide {
  id: string;
  slotVi: string;
  slotEn: string;
  role: "offensive" | "defensive";
  coreStat: string;
  substatPriority: string[];
  resonanceTip: string;
  fakeCpTrap: string;
}

export type QaIntent =
  | "build_combo"
  | "tier_list"
  | "codes"
  | "equipment_stats"
  | "gacha_resource"
  | "profile_advice"
  | "general";

export type MlQaMode = "onnx_hybrid" | "bm25_instant";

export interface MlQaCitation {
  title: string;
  source: string;
  href: string;
}

export interface MlQaResponse {
  answerMarkdown: string;
  intent: QaIntent;
  mode: MlQaMode;
  citations: MlQaCitation[];
  relatedQuestions: string[];
  matchedDocIds: string[];
  latencyMs: number;
}

export interface AgentSnapshot {
  id: string;
  createdAt: number;
  label: string;
  input: PowerAuditInput;
  detectedTier: TierId;
  lcRatioPct: number;
  warningsCount: number;
}

export interface SnapshotDelta {
  levelDelta: number;
  combatPowerDelta: number;
  critRateDelta: number;
  accuracyDelta: number;
  spdDelta: number;
  warningsDelta: number;
  elapsedHours: number;
}

export interface NextBestAction {
  id: string;
  title: string;
  category: "gear" | "stats" | "gacha" | "progression" | "map";
  impactScore: number;
  reason: string;
  concreteStep: string;
}
