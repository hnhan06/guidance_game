export type TierId = "T1" | "T2" | "T3" | "T4";
export type Rarity = "rare" | "epic" | "legendary" | "mythic";
export type GameRarity = "N" | "R" | "SR" | "SSR" | "UR" | "MR" | "LR";
export type ElementType =
  | "light"
  | "dark"
  | "fire"
  | "water"
  | "wind"
  | "physical"
  | "true";
export type ClassBranchSlug = "sorcerer" | "sage" | "duelist" | "knight";
export type SpendTier = "f2p" | "light" | "mid" | "whale";
export type BudgetTier = SpendTier;
export type EncyclopediaCategory =
  | "skills"
  | "relics"
  | "monsters"
  | "equipment"
  | "gems"
  | "fantomons"
  | "companions"
  | "food"
  | "codes";
export type VerificationTag = "tested" | "data_matched";
export type AuditSeverity = "good" | "warn" | "critical";
export type VerdictAction = "use_now" | "hoard" | "conditional";

const LEGACY_RARITY_TO_GAME_RARITY: Record<Rarity, GameRarity> = {
  rare: "R",
  epic: "SR",
  legendary: "SSR",
  mythic: "UR",
};

export function normalizeToGameRarity(r: Rarity | GameRarity): GameRarity {
  if (r in LEGACY_RARITY_TO_GAME_RARITY) {
    return LEGACY_RARITY_TO_GAME_RARITY[r as Rarity];
  }
  return r as GameRarity;
}

export interface ClassEvolutionStep {
  tier: TierId;
  nameVi: string;
  nameEn: string;
  unlockLevel: number;
  region: string;
  highlight: string;
}

export interface ClassT5Preview {
  nameVi: string;
  nameEn: string;
  unlockNoteVi: string;
}

export interface ClassTicketPriority {
  wishTargetVi: string;
  starPactTargetVi: string;
  holyBeastSwapNoteVi: string;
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
  skillSlug?: string;
}

