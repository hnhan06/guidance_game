import { getEncyclopediaEntry, type CatalogSkillItem } from "@/database/catalog";
import { CLASS_BRANCHES } from "@/database/classes";
import { FANTOMONS } from "@/database/fantomons";
import {
  BOSS_BENCHMARKS,
  getElementCounterMultiplier,
  getTargetBaseMasteryByLevel,
  KNIGHT_ACTIVE_SHIELD_BLOCK_BONUS_PCT,
} from "@/database/mechanics";
import { LC_BENCHMARKS } from "@/database/roadmap";
import { SEED_TOP_SERVER_PROFILES } from "@/database/top-server-seed";
import type {
  BossBenchmark,
  BossEvaluationResult,
  ClassBranchSlug,
  CounterfactualUpgrade,
  ElementType,
  MarginalStatGradient,
  MlPowerOptimizationReport,
  OneVsOneDiffReport,
  PlayerLoadout,
  PowerAuditInput,
  RadarAxisScore,
  TierId,
  TopServerEvaluationResult,
  TopServerProfile,
} from "@/database/types";

function safeFinite(val: number | undefined, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function safeNonNeg(val: number | undefined, fallback = 0): number {
  return Math.max(0, safeFinite(val, fallback));
}

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

function roundTo(val: number, decimals = 1): number {
  if (!Number.isFinite(val)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function detectTierFromLevel(level: number): TierId {
  const lv = safeNonNeg(level, 1);
  if (lv >= 106) return "T4";
  if (lv >= 82) return "T3";
  if (lv >= 44) return "T2";
  return "T1";
}

export function estimateExpectedLcForLevel(level: number): number {
  const safeLevel = Math.max(1, safeFinite(level, 1));
  if (safeLevel < 44) {
    return Math.round((safeLevel / 44) * 120_000);
  }
  const first = LC_BENCHMARKS[0];
  const last = LC_BENCHMARKS[LC_BENCHMARKS.length - 1];
  if (safeLevel <= first.minLevel) {
    const t = (safeLevel - 44) / Math.max(1, first.minLevel - 44);
    return Math.round(120_000 + t * (first.targetLc - 120_000));
  }
  if (safeLevel >= last.minLevel) {
    return Math.round(last.targetLc + (safeLevel - last.minLevel) * 115_000);
  }
  for (let i = 0; i < LC_BENCHMARKS.length - 1; i++) {
    const a = LC_BENCHMARKS[i];
    const b = LC_BENCHMARKS[i + 1];
    if (safeLevel >= a.minLevel && safeLevel <= b.minLevel) {
      const t = (safeLevel - a.minLevel) / Math.max(1, b.minLevel - a.minLevel);
      return Math.round(a.targetLc + t * (b.targetLc - a.targetLc));
    }
  }
  return first.targetLc;
}

export function estimateExpectedAtkForLevel(level: number, combatPower?: number): number {
  const safeLv = Math.max(1, safeFinite(level, 1));
  const refCp =
    combatPower !== undefined && Number.isFinite(combatPower) && combatPower > 0
      ? combatPower
      : estimateExpectedLcForLevel(safeLv);
  return Math.max(100, Math.round(Math.pow(Math.max(1000, refCp), 0.72) * 1.04 + safeLv * 85));
}

export interface NormalizedCombatState {
  level: number;
  combatPower: number;
  serverDay: number;
  classBranch: ClassBranchSlug;
  atk: number;
  def: number;
  hp: number;
  spd: number;
  critRatePct: number;
  critDmgPct: number;
  accuracyPct: number;
  blockRatePct: number;
  masteryFlat: number;
  harmonyMain: number;
  harmonyTotal: number;
  harmonyMaxShare: number;
  buffDmgPct: number;
  monsterDmgPct: number;
  dmgResPct: number;
  monsterDmgResPct: number;
  healBuffPct: number;
  elemResFlat: number;
  physResFlat: number;
  loadout: PlayerLoadout;
}

export function estimateFallbackCombatStats(input: PowerAuditInput): NormalizedCombatState {
  const rawLv = safeFinite(input.level, 0);
  const safeLv = Math.max(1, rawLv);
  const combatPower = safeNonNeg(input.combatPower, 0);
  const serverDay = safeNonNeg(input.serverDay, 1);
  const classBranch = input.classBranch ?? "sorcerer";
  const isKnight = classBranch === "knight";
  const isDuelist = classBranch === "duelist";

  const baselineAtk =
    combatPower > 0
      ? Math.round(estimateExpectedAtkForLevel(safeLv, combatPower) * (isKnight ? 0.74 : 1.0))
      : rawLv <= 0
        ? 0
        : Math.round(safeLv * 95 * (isKnight ? 0.74 : 1.0));

  const atk =
    input.atkFlat !== undefined ? safeNonNeg(input.atkFlat) : baselineAtk;
  const def =
    input.defFlat !== undefined
      ? safeNonNeg(input.defFlat)
      : Math.round(baselineAtk * (isKnight ? 1.05 : 0.48));
  const hp =
    input.hpFlat !== undefined
      ? safeNonNeg(input.hpFlat)
      : Math.round(baselineAtk * (isKnight ? 21 : 12.5));

  const spd = safeNonNeg(input.playerSpd, 0);
  const critRatePct = safeNonNeg(input.critRatePct, 0);
  const critDmgPct =
    input.critDmgPct !== undefined ? safeNonNeg(input.critDmgPct) : 50;
  const accuracyPct = safeNonNeg(input.accuracyPct, 0);
  const blockRatePct = safeNonNeg(input.blockRatePct, 0);

  let masteryFlat = 0;
  if (isDuelist || isKnight) {
    if (input.physicalMasteryFlat !== undefined) {
      masteryFlat = safeNonNeg(input.physicalMasteryFlat);
    } else if (input.elementalMasteryFlat !== undefined) {
      masteryFlat = safeNonNeg(input.elementalMasteryFlat);
    } else if (safeNonNeg(input.elementalMasteryPct) > 0) {
      masteryFlat = Math.round(
        (safeNonNeg(input.elementalMasteryPct) / 100) * getTargetBaseMasteryByLevel(safeLv)
      );
    }
  } else {
    if (input.elementalMasteryFlat !== undefined) {
      masteryFlat = safeNonNeg(input.elementalMasteryFlat);
    } else if (safeNonNeg(input.elementalMasteryPct) > 0) {
      masteryFlat = Math.round(
        (safeNonNeg(input.elementalMasteryPct) / 100) * getTargetBaseMasteryByLevel(safeLv)
      );
    }
  }

  const hLight = safeNonNeg(input.harmonyLight);
  const hDark = safeNonNeg(input.harmonyDark);
  const hFire = safeNonNeg(input.harmonyFire);
  const hWater = safeNonNeg(input.harmonyWater);
  const hWind = safeNonNeg(input.harmonyWind);
  const harmonies = [hLight, hDark, hFire, hWater, hWind];
  const harmonyTotal = harmonies.reduce((a, b) => a + b, 0);
  const harmonyMax = Math.max(...harmonies);
  const harmonyMaxShare = harmonyTotal > 0 ? harmonyMax / harmonyTotal : 1;

  let harmonyMain = harmonyMax;
  if (classBranch === "sorcerer" && input.harmonyLight !== undefined) {
    harmonyMain = hLight;
  } else if (classBranch === "sage" && input.harmonyDark !== undefined) {
    harmonyMain = hDark;
  } else if (classBranch === "duelist" && input.harmonyFire !== undefined) {
    harmonyMain = hFire;
  }

  return {
    level: rawLv <= 0 ? 0 : Math.floor(rawLv),
    combatPower,
    serverDay,
    classBranch,
    atk,
    def,
    hp,
    spd,
    critRatePct,
    critDmgPct,
    accuracyPct,
    blockRatePct,
    masteryFlat,
    harmonyMain,
    harmonyTotal,
    harmonyMaxShare,
    buffDmgPct: safeNonNeg(input.buffDmgPct, 0),
    monsterDmgPct: safeNonNeg(input.monsterDmgPct, 0),
    dmgResPct: safeNonNeg(input.dmgResPct, 0),
    monsterDmgResPct: safeNonNeg(input.monsterDmgResPct, 0),
    healBuffPct: safeNonNeg(input.healBuffPct, 0),
    elemResFlat: safeNonNeg(input.elementalResFlat, 0),
    physResFlat: safeNonNeg(input.physicalResFlat, 0),
    loadout: input.equippedLoadout ?? { techniques: [], arcana: [] },
  };
}

function selectTargetBoss(input: PowerAuditInput, bossId?: string): BossBenchmark {
  const requested = bossId ?? input.targetBossId;
  if (requested) {
    const match = BOSS_BENCHMARKS.find(
      (b) => b.id === requested || b.slug === requested
    );
    if (match) return match;
  }
  const lv = safeNonNeg(input.level, 1);
  if (lv >= 114) {
    return BOSS_BENCHMARKS.find((b) => b.id === "holy-beast-transcendent") ?? BOSS_BENCHMARKS[0];
  }
  if (lv >= 103) {
    return BOSS_BENCHMARKS.find((b) => b.id === "orochi-heroic-3") ?? BOSS_BENCHMARKS[0];
  }
  if (lv >= 95) {
    return BOSS_BENCHMARKS.find((b) => b.id === "flamoenix-heroic-3") ?? BOSS_BENCHMARKS[0];
  }
  return BOSS_BENCHMARKS[0]; // griffin
}

interface ResolvedLoadoutAnalysis {
  techniques: CatalogSkillItem[];
  arcana: CatalogSkillItem[];
  fantomonId?: string;
  hasKnightShieldSkill: boolean;
  hasNyxarchon: boolean;
  hasPandarial: boolean;
  hasAegiswing: boolean;
  hasPrismora: boolean;
  hasArmorBreakSkill: boolean;
  elementMultiplier: number;
  loadoutSynergyMultiplier: number;
  loadoutSynergyScore: number;
}

function analyzeLoadout(
  state: NormalizedCombatState,
  rawInput: PowerAuditInput,
  boss: BossBenchmark
): ResolvedLoadoutAnalysis {
  const resolvedTechniques: CatalogSkillItem[] = [];
  for (const slug of state.loadout.techniques.slice(0, 4)) {
    const entry = getEncyclopediaEntry("skills", slug);
    if (entry && entry.category === "skills") {
      resolvedTechniques.push(entry.data as CatalogSkillItem);
    }
  }

  const resolvedArcana: CatalogSkillItem[] = [];
  for (const slug of state.loadout.arcana.slice(0, 4)) {
    const entry = getEncyclopediaEntry("skills", slug);
    if (entry && entry.category === "skills") {
      resolvedArcana.push(entry.data as CatalogSkillItem);
    }
  }

  const rawPetKey = (
    state.loadout.mainFantomonId ??
    rawInput.fantomonTeamNote ??
    ""
  )
    .trim()
    .toLowerCase();
  const matchedPet = rawPetKey
    ? FANTOMONS.find(
        (f) =>
          f.id === rawPetKey ||
          f.slug === rawPetKey ||
          rawPetKey.includes(f.id)
      )
    : undefined;

  const skillsNoteLower = (rawInput.equippedSkillsNote ?? "").toLowerCase();
  const techSlugs = new Set(resolvedTechniques.map((s) => s.slug));
  const arcanaSlugs = new Set(resolvedArcana.map((s) => s.slug));

  const hasKnightShieldSkill =
    state.classBranch === "knight" &&
    (techSlugs.has("khien-linh-quang-ho-10024") ||
      techSlugs.has("vong-bao-ho-10046") ||
      skillsNoteLower.includes("khiên linh quang hồ") ||
      skillsNoteLower.includes("vòng bảo hộ"));

  const hasArmorBreakSkill =
    techSlugs.has("nhay-chem-10015") ||
    arcanaSlugs.has("dot-kich-pha-giap-10568");

  const hasNyxarchon = matchedPet?.id === "nyxarchon";
  const hasPandarial = matchedPet?.id === "pandarial";
  const hasAegiswing = matchedPet?.id === "aegiswing";
  const hasPrismora = matchedPet?.id === "prismora";

  // Elemental counter multiplier
  const branchDefaultElement: ElementType =
    CLASS_BRANCHES.find((c) => c.slug === state.classBranch)?.element ?? "light";

  let elementMultiplier = getElementCounterMultiplier(
    branchDefaultElement,
    boss.elementBody
  );
  if (resolvedTechniques.length > 0) {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const tech of resolvedTechniques) {
      const w = Math.max(1, tech.hitCountEst);
      weightedSum += w * getElementCounterMultiplier(tech.element, boss.elementBody);
      totalWeight += w;
    }
    if (totalWeight > 0) {
      elementMultiplier = roundTo(weightedSum / totalWeight, 3);
    }
  }

  // Synergy multiplier & 0..100 score
  const hasAnyLoadout =
    resolvedTechniques.length > 0 ||
    resolvedArcana.length > 0 ||
    Boolean(matchedPet);

  if (!hasAnyLoadout) {
    return {
      techniques: [],
      arcana: [],
      fantomonId: undefined,
      hasKnightShieldSkill,
      hasNyxarchon: false,
      hasPandarial: false,
      hasAegiswing: false,
      hasPrismora: false,
      hasArmorBreakSkill: false,
      elementMultiplier,
      loadoutSynergyMultiplier: 1.0,
      loadoutSynergyScore: 45,
    };
  }

  let mult = 1.0;
  let score = 28;

  for (const tech of resolvedTechniques) {
    if (tech.classBranch === state.classBranch) {
      mult += 0.025;
      score += 6;
    } else {
      score += 2;
    }
    if (boss.hitboxTiles[0] >= 4 && tech.hitCountEst >= 3) {
      mult += 0.035;
      score += 3;
    } else if (boss.hitboxTiles[0] === 1 && tech.hitCountEst <= 2) {
      mult += 0.025;
      score += 2;
    }
  }

  for (const arc of resolvedArcana) {
    if (arc.classBranch === state.classBranch) {
      mult += 0.025;
      score += 5;
    } else {
      score += 2;
    }
  }

  // Class signature meta combos
  if (state.classBranch === "sorcerer") {
    if (techSlugs.has("sam-set-than-10037")) {
      mult += 0.08;
      score += 8;
    }
    if (arcanaSlugs.has("bi-thuat-sam-set-10502")) {
      mult += 0.07;
      score += 6;
    }
    if (arcanaSlugs.has("tung-niem-nhanh-10604")) {
      mult += 0.06;
      score += 6;
    }
    if (boss.kind !== "pvp_benchmark" && arcanaSlugs.has("ao-anh-hu-khong-10556")) {
      mult -= 0.04;
      score -= 5;
    }
  } else if (state.classBranch === "sage") {
    const hasLink = techSlugs.has("hinh-nhan-ket-noi-10097");
    const hasTerm = techSlugs.has("bong-toi-ket-thuc-10078");
    const hasErosion = arcanaSlugs.has("an-mon-bong-toi-10565");
    if (hasLink && hasTerm) {
      mult += 0.14;
      score += 12;
    }
    if (hasErosion) {
      mult += 0.07;
      score += 6;
    }
  } else if (state.classBranch === "duelist") {
    if (arcanaSlugs.has("luoi-dao-phan-quyet-10574")) {
      mult += 0.13;
      score += 11;
    }
    if (techSlugs.has("lien-tram-su-tu-10011") || techSlugs.has("y-chi-bung-chay-10051")) {
      mult += 0.07;
      score += 7;
    }
  } else if (state.classBranch === "knight") {
    if (hasKnightShieldSkill) {
      mult += 0.09;
      score += 10;
    }
    if (arcanaSlugs.has("phan-xa-vector-10541")) {
      mult += 0.12;
      score += 10;
    }
  }

  // Fantomon synergy
  if (matchedPet) {
    if (hasNyxarchon) {
      mult += 0.07;
      score += 18;
    } else if (hasPandarial) {
      mult += 0.11;
      score += 18;
    } else if (hasPrismora) {
      mult += state.classBranch === "sorcerer" || state.classBranch === "sage" ? 0.1 : 0.05;
      score += 16;
    } else if (hasAegiswing) {
      mult += state.classBranch === "knight" ? 0.1 : 0.05;
      score += state.classBranch === "knight" ? 19 : 14;
    } else if (matchedPet.gameRarity === "SSR") {
      const fits = matchedPet.bestFor.includes(state.classBranch);
      mult += fits ? 0.05 : 0.025;
      score += fits ? 10 : 6;
    } else {
      mult += 0.02;
      score += 4;
    }
  }

  return {
    techniques: resolvedTechniques,
    arcana: resolvedArcana,
    fantomonId: matchedPet?.id,
    hasKnightShieldSkill,
    hasNyxarchon,
    hasPandarial,
    hasAegiswing,
    hasPrismora,
    hasArmorBreakSkill,
    elementMultiplier,
    loadoutSynergyMultiplier: roundTo(Math.max(0.75, mult), 4),
    loadoutSynergyScore: clamp(Math.round(score), 0, 100),
  };
}

function computeRawPhysicsDps(
  state: NormalizedCombatState,
  boss: BossBenchmark,
  loadoutInfo: ResolvedLoadoutAnalysis
): number {
  if (state.atk <= 0) return 0;

  let effectiveBossDef = Math.max(0, boss.def);
  if (loadoutInfo.hasNyxarchon) {
    effectiveBossDef *= 0.7;
  }
  if (loadoutInfo.hasArmorBreakSkill) {
    effectiveBossDef *= 0.88;
  }

  const denom = Math.max(1, state.atk + effectiveBossDef);
  const atkTerm = (state.atk * state.atk) / denom;

  const baseH = Math.max(1, boss.baseHarmony);
  const baseM = Math.max(1, boss.baseMastery);
  const masteryHarmonyMult = 1 + state.harmonyMain / baseH + state.masteryFlat / baseM;

  const pBlock = clamp((boss.blockPct - state.accuracyPct) / 100, 0, 1);
  const pCrit = clamp((state.critRatePct - boss.critResPct) / 100, 0, 1);
  const critDmgBonus = state.critDmgPct / 100;
  const expectedBlockCritMult =
    pBlock * 0.5 + (1 - pBlock) * (1 + pCrit * critDmgBonus);

  const monsterBonus = boss.kind === "pvp_benchmark" ? 0 : state.monsterDmgPct;
  const buffMult = 1 + (state.buffDmgPct + monsterBonus) / 100;

  const refSpd = Math.max(4000, boss.spd * 1.35);
  const tempoMult =
    state.spd <= 0 ? 1.0 : 1 + 0.32 * (state.spd / (state.spd + refSpd));

  const rawDps =
    atkTerm *
    masteryHarmonyMult *
    loadoutInfo.elementMultiplier *
    expectedBlockCritMult *
    buffMult *
    tempoMult *
    loadoutInfo.loadoutSynergyMultiplier;

  return Number.isFinite(rawDps) && rawDps > 0 ? rawDps : 0;
}

function computeSurvivabilityEhp(
  state: NormalizedCombatState,
  boss: BossBenchmark,
  effectiveKnightBlockPct: number,
  loadoutInfo: ResolvedLoadoutAnalysis
): number {
  if (state.hp <= 0) return 0;

  const armorFactor = 1 + state.def / Math.max(1, boss.atk * 1.15);
  const monsterRes = boss.kind === "pvp_benchmark" ? 0 : state.monsterDmgResPct;
  const resPct = clamp((state.dmgResPct + monsterRes) / 100, 0, 0.72);
  const resPctFactor = 1 / Math.max(0.25, 1 - resPct);
  const flatResFactor =
    1 + (state.elemResFlat + state.physResFlat) / Math.max(2000, boss.recommendedLevel * 120);

  const bossAccPct = boss.kind === "pvp_benchmark" ? 32 : 0;
  const playerBlockProb =
    state.classBranch === "knight"
      ? clamp(effectiveKnightBlockPct / 100, 0, 1)
      : clamp((state.blockRatePct - bossAccPct) / 100, 0, 1);

  const expectedIncomingMult =
    playerBlockProb * 0.5 + (1 - playerBlockProb) * 1.18;
  const blockMitigationFactor = 1.18 / Math.max(0.4, expectedIncomingMult);
  const petShieldFactor = loadoutInfo.hasAegiswing ? 1.28 : 1.0;

  const ehp =
    state.hp *
    armorFactor *
    resPctFactor *
    flatResFactor *
    blockMitigationFactor *
    petShieldFactor;

  return Number.isFinite(ehp) ? Math.round(Math.max(0, ehp)) : 0;
}

export function evaluateVsBoss(
  input: PowerAuditInput,
  bossId?: string
): BossEvaluationResult {
  const boss = selectTargetBoss(input, bossId);
  const state = estimateFallbackCombatStats(input);
  const loadoutInfo = analyzeLoadout(state, input, boss);

  const bossAccPct = boss.kind === "pvp_benchmark" ? 32 : 0;
  const knightShieldBonus = loadoutInfo.hasKnightShieldSkill
    ? KNIGHT_ACTIVE_SHIELD_BLOCK_BONUS_PCT
    : 0;
  const effectiveKnightBlockPct = clamp(
    state.blockRatePct + knightShieldBonus - bossAccPct,
    0,
    100
  );

  const unblockedHitPct = clamp(
    100 - Math.max(0, boss.blockPct - state.accuracyPct),
    0,
    100
  );

  const effectiveBlockOrHitPct = roundTo(
    state.classBranch === "knight" ? effectiveKnightBlockPct : unblockedHitPct,
    1
  );

  const baseDps = computeRawPhysicsDps(state, boss, loadoutInfo);
  const effectiveDps = Math.round(baseDps);
  const survivabilityEhp = computeSurvivabilityEhp(
    state,
    boss,
    effectiveKnightBlockPct,
    loadoutInfo
  );

  // 7 standardized finite-difference marginal stat gradients
  const gradientSpecs: Array<{
    statKey: string;
    labelVi: string;
    deltaUnitLabel: string;
    applyDelta: (s: NormalizedCombatState) => NormalizedCombatState;
    tipFn: (gainPct: number) => string;
  }> = [
    {
      statKey: "atkFlat",
      labelVi: "Tấn Công (ATK)",
      deltaUnitLabel: "+1.000 ATK",
      applyDelta: (s) => ({ ...s, atk: s.atk + 1000 }),
      tipFn: (g) =>
        `Tăng +${g}% DPS từ hệ số bậc hai ATK²/(ATK+DEF) trước DEF ${boss.def.toLocaleString("vi-VN")} của ${boss.nameVi}.`,
    },
    {
      statKey: "masteryFlat",
      labelVi:
        state.classBranch === "duelist" || state.classBranch === "knight"
          ? "Tinh Thông Vật Lý"
          : "Tinh Thông Nguyên Tố",
      deltaUnitLabel: "+1.000 Tinh Thông",
      applyDelta: (s) => ({ ...s, masteryFlat: s.masteryFlat + 1000 }),
      tipFn: (g) =>
        `Tăng +${g}% DPS trên ngưỡng BaseMastery ${boss.baseMastery.toLocaleString("vi-VN")} của ${boss.nameVi}.`,
    },
    {
      statKey: "critRatePct",
      labelVi: "Tỷ Lệ Chí Mạng",
      deltaUnitLabel: "+5% Tỷ lệ CM",
      applyDelta: (s) => ({ ...s, critRatePct: s.critRatePct + 5 }),
      tipFn: (g) =>
        g <= 0.05
          ? "Đã chạm trần Bạo Kích thực chiến trước Boss này — ưu tiên ST Chí Mạng hoặc ATK."
          : `Tăng +${g}% DPS kỳ vọng (sau khi trừ ${boss.critResPct}% Kháng CM của mục tiêu).`,
    },
    {
      statKey: "critDmgPct",
      labelVi: "Sát Thương Chí Mạng",
      deltaUnitLabel: "+15% ST Chí Mạng",
      applyDelta: (s) => ({ ...s, critDmgPct: s.critDmgPct + 15 }),
      tipFn: (g) =>
        `Tăng +${g}% DPS nhân trực tiếp theo xác suất nổ Bạo Kích không bị Chặn.`,
    },
    {
      statKey: "accuracyPct",
      labelVi: "Chính Xác",
      deltaUnitLabel: "+5% Chính Xác",
      applyDelta: (s) => ({ ...s, accuracyPct: s.accuracyPct + 5 }),
      tipFn: (g) =>
        g <= 0.01
          ? `Chính Xác đã vượt ${boss.blockPct}% Chặn của ${boss.nameVi} — không cần bồi thêm Chính Xác.`
          : `Tăng +${g}% DPS nhờ xuyên Chặn Boss (tránh mất 50% ST & mất toàn bộ Chí Mạng).`,
    },
    {
      statKey: "harmonyMain",
      labelVi: "Hòa Hợp Hệ Chính",
      deltaUnitLabel: "+500 Hòa Hợp",
      applyDelta: (s) => ({ ...s, harmonyMain: s.harmonyMain + 500 }),
      tipFn: (g) =>
        `Tăng +${g}% DPS qua mẫu số BaseHarmony chuẩn ${boss.baseHarmony.toLocaleString("vi-VN")} (không bị pha loãng ở Thánh Thú).`,
    },
    {
      statKey: "playerSpd",
      labelVi: "Tốc Độ (SPD)",
      deltaUnitLabel: "+1.000 SPD",
      applyDelta: (s) => ({ ...s, spd: s.spd + 1000 }),
      tipFn: (g) =>
        `Chỉ tăng +${g}% DPS nhịp hành động — giữ 1,1x–1,9x SPD Boss (${boss.spd.toLocaleString("vi-VN")}) để tránh phình LC ảo.`,
    },
  ];

  const marginalGradients: MarginalStatGradient[] = gradientSpecs.map((spec) => {
    const nextDps = computeRawPhysicsDps(
      spec.applyDelta(state),
      boss,
      loadoutInfo
    );
    const rawPct =
      baseDps > 0 ? ((nextDps - baseDps) / baseDps) * 100 : 0;
    const dpsGainPct = roundTo(Math.max(0, rawPct), 2);
    return {
      statKey: spec.statKey,
      labelVi: spec.labelVi,
      deltaUnitLabel: spec.deltaUnitLabel,
      dpsGainPct,
      recommendationVi: spec.tipFn(dpsGainPct),
    };
  });

  const atkGain =
    marginalGradients.find((g) => g.statKey === "atkFlat")?.dpsGainPct ?? 0;
  const masteryGain =
    marginalGradients.find((g) => g.statKey === "masteryFlat")?.dpsGainPct ?? 0;

  let atkVsMasteryVerdict: "mastery_favored" | "balanced" | "atk_favored" =
    "balanced";
  let atkVsMasterySummaryVi = `Trước ${boss.nameVi} (BaseMastery ${boss.baseMastery.toLocaleString("vi-VN")}), hiệu suất biên giữa +1.000 ATK (+${atkGain}%) và +1.000 Tinh Thông (+${masteryGain}%) đang cân bằng.`;

  if (masteryGain > atkGain * 1.12) {
    atkVsMasteryVerdict = "mastery_favored";
    atkVsMasterySummaryVi = `Trước ${boss.nameVi} (BaseMastery ${boss.baseMastery.toLocaleString("vi-VN")}), +1.000 Tinh Thông (+${masteryGain}% DPS) sinh lời vượt trội +1.000 ATK (+${atkGain}% DPS) — giữ dòng nền Tinh Thông trên Vũ Khí, Vũ Khí Phụ & Giày.`;
  } else if (atkGain > masteryGain * 1.12) {
    atkVsMasteryVerdict = "atk_favored";
    atkVsMasterySummaryVi = `Điểm đảo chiều Thánh Thú trên ${boss.nameVi} (BaseMastery ${boss.baseMastery.toLocaleString("vi-VN")}, DEF ${boss.def.toLocaleString("vi-VN")}): +1.000 ATK (+${atkGain}% DPS) vượt qua +1.000 Tinh Thông (+${masteryGain}% DPS) — ưu tiên tráo sang Tấn Công %, Chí Mạng & Hòa Hợp khắc hệ!`;
  }

  // Kill readiness verdict
  const benchmarkDps = Math.max(1, boss.atk * 7.2);
  const readinessRatio =
    state.classBranch === "knight"
      ? 0.5 * (baseDps / (benchmarkDps * 0.52)) +
        0.5 * (survivabilityEhp / Math.max(1, boss.atk * 55))
      : baseDps / benchmarkDps;

  let killReadinessVerdict:
    | "solo_carry"
    | "ready"
    | "borderline"
    | "undergeared" = "undergeared";
  let killReadinessLabelVi = "Chưa đủ ngưỡng — cần nâng chỉ số thực chiến";

  if (readinessRatio >= 1.45) {
    killReadinessVerdict = "solo_carry";
    killReadinessLabelVi = "Gánh đơn áp đảo (Solo Carry)";
  } else if (readinessRatio >= 0.95) {
    killReadinessVerdict = "ready";
    killReadinessLabelVi = "Đạt chuẩn chinh phục Boss";
  } else if (readinessRatio >= 0.62) {
    killReadinessVerdict = "borderline";
    killReadinessLabelVi = "Sát ngưỡng qua ải (kết hợp Thức Ăn / Tổ Đội)";
  }

  return {
    boss,
    effectiveDps,
    survivabilityEhp,
    effectiveBlockOrHitPct,
    elementMultiplier: loadoutInfo.elementMultiplier,
    loadoutSynergyMultiplier: loadoutInfo.loadoutSynergyMultiplier,
    loadoutSynergyScore: loadoutInfo.loadoutSynergyScore,
    killReadinessVerdict,
    killReadinessLabelVi,
    atkVsMasteryVerdict,
    atkVsMasterySummaryVi,
    marginalGradients,
  };
}

/**
 * Unified combat output score across DPS and Tank roles at the player's own tier boss,
 * used by Ridge Regression Fake-CP detection and Outlier Gate.
 */
export function computeUnifiedEffectivePower(input: PowerAuditInput): number {
  const tier = detectTierFromLevel(input.level);
  const refBossId =
    tier === "T4"
      ? "orochi-heroic-3"
      : tier === "T3"
        ? "griffin"
        : "griffin";
  const evalRes = evaluateVsBoss(input, refBossId);
  if (input.classBranch === "knight") {
    return Math.max(0, evalRes.effectiveDps * 0.55 + evalRes.survivabilityEhp * 0.038);
  }
  return Math.max(0, evalRes.effectiveDps + evalRes.survivabilityEhp * 0.004);
}

// ==================== CLOSED-FORM RIDGE REGRESSION & PERCENTILES ====================

function solveLinearSystem4x4(A: number[][], b: number[]): number[] {
  const n = 4;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      const candidate = Math.abs(M[row][col]);
      if (candidate > maxAbs) {
        maxAbs = candidate;
        pivotRow = row;
      }
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    if (Math.abs(M[col][col]) < 1e-12) {
      M[col][col] = 1e-6;
    }
    const pivot = M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      for (let j = col; j <= n; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
}

function fitRidgeRegression(
  rows: Array<{ x: [number, number, number, number]; y: number }>,
  lambda = 0.1
): [number, number, number, number] {
  const XtX = [
    [lambda, 0, 0, 0],
    [0, lambda, 0, 0],
    [0, 0, lambda, 0],
    [0, 0, 0, lambda],
  ];
  const Xty = [0, 0, 0, 0];

  for (const row of rows) {
    for (let i = 0; i < 4; i++) {
      Xty[i] += row.x[i] * row.y;
      for (let j = 0; j < 4; j++) {
        XtX[i][j] += row.x[i] * row.x[j];
      }
    }
  }

  const w = solveLinearSystem4x4(XtX, Xty);
  return [w[0], w[1], w[2], w[3]];
}

function erfApprox(x: number): number {
  if (!Number.isFinite(x)) return 0;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t -
      0.284496736) *
      t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erfApprox(z / Math.SQRT2));
}

function gaussianSmoothedPercentile(value: number, sample: number[]): number {
  const safeVal = safeFinite(value, 0);
  const cleanSample = sample.filter((v) => Number.isFinite(v));
  if (cleanSample.length === 0) {
    return safeVal > 0 ? 50 : 0;
  }

  const n = cleanSample.length;
  const mean = cleanSample.reduce((a, b) => a + b, 0) / n;
  const variance =
    cleanSample.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / n;
  const std = Math.sqrt(Math.max(0, variance));
  const bandwidth = Math.max(
    1e-4,
    1.06 * std * Math.pow(n, -0.2),
    Math.abs(mean) * 0.12 + 0.5
  );

  let cdfSum = 0;
  for (const s of cleanSample) {
    cdfSum += normalCdf((safeVal - s) / bandwidth);
  }

  const pct = (cdfSum / n) * 100;
  return clamp(roundTo(pct, 1), 0, 99.9);
}

interface SixAxisRawMetrics {
  effectiveDps: number;
  critAccScore: number;
  statBalanceScore: number;
  survivabilityEhp: number;
  turnTempoScore: number;
  metaSynergyScore: number;
}

function extractSixAxisMetrics(input: PowerAuditInput): SixAxisRawMetrics {
  const state = estimateFallbackCombatStats(input);
  const bossEval = evaluateVsBoss(input);
  const boss = bossEval.boss;

  const unblockedProb = clamp(
    1 - Math.max(0, boss.blockPct - state.accuracyPct) / 100,
    0,
    1
  );
  const critProb = clamp((state.critRatePct - boss.critResPct) / 100, 0, 1);
  const critAccScore =
    state.classBranch === "knight"
      ? bossEval.effectiveBlockOrHitPct
      : roundTo(unblockedProb * (1 + critProb * (state.critDmgPct / 100)) * 40, 2);

  const atkGrad =
    bossEval.marginalGradients.find((g) => g.statKey === "atkFlat")
      ?.dpsGainPct ?? 0;
  const masteryGrad =
    bossEval.marginalGradients.find((g) => g.statKey === "masteryFlat")
      ?.dpsGainPct ?? 0;
  const maxGrad = Math.max(0.01, atkGrad, masteryGrad);
  const ratioBalance = 1 - Math.abs(atkGrad - masteryGrad) / (maxGrad * 1.6);
  const harmonyFocusBonus = state.harmonyMaxShare >= 0.45 ? 18 : 0;
  const statBalanceScore =
    state.atk <= 0 && state.masteryFlat <= 0
      ? 0
      : clamp(roundTo(ratioBalance * 82 + harmonyFocusBonus, 1), 5, 100);

  const spdRatio = boss.spd > 0 ? state.spd / boss.spd : 0;
  let spdZoneScore = 40;
  if (state.spd <= 0) {
    spdZoneScore = 0;
  } else if (spdRatio >= 1.1 && spdRatio <= 1.95) {
    spdZoneScore = 92;
  } else if (spdRatio > 1.95 && spdRatio <= 2.4) {
    spdZoneScore = 76;
  } else if (spdRatio > 2.4) {
    spdZoneScore = 58; // Over-invested SPD penalty
  } else {
    spdZoneScore = clamp(Math.round(spdRatio * 75), 10, 78);
  }
  const pandarialBonus =
    state.loadout.mainFantomonId === "pandarial" ? 8 : 0;
  const turnTempoScore = clamp(spdZoneScore + pandarialBonus, 0, 100);

  return {
    effectiveDps: bossEval.effectiveDps,
    critAccScore,
    statBalanceScore,
    survivabilityEhp: bossEval.survivabilityEhp,
    turnTempoScore,
    metaSynergyScore: bossEval.loadoutSynergyScore,
  };
}

function quantile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const pos = clamp(q, 0, 1) * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]);
}

