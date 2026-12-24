import { LC_BENCHMARKS } from "./roadmap";
import type {
  ClassBranchSlug,
  PlayerLoadout,
  PowerAuditInput,
  SpendTier,
  TierId,
  TopServerProfile,
} from "./types";

function expectedBaselineLc(level: number): number {
  const safeLevel = Math.max(1, level);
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

function expectedBaselineAtk(level: number, combatPower: number): number {
  const safeLv = Math.max(1, level);
  const safeCp = Math.max(1000, combatPower);
  return Math.round(Math.pow(safeCp, 0.72) * 1.04 + safeLv * 85);
}

interface ArchetypePreset {
  spendTier: SpendTier;
  lcMult: number;
  atkQuality: number;
  critBonus: number;
  critDmgBonus: number;
  accBonus: number;
  masteryMult: number;
  harmonyMult: number;
  cpEfficiency: number;
  rankSuffix: string;
}

const ARCHETYPES: ArchetypePreset[] = [
  {
    spendTier: "f2p",
    lcMult: 0.92,
    atkQuality: 0.94,
    critBonus: 0,
    critDmgBonus: 0,
    accBonus: 0,
    masteryMult: 0.88,
    harmonyMult: 0.82,
    cpEfficiency: 76,
    rankSuffix: "CàyChay",
  },
  {
    spendTier: "light",
    lcMult: 1.08,
    atkQuality: 1.02,
    critBonus: 5,
    critDmgBonus: 18,
    accBonus: 3,
    masteryMult: 1.04,
    harmonyMult: 1.0,
    cpEfficiency: 83,
    rankSuffix: "ThẻTháng",
  },
  {
    spendTier: "mid",
    lcMult: 1.28,
    atkQuality: 1.08,
    critBonus: 10,
    critDmgBonus: 36,
    accBonus: 6,
    masteryMult: 1.18,
    harmonyMult: 1.2,
    cpEfficiency: 87,
    rankSuffix: "ChiếnLệnh",
  },
  {
    spendTier: "whale",
    lcMult: 1.64,
    atkQuality: 1.16,
    critBonus: 16,
    critDmgBonus: 65,
    accBonus: 9,
    masteryMult: 1.38,
    harmonyMult: 1.5,
    cpEfficiency: 92,
    rankSuffix: "TinhAnh",
  },
  {
    spendTier: "whale",
    lcMult: 2.08,
    atkQuality: 1.24,
    critBonus: 21,
    critDmgBonus: 95,
    accBonus: 12,
    masteryMult: 1.58,
    harmonyMult: 1.85,
    cpEfficiency: 96,
    rankSuffix: "ĐỉnhServer",
  },
];

const TIER_LEVEL_DAYS: Record<TierId, Array<{ level: number; serverDay: number; mapVi: string }>> = {
  T1: [
    { level: 28, serverDay: 2, mapVi: "Verdantglade IV" },
    { level: 33, serverDay: 3, mapVi: "Verdantglade VI" },
    { level: 37, serverDay: 3, mapVi: "Verdantglade VIII" },
    { level: 40, serverDay: 4, mapVi: "Verdantglade IX" },
    { level: 43, serverDay: 4, mapVi: "Verdantglade X" },
  ],
  T2: [
    { level: 54, serverDay: 7, mapVi: "Rặng Núi Tro Tàn IV" },
    { level: 61, serverDay: 10, mapVi: "Rặng Núi Tro Tàn VII" },
    { level: 68, serverDay: 12, mapVi: "Rặng Núi Tro Tàn IX" },
    { level: 74, serverDay: 14, mapVi: "Rặng Núi Tro Tàn XI" },
    { level: 79, serverDay: 16, mapVi: "Rặng Núi Tro Tàn XII" },
  ],
  T3: [
    { level: 85, serverDay: 20, mapVi: "Aqualis IX" },
    { level: 91, serverDay: 27, mapVi: "Aqualis XI" },
    { level: 96, serverDay: 34, mapVi: "Đền Nguyên Thủy" },
    { level: 100, serverDay: 42, mapVi: "Gác Hoàng Tuyền" },
    { level: 104, serverDay: 46, mapVi: "Gác Hoàng Tuyền Ác Mộng" },
  ],
  T4: [
    { level: 108, serverDay: 50, mapVi: "Xứ Rồng II" },
    { level: 112, serverDay: 56, mapVi: "Xứ Rồng IV" },
    { level: 116, serverDay: 63, mapVi: "Đỉnh Thánh Thú" },
    { level: 122, serverDay: 72, mapVi: "Xứ Rồng VIII" },
    { level: 128, serverDay: 82, mapVi: "Xứ Rồng X" },
  ],
};

const CHARACTER_PREFIXES: Record<ClassBranchSlug, string[]> = {
  sorcerer: [
    "ThiênLôi",
    "QuangPháp",
    "TinhVân",
    "LôiĐế",
    "ThầnPhạt",
    "NhậtNguyệt",
    "HuyềnQuang",
    "PháThiên",
    "CửuThiên",
    "ThánhQuang",
    "BãoTố",
    "ThiênHỏa",
    "MinhVương",
    "TinhTú",
    "VânLôi",
    "LăngKính",
    " QuangVũ",
    "ThiênSứ",
    "CựcQuang",
    "HủyDiệt",
  ],
  sage: [
    "HắcÁm",
    "VựcThẳm",
    "ÁmTôn",
    "HưKhông",
    "MànĐêm",
    "LinhHồn",
    "HuyềnBí",
    "TửThần",
    "NguyệtẢnh",
    "ThốngTrị",
    "UếKhí",
    "MinhGiới",
    "ÁmNguyệt",
    "ĐộcTôn",
    "HắcLong",
    "MaĐế",
    "VongLinh",
    " HuyềnẢnh",
    "BóngĐêm",
    "TàVương",
  ],
  duelist: [
    "KiếmĐế",
    "PhánQuyết",
    "CuồngĐao",
    "SátThần",
    "HuyếtKiếm",
    "LiệtHỏa",
    "ChinhPhục",
    "ĐộcCô",
    "VôSong",
    "BáVương",
    "SưTử",
    "ÁnhChớp",
    "KiếmThánh",
    "HỏaLong",
    "TrảmThiên",
    "ChiếnThần",
    "TuyệtKiếm",
    "CuồngPhong",
    "PháQuân",
    "ThiênKiếm",
  ],
  knight: [
    "ThánhKhiên",
    "BấtTử",
    "VệBinh",
    "ThiếtGiáp",
    "QuangHồ",
    "ThànhTrì",
    "HộVệ",
    "BứcTường",
    "KimCương",
    "ThầnVệ",
    "PhảnChấn",
    "KiênCố",
    "ThépĐen",
    "BấtKhuất",
    "ThánhĐường",
    "KhiênVàng",
    "LongGiáp",
    "TrấnQuốc",
    "VữngChãi",
    " SơnHà",
  ],
};

function buildLoadout(
  classBranch: ClassBranchSlug,
  tier: TierId,
  archetypeIdx: number
): PlayerLoadout {
  const isLate = tier === "T3" || tier === "T4";
  const isWhale = archetypeIdx >= 3;
  const isMid = archetypeIdx === 2;

  if (classBranch === "sorcerer") {
    const mainFantomonId = !isLate
      ? isWhale
        ? "zeioletus"
        : archetypeIdx === 0
          ? "emberpup"
          : "sylvaerie"
      : isWhale
        ? "nyxarchon"
        : isMid
          ? "pandarial"
          : archetypeIdx === 1
            ? "prismora"
            : "zeioletus";
    return {
      techniques: isLate
        ? ["sam-set-than", "thuat-rong-nuoc", "lua-thien-thach", "con-gio-hoan-hy"]
        : ["thuat-rong-nuoc", "cau-bao-to", "loc-xoay-gao-thet", "lua-thien-thach"],
      arcana: isLate
        ? ["thi-trien-tuc-thi", "bi-thuat-sam-set", "hao-quang-bat-on", "ma-luc-tuon-trao"]
        : ["bi-thuat-sam-set", "hao-quang-bat-on", "nguyen-to-hoa-hop", "ma-luc-tuon-trao"],
      mainFantomonId,
    };
  }

  if (classBranch === "sage") {
    const mainFantomonId = !isLate
      ? isWhale
        ? "umbravex"
        : archetypeIdx === 0
          ? "dewdrop"
          : "sylvaerie"
      : isWhale
        ? "nyxarchon"
        : isMid
          ? "pandarial"
          : "umbravex";
    return {
      techniques: isLate
        ? ["hinh-nhan-ket-noi", "bung-no-ma-luc", "dan-bong-toi", "bong-toi-ket-thuc"]
        : ["bung-no-ma-luc", "dan-bong-toi", "ban-tay-vuc-tham", "va-cham-bong-toi"],
      arcana: ["an-mon-bong-toi", "bao-thu-bong-toi", "tai-uong-lien-ket", "ma-luc-tuon-trao"],
      mainFantomonId,
    };
  }

  if (classBranch === "duelist") {
    const mainFantomonId = !isLate
      ? isWhale
        ? "flareclaw"
        : archetypeIdx === 0
          ? "emberpup"
          : "zeioletus"
      : isWhale
        ? "nyxarchon"
        : isMid
          ? "pandarial"
          : "flareclaw";
    return {
      techniques: isLate
        ? ["huyet-chien-soi-suc", "lien-hoan-su-tu", "kiem-hut-hon", "tram-phan-quyet-toi-thuong"]
        : ["huyet-chien-soi-suc", "lien-hoan-su-tu", "kiem-hut-hon", "lien-tram-toc-do"],
      arcana: isLate
        ? ["luoi-dao-phan-quyet", "cuong-bao-chi-mang", "nhip-danh-lien-hoan", "hoa-hon-bung-chay"]
        : ["luoi-dao-phan-quyet", "cuong-bao-chi-mang", "nhip-danh-lien-hoan", "y-chi-xuyen-giap"],
      mainFantomonId,
    };
  }

  // Knight
  const mainFantomonId = !isLate
    ? isWhale
      ? "ironback"
      : "armopi"
    : isWhale
      ? "aegiswing"
      : isMid
        ? "pandarial"
        : "ironback";
  return {
    techniques: isLate
      ? ["dung-khi-dang-trao", "nhay-dap-pha-giap", "khien-linh-quang-ho", "tram-pha-tinh"]
      : ["dung-khi-dang-trao", "nhay-dap-pha-giap", "khien-linh-quang-ho", "vong-bao-ho"],
    arcana: [
      "phan-xa-vector",
      "tinh-thong-chan-don",
      "giap-sat-kien-co",
      "hoi-phuc-khi-chan",
    ],
    mainFantomonId,
  };
}

function generateSeedProfiles(): TopServerProfile[] {
  const classes: ClassBranchSlug[] = ["sorcerer", "sage", "duelist", "knight"];
  const tiers: TierId[] = ["T1", "T2", "T3", "T4"];
  const profiles: TopServerProfile[] = [];

  const tierBaseCrit: Record<TierId, number> = { T1: 16, T2: 28, T3: 46, T4: 58 };
  const tierBaseCritDmg: Record<TierId, number> = { T1: 55, T2: 80, T3: 120, T4: 155 };
  const tierBaseAcc: Record<TierId, number> = { T1: 14, T2: 20, T3: 27, T4: 33 };
  const tierBaseMastery: Record<TierId, number> = { T1: 420, T2: 1150, T3: 3200, T4: 5600 };
  const tierBaseHarmony: Record<TierId, number> = { T1: 220, T2: 720, T3: 1950, T4: 3600 };
  const tierBossSpd: Record<TierId, number> = { T1: 3800, T2: 6800, T3: 19600, T4: 27600 };

  let globalIndex = 0;

  for (const classBranch of classes) {
    let classCounter = 0;
    for (const tier of tiers) {
      const stageConfigs = TIER_LEVEL_DAYS[tier];
      for (let archIdx = 0; archIdx < ARCHETYPES.length; archIdx++) {
        const arch = ARCHETYPES[archIdx];
        const stage = stageConfigs[archIdx];
        const serverNum = (globalIndex % 20) + 1;
        const serverTag = `S${serverNum}`;
        const prefix = CHARACTER_PREFIXES[classBranch][classCounter].trim();
        const characterName = `${prefix}•${arch.rankSuffix}`.slice(0, 32);

        const baseLc = expectedBaselineLc(stage.level);
        const combatPower = Math.round(baseLc * arch.lcMult);
        const rawExpectedAtk = expectedBaselineAtk(stage.level, combatPower);
        const isKnight = classBranch === "knight";
        const isDuelist = classBranch === "duelist";

        const atkFlat = Math.round(
          rawExpectedAtk * (isKnight ? 0.74 : 1.0) * arch.atkQuality
        );
        const defFlat = Math.round(
          rawExpectedAtk * (isKnight ? 1.05 : 0.48) * (0.95 + archIdx * 0.05)
        );
        const hpFlat = Math.round(
          rawExpectedAtk * (isKnight ? 21 : 12.5) * (0.94 + archIdx * 0.06)
        );

        const bossSpd = tierBossSpd[tier];
        const playerSpd = Math.round(bossSpd * (1.18 + archIdx * 0.09));

        const critRatePct = isKnight
          ? Math.min(60, Math.round(14 + archIdx * 4))
          : Math.min(92, tierBaseCrit[tier] + arch.critBonus);
        const critDmgPct = isKnight
          ? 65 + archIdx * 10
          : tierBaseCritDmg[tier] + arch.critDmgBonus;
        const accuracyPct = isKnight
          ? 16 + archIdx * 3
          : Math.min(75, tierBaseAcc[tier] + arch.accBonus);
        const blockRatePct = isKnight
          ? Math.min(138, (tier === "T1" ? 48 : 66) + archIdx * 11)
          : 10 + archIdx * 2;

        const primaryMastery = Math.round(tierBaseMastery[tier] * arch.masteryMult);
        const elementalMasteryFlat = isDuelist || isKnight ? Math.round(primaryMastery * 0.2) : primaryMastery;
        const physicalMasteryFlat = isDuelist || isKnight ? primaryMastery : Math.round(primaryMastery * 0.2);
        const elementalMasteryPct = Math.round((elementalMasteryFlat / Math.max(1800, Math.min(100, stage.level) * 110)) * 100);

        const mainHarmony = Math.round(tierBaseHarmony[tier] * arch.harmonyMult);
        const offHarmony = Math.round(mainHarmony * 0.22);

        const harmonyLight = classBranch === "sorcerer" || isKnight ? mainHarmony : offHarmony;
        const harmonyDark = classBranch === "sage" ? mainHarmony : offHarmony;
        const harmonyFire = classBranch === "duelist" ? mainHarmony : offHarmony;
        const harmonyWater = offHarmony;
        const harmonyWind = Math.round(mainHarmony * 0.28);

        const buffDmgPct = 6 + (tier === "T1" ? 2 : tier === "T2" ? 6 : tier === "T3" ? 12 : 18) + archIdx * 3;
        const monsterDmgPct = 4 + (tier === "T1" ? 2 : tier === "T2" ? 5 : tier === "T3" ? 10 : 15) + archIdx * 2;
        const dmgResPct = (isKnight ? 18 : 8) + archIdx * 3 + (tier === "T4" ? 8 : 0);

        const loadout = buildLoadout(classBranch, tier, archIdx);

        const stats: PowerAuditInput = {
          level: stage.level,
          combatPower,
          serverDay: stage.serverDay,
          classBranch,
          budget: arch.spendTier,
          currentMap: stage.mapVi,
          totalClassLevel: tier === "T1" ? 24 : tier === "T2" ? 48 : tier === "T3" ? 78 : 108,
          t2ClassLevel: tier === "T1" ? 0 : tier === "T2" ? 16 : 28,
          atkFlat,
          defFlat,
          hpFlat,
          playerSpd,
          bossSpd,
          critRatePct,
          critDmgPct,
          critResPct: 12 + archIdx * 3,
          blockRatePct,
          blockDmgResPct: 100,
          accuracyPct,
          buffDmgPct,
          dmgResPct,
          healBuffPct: 0,
          monsterDmgPct,
          monsterDmgResPct: isKnight ? 16 : 9,
          effectHitFlat: classBranch === "sage" ? Math.round(primaryMastery * 0.45) : Math.round(primaryMastery * 0.2),
          effectResFlat: Math.round(primaryMastery * 0.22),
          elementalMasteryFlat,
          elementalMasteryPct,
          elementalResFlat: Math.round(defFlat * 0.09),
          physicalMasteryFlat,
          physicalResFlat: Math.round(defFlat * 0.09),
          harmonyWind,
          harmonyWater,
          harmonyFire,
          harmonyLight,
          harmonyDark,
          equippedLoadout: loadout,
          characterName,
          serverTag,
          stellatie: 0,
          skillTickets: 0,
          dawnium: 3500 + archIdx * 1200,
          fateFruits: 240,
          petCrystals: isKnight || archIdx >= 3 ? 120 : 60,
          aurodrasilEnergy: 3240,
          spareGearShards: 0,
          relicRollPct: 65 + archIdx * 6,
        };

        // Calibrated effective combat score matching physics damage scaling
        const targetDef = stage.level * 380;
        const baseHit = (atkFlat * atkFlat) / Math.max(1, atkFlat + targetDef);
        const mhFactor = 1 + mainHarmony / 5500 + primaryMastery / Math.max(1800, Math.min(100, stage.level) * 110);
        const critFactor = 1 + (critRatePct / 100) * (critDmgPct / 100);
        const knightTankBonus = isKnight ? 1.45 + blockRatePct / 180 : 1.0;
        const effectiveDpsScore = Math.round(
          baseHit * mhFactor * critFactor * (1 + (buffDmgPct + monsterDmgPct) / 100) * knightTankBonus
        );

        profiles.push({
          id: `seed-${classBranch}-${tier.toLowerCase()}-${arch.spendTier}-${archIdx + 1}`,
          characterName,
          serverTag,
          classBranch,
          spendTier: arch.spendTier,
          tier,
          level: stage.level,
          serverDay: stage.serverDay,
          combatPower,
          stats,
          loadout,
          effectiveDpsScore,
          cpEfficiencyScore: arch.cpEfficiency,
          isSeed: true,
          updatedAt: "2026-12-23T08:00:00.000Z",
        });

        classCounter++;
        globalIndex++;
      }
    }
  }

  return profiles;
}

export const SEED_TOP_SERVER_PROFILES: TopServerProfile[] = generateSeedProfiles();