export interface SkillComboBuild {
  id: string;
  tier: TierId;
  mode: "boss" | "aoe" | "support" | "pvp";
  modeLabel: string;
  title: string;
  sourceNote: string;
  activeSkills: SkillSlotItem[]; // 4 Kỹ Thuật theo đúng thứ tự ra chiêu 1 -> 4
  passiveCharms: SkillSlotItem[]; // 4 Bí Thuật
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
  t5Preview?: ClassT5Preview;
  ticketPriority: ClassTicketPriority;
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

export interface VnServerMilestone {
  level: number;
  titleVi: string;
  detailVi: string;
}

export interface VnServerStatus {
  anchorIso: string;
  serverDay: number;
  season: "S1" | "S2";
  seasonLabelVi: string;
  seasonDay: number;
  currentPhaseSummaryVi: string;
  milestones: VnServerMilestone[];
}

export interface Fantomon {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  aliases: string[];
  tier: "S" | "A" | "B";
  rarity: Rarity;
  gameRarity: GameRarity;
  synthesisShards: number;
  element: ElementType;
  roleVi: string;
  costNote: string;
  summary: string;
  skills: string[];
  materializeSkillVi: string;
  passiveStatVi?: string;
  bestFor: ClassBranchSlug[];
  verificationTag?: VerificationTag;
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

export type BossBenchmarkKind =
  | "holy_beast"
  | "dungeon_boss"
  | "coop_boss"
  | "pvp_benchmark";

export interface BossBenchmark {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  kind: BossBenchmarkKind;
  regionVi: string;
  recommendedLevel: number;
  combatPower: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  blockPct: number;
  critResPct: number;
  baseMastery: number;
  baseHarmony: number;
  elementBody: ElementType;
  hitboxTiles: [number, number];
  counterElement?: ElementType;
  mechanicNoteVi: string;
}

export interface FoodDiminishingBracket {
  minEat: number;
  maxEat: number | null;
  multiplier: number;
}

export interface GemRankValue {
  rank: number;
  primaryValuePct: number;
  secondaryValuePct?: number;
}

export interface GemFurnaceRate {
  targetRank: number;
  baseSuccessPct: number;
  pityGainPerFailPct: number;
  noteVi: string;
}

export interface GemGuideItem {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  aliases: string[];
  category: "standard" | "rare_dual";
  dropWeightPct: number;
  gameRarity: GameRarity;
  element: ElementType;
  primaryStatLabel: string;
  secondaryStatLabel?: string;
  ranks: GemRankValue[];
  recommendedClasses: ClassBranchSlug[];
  pityTipVi: string;
  summaryVi: string;
  verificationTag: VerificationTag;
}

export interface EndgameDungeonDifficulty {
  difficultyVi: "Thường" | "Khó" | "Ác Mộng";
  recommendedCp: number;
  goldDropPct: number;
  redDropPct: number;
}

export interface EndgameDungeonGuide {
  id: string;
  nameVi: string;
  nameEn: string;
  season: "S1" | "S2";
  unlockLevel: number;
  difficulties: EndgameDungeonDifficulty[];
  metaRuleVi: string;
}

export interface EndgameGearSetGuide {
  id: string;
  nameVi: string;
  nameEn: string;
  piecesRequired: string;
  twoPieceEffectVi: string;
  fullSetEffectVi: string;
  bestFor: ClassBranchSlug[];
  noteVi: string;
}

export interface AstralPactMilestone {
  stars: 88 | 104 | 128 | 176 | 200;
  tierLabelVi: string;
  recommendedSpendTier: SpendTier;
  rewardSummaryVi: string;
  s1StopAdviceVi: string;
}

export interface PrimostarCurveBracket {
  fromLevel: number;
  toLevel: number;
  pointsPerLevel: number;
  primaryMaterialVi: string;
  materialCostPerLevel: number;
}

export interface PrimostarUpgradeCurves {
  gear: PrimostarCurveBracket[];
  skill: PrimostarCurveBracket[];
  relic: PrimostarCurveBracket[];
}

export interface StaminaYieldRates {
  timeSandPerStamina: number;
  rawOrePerStamina: number;
  refinedStonePerStamina: number;
  noteVi: string;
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
  type:
    | "class"
    | "fantomon"
    | "relic"
    | "roadmap"
    | "mechanics"
    | "faq"
    | "glossary"
    | "tool"
    | "skill"
    | "monster"
    | "food"
    | "companion"
    | "gem"
    | "equipment"
    | "code";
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
  // ML Power Optimizer & Top Server extensions
  equippedLoadout?: PlayerLoadout;
  targetBossId?: string;
  characterName?: string;
  serverTag?: string;
}

export interface PlayerLoadout {
  techniques: string[];
  arcana: string[];
  mainFantomonId?: string;
}

export interface TopServerProfile {
  id: string;
  characterName: string;
  serverTag: string;
  classBranch: ClassBranchSlug;
  spendTier: SpendTier;
  tier: TierId;
  level: number;
  serverDay: number;
  combatPower: number;
  stats: PowerAuditInput;
  loadout: PlayerLoadout;
  effectiveDpsScore: number;
  cpEfficiencyScore: number;
  isSeed?: boolean;
  updatedAt: string;
}

export interface RadarAxisScore {
  id: string;
  labelVi: string;
  playerPercentile: number;
  topCohortPercentile: number;
  targetPlayerPercentile?: number;
  rawPlayerValue: string;
  rawBenchmarkValue: string;
}

export interface MarginalStatGradient {
  statKey: string;
  labelVi: string;
  deltaUnitLabel: string;
  dpsGainPct: number;
  recommendationVi: string;
}

export interface BossEvaluationResult {
  boss: BossBenchmark;
  effectiveDps: number;
  survivabilityEhp: number;
  effectiveBlockOrHitPct: number;
  elementMultiplier: number;
  loadoutSynergyMultiplier: number;
  loadoutSynergyScore: number;
  killReadinessVerdict: "solo_carry" | "ready" | "borderline" | "undergeared";
  killReadinessLabelVi: string;
  atkVsMasteryVerdict: "mastery_favored" | "balanced" | "atk_favored";
  atkVsMasterySummaryVi: string;
  marginalGradients: MarginalStatGradient[];
}

export interface OneVsOneDiffReport {
  targetProfile: TopServerProfile;
  dpsRatioPct: number;
  statDeltas: Array<{
    labelVi: string;
    playerDisplay: string;
    targetDisplay: string;
    gapSummaryVi: string;
  }>;
  missingSkillsVi: string[];
  fantomonComparisonVi: string;
}

export interface TopServerEvaluationResult {
  cohortSize: number;
  overallPercentile: number;
  peerPercentile: number;
  rankTierLabelVi: string;
  cpEfficiencyScore: number;
  fakeCpRatioPct: number;
  fakeCpDiagnosisVi: string[];
  radarAxes: RadarAxisScore[];
  nearestNeighbors: Array<{
    profile: TopServerProfile;
    similarityPct: number;
  }>;
  oneVsOneDiff?: OneVsOneDiffReport;
}

export interface CounterfactualUpgrade {
  id: string;
  titleVi: string;
  category:
    | "stat_swap"
    | "skill_combo"
    | "fantomon"
    | "relic_companion"
    | "food_gem";
  projectedDpsGainPct: number;
  projectedPercentileJump: number;
  concreteActionVi: string;
}

export interface MlPowerOptimizationReport {
  bossEvaluation: BossEvaluationResult;
  topServerEvaluation: TopServerEvaluationResult;
  counterfactualUpgrades: CounterfactualUpgrade[];
  executionMs: number;
}

export interface OutlierValidationResult {
  valid: boolean;
  errorsVi: string[];
  mahalanobisDistance: number;
  computedEffectiveDps: number;
  computedCpEfficiency: number;
}

export interface PrimostarMaterialStock {
  rawOre?: number;
  refinedStone?: number;
  rolla?: number;
  battleEssence?: number;
  timeSand?: number;
}

export interface PrimostarMaterialDeficitItem {
  materialKey: keyof PrimostarMaterialStock;
  labelVi: string;
  required: number;
  current: number;
  deficit: number;
}

export interface PrimostarCalcInput {
  season: "S1" | "S2";
  spendTier?: SpendTier;
  currentStars: number;
  targetStars?: number;
  avgGearLevel: number;
  avgSkillLevel: number;
  avgRelicLevel: number;
  daysRemaining: number;
  dailyStamina: number;
  currentMaterials?: PrimostarMaterialStock;
}

export interface PrimostarCalcResult {
  recommendedMilestone: AstralPactMilestone;
  targetStars: number;
  starCostPerUnit: number;
  s1OverpushWarningVi?: string;
  pointsNeeded: number;
  materialDeficits: PrimostarMaterialDeficitItem[];
  sandStaminaPct: number;
  ironStaminaPct: number;
  estimatedDaysNeeded: number;
  withinSeasonFeasible: boolean;
  adviceVi: string;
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