function buildOneVsOneDiff(
  input: PowerAuditInput,
  targetProfile: TopServerProfile
): OneVsOneDiffReport {
  const playerState = estimateFallbackCombatStats(input);
  const targetState = estimateFallbackCombatStats(targetProfile.stats);
  const bossId = input.targetBossId;
  const playerBossEval = evaluateVsBoss(input, bossId);
  const targetBossEval = evaluateVsBoss(targetProfile.stats, bossId);

  const dpsRatioPct = roundTo(
    clamp(
      (playerBossEval.effectiveDps / Math.max(1, targetBossEval.effectiveDps)) *
        100,
      0,
      9999
    ),
    1
  );

  const formatSignedGap = (playerVal: number, targetVal: number, unit = ""): string => {
    const diff = Math.round(playerVal - targetVal);
    if (diff === 0) return "Ngang bằng đối thủ";
    return diff > 0
      ? `Vượt +${diff.toLocaleString("vi-VN")}${unit}`
      : `Kém ${diff.toLocaleString("vi-VN")}${unit}`;
  };

  const statDeltas = [
    {
      labelVi: "Lực Chiến (LC)",
      playerDisplay: playerState.combatPower.toLocaleString("vi-VN"),
      targetDisplay: targetState.combatPower.toLocaleString("vi-VN"),
      gapSummaryVi: formatSignedGap(
        playerState.combatPower,
        targetState.combatPower,
        " LC"
      ),
    },
    {
      labelVi: "Tấn Công (ATK)",
      playerDisplay: playerState.atk.toLocaleString("vi-VN"),
      targetDisplay: targetState.atk.toLocaleString("vi-VN"),
      gapSummaryVi: formatSignedGap(playerState.atk, targetState.atk),
    },
    {
      labelVi: "Tinh Thông Chính",
      playerDisplay: playerState.masteryFlat.toLocaleString("vi-VN"),
      targetDisplay: targetState.masteryFlat.toLocaleString("vi-VN"),
      gapSummaryVi: formatSignedGap(
        playerState.masteryFlat,
        targetState.masteryFlat
      ),
    },
    {
      labelVi: "Tỷ Lệ Chí Mạng",
      playerDisplay: `${roundTo(playerState.critRatePct, 1)}%`,
      targetDisplay: `${roundTo(targetState.critRatePct, 1)}%`,
      gapSummaryVi: formatSignedGap(
        playerState.critRatePct,
        targetState.critRatePct,
        "%"
      ),
    },
    {
      labelVi:
        playerState.classBranch === "knight" ? "Tỷ Lệ Chặn" : "Chính Xác",
      playerDisplay:
        playerState.classBranch === "knight"
          ? `${roundTo(playerState.blockRatePct, 1)}%`
          : `${roundTo(playerState.accuracyPct, 1)}%`,
      targetDisplay:
        targetState.classBranch === "knight"
          ? `${roundTo(targetState.blockRatePct, 1)}%`
          : `${roundTo(targetState.accuracyPct, 1)}%`,
      gapSummaryVi:
        playerState.classBranch === "knight"
          ? formatSignedGap(playerState.blockRatePct, targetState.blockRatePct, "%")
          : formatSignedGap(playerState.accuracyPct, targetState.accuracyPct, "%"),
    },
    {
      labelVi: "Tốc Độ (SPD)",
      playerDisplay: playerState.spd.toLocaleString("vi-VN"),
      targetDisplay: targetState.spd.toLocaleString("vi-VN"),
      gapSummaryVi: formatSignedGap(playerState.spd, targetState.spd),
    },
  ];

  // Missing skills in target loadout
  const playerSkillSlugs = new Set<string>();
  for (const s of [
    ...playerState.loadout.techniques,
    ...playerState.loadout.arcana,
  ]) {
    const resolved = getEncyclopediaEntry("skills", s);
    playerSkillSlugs.add(resolved ? resolved.slug : s);
  }

  const missingSkillsVi: string[] = [];
  for (const s of targetProfile.loadout.techniques) {
    const resolved = getEncyclopediaEntry("skills", s);
    const canonical = resolved ? resolved.slug : s;
    if (!playerSkillSlugs.has(canonical)) {
      missingSkillsVi.push(
        `${resolved ? resolved.nameVi : s} (Kỹ Thuật)`
      );
    }
  }
  for (const s of targetProfile.loadout.arcana) {
    const resolved = getEncyclopediaEntry("skills", s);
    const canonical = resolved ? resolved.slug : s;
    if (!playerSkillSlugs.has(canonical)) {
      missingSkillsVi.push(
        `${resolved ? resolved.nameVi : s} (Bí Thuật)`
      );
    }
  }

  const playerPet = FANTOMONS.find(
    (f) => f.id === playerState.loadout.mainFantomonId
  );
  const targetPet = FANTOMONS.find(
    (f) => f.id === targetProfile.loadout.mainFantomonId
  );

  let fantomonComparisonVi = "Cả hai cấu hình chưa chỉ định Fantomon chủ lực.";
  if (playerPet && targetPet) {
    if (playerPet.id === targetPet.id) {
      fantomonComparisonVi = `Cùng sử dụng ${targetPet.gameRarity} ${targetPet.nameVi} (${targetPet.roleVi}) — hãy ưu tiên nâng sao trợ chiến và cân bằng Top 4 Ảo Thú.`;
    } else {
      fantomonComparisonVi = `Đối thủ dùng ${targetPet.gameRarity} ${targetPet.nameVi} (${targetPet.roleVi}), trong khi bạn đang dùng ${playerPet.gameRarity} ${playerPet.nameVi}. Chuyển sang ${targetPet.nameVi} sẽ cải thiện trực tiếp nhịp sát thương/chống chịu.`;
    }
  } else if (targetPet) {
    fantomonComparisonVi = `Đối thủ kích hoạt ${targetPet.gameRarity} ${targetPet.nameVi} (${targetPet.roleVi}), trong khi bạn chưa gắn Fantomon chủ lực trong bảng Loadout.`;
  } else if (playerPet) {
    fantomonComparisonVi = `Bạn đang gắn ${playerPet.gameRarity} ${playerPet.nameVi}, đối thủ không ghi nhận Fantomon chủ lực.`;
  }

  return {
    targetProfile,
    dpsRatioPct,
    statDeltas,
    missingSkillsVi,
    fantomonComparisonVi,
  };
}

export function evaluateVsTopServer(
  input: PowerAuditInput,
  cohort: TopServerProfile[] = SEED_TOP_SERVER_PROFILES,
  compareTargetId?: string
): TopServerEvaluationResult {
  const safeCohort = Array.isArray(cohort) ? cohort : [];
  const state = estimateFallbackCombatStats(input);
  const detectedTier = detectTierFromLevel(state.level);

  const sameClassCohort = safeCohort.filter(
    (p) => p.classBranch === state.classBranch
  );
  const regressionPool =
    sameClassCohort.length >= 4 ? sameClassCohort : safeCohort;

  const toFeatureVec = (
    cp: number,
    lv: number,
    day: number
  ): [number, number, number, number] => [
    1,
    Math.log(Math.max(1, cp)),
    Math.max(1, lv) / 100,
    Math.max(1, day) / 50,
  ];

  // Closed-form Ridge regression (lambda = 0.1)
  const playerPower = computeUnifiedEffectivePower(input);
  const yActual = Math.log(Math.max(1, playerPower));

  let residual = 0;
  if (regressionPool.length > 0) {
    const ridgeRows = regressionPool.map((p) => ({
      x: toFeatureVec(p.combatPower, p.level, p.serverDay),
      y: Math.log(Math.max(1, computeUnifiedEffectivePower(p.stats))),
    }));
    const weights = fitRidgeRegression(ridgeRows, 0.1);
    const xPlayer = toFeatureVec(
      state.combatPower,
      state.level,
      state.serverDay
    );
    const yExpected =
      weights[0] * xPlayer[0] +
      weights[1] * xPlayer[1] +
      weights[2] * xPlayer[2] +
      weights[3] * xPlayer[3];
    residual = safeFinite(yActual - yExpected, 0);
  }

  // Direct fake-CP structural bloat penalties (off-class HealBuff, excess SPD, 5-element Harmony spread)
  const bossSpdRef = Math.max(4000, safeNonNeg(input.bossSpd, 14_200));
  const spdRatio = state.spd / bossSpdRef;
  let structuralPenalty = 0;
  const fakeCpDiagnosisVi: string[] = [];

  if (spdRatio >= 2.05) {
    structuralPenalty += Math.min(0.45, (spdRatio - 2.0) * 0.25);
    fakeCpDiagnosisVi.push(
      `Dư Tốc Độ (${state.spd.toLocaleString("vi-VN")} SPD ≈ ${roundTo(spdRatio, 2)}x Boss): 8 SPD phình ~25 LC ảo nhưng không tăng sát thương mỗi đòn — chuyển dòng bớt tại Micaela.`
    );
  }

  if (state.classBranch !== "sage" && state.healBuffPct >= 5) {
    structuralPenalty += Math.min(0.35, state.healBuffPct * 0.015);
    fakeCpDiagnosisVi.push(
      `Đang dính +${roundTo(state.healBuffPct, 1)}% BUFF Trị Liệu lệch hệ phái — tẩy miễn phí tại thợ rèn Micaela sang Chí Mạng / Tinh Thông.`
    );
  }

  if (state.harmonyTotal > 600 && state.harmonyMaxShare < 0.35) {
    structuralPenalty += 0.22;
    fakeCpDiagnosisVi.push(
      `Hòa Hợp Cổ Vật bị dàn trải 5 hệ (hệ chính chỉ chiếm ${Math.round(state.harmonyMaxShare * 100)}%) gây phình LC ảo — dồn thức tỉnh 6★ và 20 ô Trưng Bày ưu tiên hệ chính.`
    );
  }

  if (
    state.classBranch !== "knight" &&
    state.combatPower >= 150_000 &&
    (state.critRatePct < 20 || state.accuracyPct < 14)
  ) {
    structuralPenalty += 0.25;
    fakeCpDiagnosisVi.push(
      `Tỷ Lệ Chí Mạng (${roundTo(state.critRatePct, 1)}%) hoặc Chính Xác (${roundTo(state.accuracyPct, 1)}%) quá thấp so với tổng Lực Chiến, khiến đòn đánh bị Boss Chặn và hụt Bạo Kích.`
    );
  }

  const adjustedResidual = residual - structuralPenalty;
  const rawEfficiency =
    state.combatPower <= 0 && playerPower <= 0
      ? 0
      : 100 / (1 + Math.exp(-2.2 * (adjustedResidual + 0.48)));
  const cpEfficiencyScore = clamp(Math.round(rawEfficiency), 0, 99);

  const deficitRatio =
    adjustedResidual < 0 ? (1 - Math.exp(adjustedResidual)) * 85 : 0;
  const fakeCpRatioPct =
    state.combatPower <= 0
      ? 0
      : clamp(Math.round(deficitRatio + structuralPenalty * 28), 0, 92);

  if (fakeCpDiagnosisVi.length === 0) {
    if (cpEfficiencyScore < 58) {
      fakeCpDiagnosisVi.push(
        "Tổng ATK & Tinh Thông thực chiến đang thấp hơn mặt bằng Top Server cùng mốc Lực Chiến — kiểm tra lại bậc Ngọc (1,5x) và dòng nền Vũ Khí/Giày."
      );
    } else {
      fakeCpDiagnosisVi.push(
        "Cấu trúc Lực Chiến rất thực chất — tỷ lệ chuyển hóa LC sang sát thương thực chiến đạt chuẩn nhóm dẫn đầu Server."
      );
    }
  }

  // Peer & Overall Cohorts for 6-Axis Radar
  const tierMatchedPeers = sameClassCohort.filter(
    (p) => p.tier === detectedTier || Math.abs(p.level - state.level) <= 22
  );
  const peerPool =
    tierMatchedPeers.length >= 3
      ? tierMatchedPeers
      : sameClassCohort.length > 0
        ? sameClassCohort
        : safeCohort;

  const playerMetrics = extractSixAxisMetrics(input);
  const peerMetricsList = peerPool.map((p) => extractSixAxisMetrics(p.stats));
  const overallPool = sameClassCohort.length > 0 ? sameClassCohort : safeCohort;
  const overallPowerList = overallPool.map((p) =>
    computeUnifiedEffectivePower(p.stats)
  );
  const peerPowerList = peerPool.map((p) =>
    computeUnifiedEffectivePower(p.stats)
  );

  const overallPercentile = gaussianSmoothedPercentile(
    playerPower,
    overallPowerList
  );
  const peerPercentile = gaussianSmoothedPercentile(playerPower, peerPowerList);

  const targetProfile = compareTargetId
    ? safeCohort.find((p) => p.id === compareTargetId)
    : undefined;
  const targetMetrics = targetProfile
    ? extractSixAxisMetrics(targetProfile.stats)
    : undefined;

  const axisDefinitions: Array<{
    id: string;
    labelVi: string;
    pick: (m: SixAxisRawMetrics) => number;
    fmt: (v: number) => string;
  }> = [
    {
      id: "effective_dps",
      labelVi: "Sát Thương Thực",
      pick: (m) => m.effectiveDps,
      fmt: (v) => `${Math.round(v).toLocaleString("vi-VN")} DPS`,
    },
    {
      id: "crit_acc",
      labelVi: "Bạo Kích & Xuyên Chặn",
      pick: (m) => m.critAccScore,
      fmt: (v) => `${roundTo(v, 1)} điểm`,
    },
    {
      id: "stat_balance",
      labelVi: "Phân Bổ ATK / Tinh Thông",
      pick: (m) => m.statBalanceScore,
      fmt: (v) => `${roundTo(v, 1)}/100`,
    },
    {
      id: "survivability",
      labelVi: "Chống Chịu Thực Chiến",
      pick: (m) => m.survivabilityEhp,
      fmt: (v) => `${Math.round(v).toLocaleString("vi-VN")} EHP`,
    },
    {
      id: "turn_tempo",
      labelVi: "Tốc Độ & Nhịp Hồi Chiêu",
      pick: (m) => m.turnTempoScore,
      fmt: (v) => `${roundTo(v, 1)}/100`,
    },
    {
      id: "meta_synergy",
      labelVi: "Độ Khớp Meta Combo",
      pick: (m) => m.metaSynergyScore,
      fmt: (v) => `${roundTo(v, 0)}/100`,
    },
  ];

  const radarAxes: RadarAxisScore[] = axisDefinitions.map((ax) => {
    const sampleVals = peerMetricsList.map(ax.pick);
    const playerVal = ax.pick(playerMetrics);
    const topBenchmarkVal =
      sampleVals.length > 0 ? quantile(sampleVals, 0.9) : playerVal;

    const axisScore: RadarAxisScore = {
      id: ax.id,
      labelVi: ax.labelVi,
      playerPercentile: gaussianSmoothedPercentile(playerVal, sampleVals),
      topCohortPercentile:
        sampleVals.length > 0
          ? gaussianSmoothedPercentile(topBenchmarkVal, sampleVals)
          : 90,
      rawPlayerValue: ax.fmt(playerVal),
      rawBenchmarkValue: ax.fmt(topBenchmarkVal),
    };

    if (targetMetrics) {
      axisScore.targetPlayerPercentile = gaussianSmoothedPercentile(
        ax.pick(targetMetrics),
        sampleVals
      );
    }

    return axisScore;
  });

  // Weighted k-NN (k = 5)
  const knnPool = sameClassCohort.length >= 5 ? sameClassCohort : safeCohort;
  const buildKnnVec = (s: NormalizedCombatState, m: SixAxisRawMetrics): number[] => [
    Math.log(Math.max(1, s.combatPower)),
    s.level / 25,
    Math.log(Math.max(1, m.effectiveDps)),
    s.critRatePct / 20,
    Math.log(Math.max(1, s.masteryFlat + 50)),
    Math.log(Math.max(1, m.survivabilityEhp)),
    m.metaSynergyScore / 25,
  ];
  const knnWeights = [1.4, 1.2, 1.5, 1.0, 1.0, 0.9, 0.8];
  const playerKnnVec = buildKnnVec(state, playerMetrics);

  const nearestNeighbors = knnPool
    .map((profile) => {
      const pState = estimateFallbackCombatStats(profile.stats);
      const pMetrics = extractSixAxisMetrics(profile.stats);
      const vec = buildKnnVec(pState, pMetrics);
      let distSq =
        profile.classBranch === state.classBranch ? 0 : 6.25;
      for (let j = 0; j < knnWeights.length; j++) {
        const diff = (playerKnnVec[j] - vec[j]) * knnWeights[j];
        distSq += diff * diff;
      }
      const dist = Math.sqrt(Math.max(0, distSq));
      const similarityPct = clamp(
        roundTo(100 * Math.exp(-0.28 * dist), 1),
        1,
        99.9
      );
      return { profile, similarityPct, dist };
    })
    .sort((a, b) => b.similarityPct - a.similarityPct || a.dist - b.dist)
    .slice(0, 5)
    .map(({ profile, similarityPct }) => ({ profile, similarityPct }));

  let rankTierLabelVi = "Đang Phát Triển (Dưới Trung Vị)";
  if (peerPercentile >= 99) {
    rankTierLabelVi = "Top 1% Thần Thoại Server";
  } else if (peerPercentile >= 95) {
    rankTierLabelVi = "Top 5% Cao Thủ Đỉnh Server";
  } else if (peerPercentile >= 85) {
    rankTierLabelVi = "Top 15% Tinh Anh Server";
  } else if (peerPercentile >= 50) {
    rankTierLabelVi = "Top 50% Chuẩn Tiến Độ";
  }

  const oneVsOneDiff = targetProfile
    ? buildOneVsOneDiff(input, targetProfile)
    : undefined;

  return {
    cohortSize: safeCohort.length,
    overallPercentile,
    peerPercentile,
    rankTierLabelVi,
    cpEfficiencyScore,
    fakeCpRatioPct,
    fakeCpDiagnosisVi,
    radarAxes,
    nearestNeighbors,
    oneVsOneDiff,
  };
}

// ==================== COUNTERFACTUAL UPGRADE RECOMMENDER ====================

const META_BOSS_LOADOUTS: Record<ClassBranchSlug, PlayerLoadout> = {
  sorcerer: {
    techniques: ["sam-set-than", "thuat-rong-nuoc", "lua-thien-thach", "con-gio-hoan-hy"],
    arcana: ["thi-trien-tuc-thi", "bi-thuat-sam-set", "hao-quang-bat-on", "ma-luc-tuon-trao"],
    mainFantomonId: "nyxarchon",
  },
  sage: {
    techniques: ["hinh-nhan-ket-noi", "bung-no-ma-luc", "dan-bong-toi", "bong-toi-ket-thuc"],
    arcana: ["an-mon-bong-toi", "bao-thu-bong-toi", "tai-uong-lien-ket", "ma-luc-tuon-trao"],
    mainFantomonId: "nyxarchon",
  },
  duelist: {
    techniques: ["huyet-chien-soi-suc", "lien-hoan-su-tu", "kiem-hut-hon", "tram-phan-quyet-toi-thuong"],
    arcana: ["luoi-dao-phan-quyet", "cuong-bao-chi-mang", "nhip-danh-lien-hoan", "hoa-hon-bung-chay"],
    mainFantomonId: "nyxarchon",
  },
  knight: {
    techniques: ["dung-khi-dang-trao", "nhay-dap-pha-giap", "khien-linh-quang-ho", "tram-pha-tinh"],
    arcana: ["phan-xa-vector", "tinh-thong-chan-don", "giap-sat-kien-co", "hoi-phuc-khi-chan"],
    mainFantomonId: "aegiswing",
  },
};

export function recommendCounterfactualUpgrades(
  input: PowerAuditInput,
  bossEval: BossEvaluationResult,
  serverEval: TopServerEvaluationResult
): CounterfactualUpgrade[] {
  const state = estimateFallbackCombatStats(input);
  const bossId = bossEval.boss.id;
  const baseDps = Math.max(0, bossEval.effectiveDps);
  const baseEhp = Math.max(0, bossEval.survivabilityEhp);

  const measureGainPct = (candidateInput: PowerAuditInput): number => {
    const sim = evaluateVsBoss(candidateInput, bossId);
    if (baseDps <= 0) {
      return sim.effectiveDps > 0 ? 15.0 : 4.5;
    }
    const dpsGain = ((sim.effectiveDps - baseDps) / baseDps) * 100;
    if (state.classBranch === "knight" && baseEhp > 0) {
      const ehpGain = ((sim.survivabilityEhp - baseEhp) / baseEhp) * 100;
      return roundTo(Math.max(1.2, dpsGain * 0.65 + ehpGain * 0.35), 1);
    }
    return roundTo(Math.max(1.2, dpsGain), 1);
  };

  const estimatePercentileJump = (dpsGainPct: number): number => {
    const headroom = Math.max(0, 99.9 - serverEval.peerPercentile);
    const rawJump = Math.min(headroom, dpsGainPct * 0.42);
    return roundTo(Math.max(0.2, Math.min(headroom, rawJump)), 1);
  };

  const candidates: CounterfactualUpgrade[] = [];

  // 1. ATK vs Mastery Reforge Swap (stat_swap)
  const atkDelta = Math.max(1500, Math.round(state.atk * 0.14));
  const masteryDelta = Math.max(600, Math.round((state.masteryFlat + 1500) * 0.28));
  if (bossEval.atkVsMasteryVerdict === "atk_favored") {
    const swapped: PowerAuditInput = {
      ...input,
      atkFlat: state.atk + atkDelta,
    };
    const gain = measureGainPct(swapped);
    candidates.push({
      id: "cf-holy-beast-atk-swap",
      titleVi: `Tráo dòng nền sang +${atkDelta.toLocaleString("vi-VN")} Tấn Công (ATK) săn ${bossEval.boss.nameVi}`,
      category: "stat_swap",
      projectedDpsGainPct: gain,
      projectedPercentileJump: estimatePercentileJump(gain),
      concreteActionVi: `BaseMastery của ${bossEval.boss.nameVi} ở mức ${bossEval.boss.baseMastery.toLocaleString("vi-VN")} làm loãng Tinh Thông — hãy Chuyển Dòng Vũ Khí & Giày tại Micaela sang Tấn Công % khi đua Thánh Thú.`,
    });
  } else {
    const isPhysical =
      state.classBranch === "duelist" || state.classBranch === "knight";
    const swapped: PowerAuditInput = isPhysical
      ? { ...input, physicalMasteryFlat: state.masteryFlat + masteryDelta }
      : { ...input, elementalMasteryFlat: state.masteryFlat + masteryDelta };
    const gain = measureGainPct(swapped);
    candidates.push({
      id: "cf-mastery-reforge-swap",
      titleVi: `Tẩy dòng LC ảo sang +${masteryDelta.toLocaleString("vi-VN")} Tinh Thông tại Micaela`,
      category: "stat_swap",
      projectedDpsGainPct: gain,
      projectedPercentileJump: estimatePercentileJump(gain),
      concreteActionVi:
        "Vào thợ rèn Micaela Chuyển Dòng miễn phí Vũ Khí, Vũ Khí Phụ & Giày về đúng dòng nền Tinh Thông (loại bỏ SPD dư và BUFF Trị Liệu lệch nghề).",
    });
  }

  // 2. Crit & Accuracy / Shield Block Reforge (stat_swap)
  if (state.classBranch === "knight") {
    const nextBlock = Math.max(state.blockRatePct + 18, 66);
    const gain = measureGainPct({
      ...input,
      blockRatePct: nextBlock,
      defFlat: Math.round(state.def * 1.15) + 1200,
    });
    candidates.push({
      id: "cf-knight-block-def",
      titleVi: "Chốt ≥ 64% Chặn bảng (+36% Khiên = 100% Chặn PvE) & Đẩy Phòng Thủ",
      category: "stat_swap",
      projectedDpsGainPct: gain,
      projectedPercentileJump: estimatePercentileJump(gain),
      concreteActionVi:
        "Chọn Rương Cổ Vật Mythic dòng Tỷ Lệ Chặn kết hợp Vũ Khí Phụ Khiên để đạt 100% Chặn thực chiến PvE và nhân sát thương Phản Xạ Vector.",
    });
  } else {
    const gain = measureGainPct({
      ...input,
      critRatePct: Math.min(95, state.critRatePct + 12),
      accuracyPct: Math.max(state.accuracyPct + 8, bossEval.boss.blockPct),
    });
    candidates.push({
      id: "cf-crit-accuracy-pierce",
      titleVi: "Bổ sung +12% Tỷ Lệ Chí Mạng & Xuyên Chặn Chính Xác",
      category: "stat_swap",
      projectedDpsGainPct: gain,
      projectedPercentileJump: estimatePercentileJump(gain),
      concreteActionVi: `Mở Rương Cổ Vật Mythic lấy Tỷ Lệ Chí Mạng và nâng Đồng Hành khớp hệ Lv 50 để Chính Xác ≥ ${bossEval.boss.blockPct}% (xóa hoàn toàn tỷ lệ bị ${bossEval.boss.nameVi} Chặn mất Chí Mạng).`,
    });
  }

  // 3. Meta 4+4 Skill & Arcana Combo (skill_combo)
  const targetMetaLoadout = META_BOSS_LOADOUTS[state.classBranch];
  const comboCandidate: PowerAuditInput = {
    ...input,
    equippedLoadout: {
      techniques: targetMetaLoadout.techniques,
      arcana: targetMetaLoadout.arcana,
      mainFantomonId: state.loadout.mainFantomonId,
    },
  };
  const comboGain = measureGainPct(comboCandidate);
  candidates.push({
    id: "cf-meta-4x4-combo",
    titleVi: "Chuẩn hóa trọn bộ 4 Kỹ Thuật + 4 Bí Thuật Meta Đánh Boss",
    category: "skill_combo",
    projectedDpsGainPct: comboGain,
    projectedPercentileJump: estimatePercentileJump(comboGain),
    concreteActionVi:
      state.classBranch === "sorcerer"
        ? "Xếp Sấm Sét Thần ở ô 1 kết hợp Thi Triển Tức Thì + Bí Thuật Sấm Sét (tháo Ảo Ảnh Hư Không khi đánh Boss PvE)."
        : state.classBranch === "sage"
          ? "Khóa thứ tự Hình Nhân Kết Nối (ô 1) → Đạn Bóng Tối → Bóng Tối Kết Thúc (ô 4) đi kèm Bí Thuật Ăn Mòn Bóng Tối."
          : state.classBranch === "duelist"
            ? "Gắn Bí Thuật Lưỡi Đao Phán Quyết đi kèm Huyết Chiến Sôi Sục + Liên Trảm Sư Tử để nổ ấn 10 tầng liên hoàn."
            : "Trang bị Khiên Linh Quang Hồ (+36% Chặn trong trận) đi kèm Bí Thuật Phản Xạ Vector & Tinh Thông Chặn Đòn.",
  });

  // 4. UR Fantomon Intervention (fantomon)
  const currentPetId = state.loadout.mainFantomonId;
  const recommendedPetId =
    state.classBranch === "knight"
      ? currentPetId === "aegiswing"
        ? "pandarial"
        : "aegiswing"
      : currentPetId === "nyxarchon"
        ? "pandarial"
        : "nyxarchon";
  const petGain = measureGainPct({
    ...input,
    equippedLoadout: {
      ...state.loadout,
      mainFantomonId: recommendedPetId,
    },
  });
  candidates.push({
    id: `cf-ur-fantomon-${recommendedPetId}`,
    titleVi:
      recommendedPetId === "nyxarchon"
        ? "Kích hoạt Fantomon UR Nyxarchon (-30% Phòng Thủ Boss)"
        : recommendedPetId === "pandarial"
          ? "Kích hoạt Fantomon UR Pandarial (-1 Lượt Hồi Kỹ Thuật Đầu Trận)"
          : "Kích hoạt Fantomon UR Aegiswing (Khiên Thánh Quang & Chí Mạng)",
    category: "fantomon",
    projectedDpsGainPct: petGain,
    projectedPercentileJump: estimatePercentileJump(petGain),
    concreteActionVi:
      recommendedPetId === "nyxarchon"
        ? "Tích đủ 120 mảnh ghép / Tinh Thể Quỹ Ảo Khế đổi UR Nyxarchon làm kỹ năng ra trận để cắt thẳng 30% DEF của Thánh Thú."
        : recommendedPetId === "pandarial"
          ? "Chọn UR Pandarial làm kỹ năng Thực Thể Hóa (Lv 108) để giảm ngay 1 lượt hồi chiêu toàn bộ 4 Kỹ Thuật mở màn."
          : "Đặt UR Aegiswing làm Fantomon ra trận chống sốc sát thương Ác Mộng và cộng thêm Tỷ Lệ Chí Mạng.",
  });

  // 5. 20-Slot Relic Awakening & Companion Buffs (relic_companion)
  const harmonyBoost = Math.max(850, Math.round(state.harmonyMain * 0.35 + 600));
  const relicCandidate: PowerAuditInput = {
    ...input,
    buffDmgPct: state.buffDmgPct + 8,
    monsterDmgPct: state.monsterDmgPct + 5,
    harmonyLight:
      state.classBranch === "sorcerer" || state.classBranch === "knight"
        ? safeNonNeg(input.harmonyLight) + harmonyBoost
        : input.harmonyLight,
    harmonyDark:
      state.classBranch === "sage"
        ? safeNonNeg(input.harmonyDark) + harmonyBoost
        : input.harmonyDark,
    harmonyFire:
      state.classBranch === "duelist"
        ? safeNonNeg(input.harmonyFire) + harmonyBoost
        : input.harmonyFire,
  };
  const relicGain = measureGainPct(relicCandidate);
  candidates.push({
    id: "cf-20slot-relic-companion",
    titleVi: "Thức tỉnh Cổ Vật 6★ vào 20 Ô Trưng Bày (+20%) & Mở Đồng Hành Lv 20+",
    category: "relic_companion",
    projectedDpsGainPct: relicGain,
    projectedPercentileJump: estimatePercentileJump(relicGain),
    concreteActionVi:
      "Lấp đầy 20 ô Trưng Bày Cổ Vật (5 hệ × 4 ô nhận +20% chỉ số), ưu tiên thức tỉnh 6★ hệ chính (nhân 4,0× dòng chính) và nâng toàn bộ 32 Đồng Hành lên tối thiểu Lv 20 lấy BUFF ST %.",
  });

  // 6. 10-Eat UR Permanent Food & 1.5x Gem Rank Upgrade (food_gem)
  const foodAtkBoost = Math.max(1100, Math.round(state.atk * 0.09));
  const foodGemGain = measureGainPct({
    ...input,
    atkFlat: state.atk + foodAtkBoost,
    critDmgPct: state.critDmgPct + 16,
  });
  candidates.push({
    id: "cf-10eat-food-gem-pity",
    titleVi: "Ăn đủ mốc 10 lần Món Ăn UR Vĩnh Viễn & Ép Bảo Hiểm Ngọc 1,5x",
    category: "food_gem",
    projectedDpsGainPct: foodGemGain,
    projectedPercentileJump: estimatePercentileJump(foodGemGain),
    concreteActionVi:
      "Chế biến các món ăn tăng ATK/Chí Mạng vĩnh viễn ăn đúng mốc 1–10 lần đầu (hưởng 100% chỉ số) và mồi bảo hiểm Ngọc thường tại Lò Cao trước khi đập Hồng Ngọc / Đá Hắc Diệu bậc cao (1,5x).",
  });

  return candidates
    .sort((a, b) => b.projectedDpsGainPct - a.projectedDpsGainPct)
    .slice(0, 5);
}

export function runMlPowerOptimization(
  input: PowerAuditInput,
  cohort: TopServerProfile[] = SEED_TOP_SERVER_PROFILES,
  options?: { bossId?: string; compareTargetId?: string }
): MlPowerOptimizationReport {
  const start =
    typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : Date.now();

  const bossEvaluation = evaluateVsBoss(input, options?.bossId);
  const topServerEvaluation = evaluateVsTopServer(
    input,
    cohort,
    options?.compareTargetId
  );
  const counterfactualUpgrades = recommendCounterfactualUpgrades(
    input,
    bossEvaluation,
    topServerEvaluation
  );

  const end =
    typeof performance !== "undefined" && typeof performance.now === "function"
      ? performance.now()
      : Date.now();

  return {
    bossEvaluation,
    topServerEvaluation,
    counterfactualUpgrades,
    executionMs: roundTo(Math.max(0, end - start), 2),
  };
}
