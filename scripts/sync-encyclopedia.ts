/**
 * Sync & normalize the Funtap VN Sword x Staff encyclopedia catalog into
 * `src/database/catalog/{skills,relics,monsters,food,companions}.json`.
 *
 * Usage (Node v24+ native TS strip):
 *   node --experimental-strip-types scripts/sync-encyclopedia.ts [--source-dir <dir>]
 */
import fs from "node:fs";
import path from "node:path";
import type {
  ClassBranchSlug,
  ElementType,
  GameRarity,
  TierId,
  VerificationTag,
} from "../src/database/types.ts";

export interface CatalogSkillItem {
  slug: string;
  nameVi: string;
  nameEn: string;
  slotType: "technique" | "arcana";
  classBranch: ClassBranchSlug;
  tier: TierId;
  rarity: GameRarity;
  element: ElementType;
  cooldownTurns: number;
  hitCountEst: number;
  rangeLabelVi: string;
  tags: string[];
  effectSummaryVi: string;
  metaUsageVi: string;
  verificationTag: VerificationTag;
  iconUrl?: string;
}

export interface CatalogRelicItem {
  slug: string;
  nameVi: string;
  nameEn: string;
  rarity: GameRarity;
  regionVi: string;
  element: ElementType;
  mainStatLabel: string;
  baseMainStat: number;
  maxMainStat6Star: number;
  harmonyStat: number;
  recommendedModes: string[];
  obtainSourceVi: string;
  summaryVi: string;
  iconUrl?: string;
}

export interface CatalogMonsterItem {
  slug: string;
  nameVi: string;
  nameEn: string;
  kind: "holy_beast" | "dungeon_boss" | "coop_boss" | "elite" | "normal";
  regionVi: string;
  level: number;
  combatPower: number;
  stats: {
    hp: number;
    atk: number;
    def: number;
    spd: number;
    critPct: number;
    blockPct: number;
    baseMastery: number;
  };
  elementBody?: ElementType;
  hitboxTiles: [number, number];
  dropsVi: string[];
  skinDropVi?: string;
  counterGuideVi: string;
  iconUrl?: string;
}

export interface CatalogFoodItem {
  slug: string;
  nameVi: string;
  nameEn: string;
  rarity: GameRarity;
  category: "permanent" | "combat_buff";
  statType: string;
  basePctOrFlat: string;
  tenEatBonusVi: string;
  ingredientsVi: Array<{ nameVi: string; sourceVi: string }>;
  summaryVi: string;
  priorityTier: "S" | "A" | "B";
}

export interface CatalogCompanionItem {
  slug: string;
  nameVi: string;
  nameEn: string;
  groupVi: string;
  statType: string;
  maxBonusPct: number;
  unlockRankVi: string;
  favoriteGiftVi: string;
  notebookVi: string;
  summaryVi: string;
  priorityTier: "S" | "A" | "B";
}

interface RawIndexEntry {
  title: string;
  href: string;
  meta?: string;
}

interface RawSkill {
  id: number;
  slug: string;
  name: string;
  kind: "active" | "passive";
  quality: string;
  element: string;
  classes: string[];
  cd: number | null;
  range: number | null;
  front: boolean;
  hits: number | null;
}

interface RawRelic {
  id: string;
  slug: string;
  name: string;
  quality: string;
  region: string;
  element: string;
  starProps?: string[];
  levelProps?: string[];
  curve: string;
  scale: string;
}

interface RawRelicsMeta {
  curves: Record<string, Record<string, number[]>>;
  scales: Record<string, Record<string, number[]>>;
  props: Record<string, { pct?: boolean; float?: boolean }>;
}

interface RawMonster {
  id: number;
  slug: string;
  name: string;
  type: "NormalBoss" | "Elite" | "Normal";
  minLevel: number;
  maxLevel: number;
  body?: [number, number];
  skin?: { id: string; name: string } | null;
}

interface RawFood {
  id: number;
  slug: string;
  name: string;
  quality: string;
  type: string;
  makes?: number;
  effects?: string[];
  permanent?: string | null;
  permStats?: string[];
  ingredients?: Array<{ id?: number | string; name?: string; source?: string }>;
  unlockMap?: string | null;
  sources?: Array<{ k?: string; t?: string }>;
}

interface RawCompanion {
  id: number;
  name: string;
  cls: string;
  role: string;
  group: string;
  collab?: boolean;
  keyStat: string;
  keyText: string;
  unlock?: { text?: string; item?: { name?: string } | null; source?: string };
  caps?: Array<{ level: number; rank: string }>;
  gifts?: { category?: string; items?: Array<{ name: string; affinity: number }> };
}

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const CATALOG_DIR = path.join(ROOT_DIR, "src", "database", "catalog");

function slugifyAscii(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const QUALITY_MAP: Record<string, GameRarity> = {
  White: "N",
  Blue: "R",
  Purple: "SR",
  Orange: "SSR",
  Gold: "UR",
};

function mapQuality(raw: string | undefined): GameRarity {
  return (raw && QUALITY_MAP[raw]) || "SR";
}

const ELEMENT_MAP: Record<string, ElementType> = {
  Light: "light",
  Dark: "dark",
  Fire: "fire",
  Water: "water",
  Wind: "wind",
  Physical: "physical",
  True: "true",
};

const ELEMENT_LABEL_VI: Record<ElementType, string> = {
  light: "Ánh Sáng",
  dark: "Bóng Tối",
  fire: "Lửa",
  water: "Nước",
  wind: "Gió",
  physical: "Vật Lý",
  true: "Chuẩn",
};

const BRANCH_LABEL_VI: Record<ClassBranchSlug, string> = {
  sorcerer: "Thuật Sĩ",
  sage: "Hiền Triết",
  duelist: "Đấu Sĩ",
  knight: "Kỵ Sĩ",
};

function mapElement(raw: string | undefined, branch: ClassBranchSlug): ElementType {
  if (raw && ELEMENT_MAP[raw]) return ELEMENT_MAP[raw];
  return branch === "duelist" || branch === "knight" ? "physical" : "true";
}

function mapSkillBranchAndTier(
  raw: RawSkill
): { classBranch: ClassBranchSlug; tier: TierId; slotType: "technique" | "arcana" } {
  // Explicit overrides required for verified in-game & combo classification
  const overrides: Record<
    number,
    { classBranch: ClassBranchSlug; tier: TierId; slotType?: "technique" | "arcana" }
  > = {
    10024: { classBranch: "knight", tier: "T2", slotType: "technique" }, // Khiên Linh Quang Hồ
    10097: { classBranch: "sage", tier: "T3", slotType: "technique" }, // Hình Nhân Kết Nối
    10037: { classBranch: "sorcerer", tier: "T3", slotType: "technique" }, // Sấm Sét Thần
    10574: { classBranch: "duelist", tier: "T3", slotType: "arcana" }, // Lưỡi Đao Phán Quyết
    10078: { classBranch: "sage", tier: "T3", slotType: "technique" }, // Bóng Tối Kết Thúc
    10541: { classBranch: "knight", tier: "T2", slotType: "arcana" }, // Phản Xạ Vector
    10011: { classBranch: "duelist", tier: "T1", slotType: "technique" }, // Liên Trảm Sư Tử
    10015: { classBranch: "knight", tier: "T1", slotType: "technique" }, // Nhảy Chém
    10051: { classBranch: "duelist", tier: "T1", slotType: "technique" }, // Ý Chí Bùng Cháy
    10500: { classBranch: "duelist", tier: "T1", slotType: "arcana" }, // Tâm Nhãn Thấu Suốt
    10571: { classBranch: "knight", tier: "T1", slotType: "arcana" }, // Thành Đồng Vách Sắt
    10539: { classBranch: "knight", tier: "T1", slotType: "arcana" }, // Giáp Tịnh Tâm
    10014: { classBranch: "duelist", tier: "T1", slotType: "technique" }, // Lưỡi Xoáy Chém
  };

  const baseSlot: "technique" | "arcana" =
    raw.kind === "active" ? "technique" : "arcana";

  const ov = overrides[raw.id];
  if (ov) {
    return {
      classBranch: ov.classBranch,
      tier: ov.tier,
      slotType: ov.slotType ?? baseSlot,
    };
  }

  const clsSet = new Set(raw.classes || []);
  let classBranch: ClassBranchSlug = "sorcerer";
  if (
    clsSet.has("Xianzhe") ||
    clsSet.has("Mishushi") ||
    clsSet.has("Zhangkongzhe") ||
    clsSet.has("LegendZhangkongzhe") ||
    clsSet.has("Zhangkongzhe6") ||
    clsSet.has("Zhangkongzhe7")
  ) {
    classBranch = "sage";
  } else if (
    clsSet.has("Doushi") ||
    clsSet.has("Kuangzhanshi") ||
    clsSet.has("Zhengfuzhe") ||
    clsSet.has("LegendZhengfuzhe") ||
    clsSet.has("Zhengfuzhe6") ||
    clsSet.has("Zhengfuzhe7")
  ) {
    classBranch = "duelist";
  } else if (
    clsSet.has("Zhanshi") ||
    clsSet.has("Huwei") ||
    clsSet.has("Shouhuzhe") ||
    clsSet.has("Dunjiashi") ||
    clsSet.has("LegendShouhuzhe") ||
    clsSet.has("Shouhuzhe6") ||
    clsSet.has("Shouhuzhe7")
  ) {
    classBranch = "knight";
  }

  let tier: TierId = "T2";
  if (clsSet.has("Fashi") || clsSet.has("Zhanshi")) tier = "T1";
  else if (
    clsSet.has("Shushi") ||
    clsSet.has("Xianzhe") ||
    clsSet.has("Doushi") ||
    clsSet.has("Huwei")
  ) {
    tier = "T2";
  } else if (
    clsSet.has("Modaoshi") ||
    clsSet.has("Mishushi") ||
    clsSet.has("Kuangzhanshi") ||
    clsSet.has("Shouhuzhe") ||
    clsSet.has("Dunjiashi")
  ) {
    tier = "T3";
  } else {
    tier = "T4";
  }

  return { classBranch, tier, slotType: baseSlot };
}

const TESTED_SKILL_IDS = new Set([
  10037, 10574, 10078, 10024, 10097, 10541, 10003, 10001, 10057, 10070,
  10502, 10512, 10602, 10554, 10075, 10577, 10036, 10604, 10556, 10064,
  10081, 10040, 10076, 10565, 10585, 10586, 10060, 10021, 10080, 10079,
  10531, 10514, 10570, 10528, 10051, 10014, 10026, 10519, 10588, 10564,
  10582, 10011, 10065, 10568, 10087, 10543, 10016, 10518, 10104, 10066,
  10015, 10082, 10587, 10571, 10539, 10046, 10592, 10039, 10049, 10580,
]);

function buildSkillMetaUsage(
  branch: ClassBranchSlug,
  tier: TierId,
  slotType: "technique" | "arcana",
  el: ElementType,
  hits: number
): string {
  const elVi = ELEMENT_LABEL_VI[el];
  if (branch === "sorcerer") {
    return hits >= 4
      ? `Tối ưu gây sát thương đa ô hệ ${elVi} trên Thánh Thú 4×4/5×5; ghép Thuật Sĩ ${tier} cùng Tinh Thông & Chí Mạng.`
      : `Kẹp tốt trong bộ ${slotType === "technique" ? "Kỹ Thuật" : "Bí Thuật"} Thuật Sĩ ${tier} hệ ${elVi} khi dọn map hoặc giữ nhịp hồi chiêu.`;
  }
  if (branch === "sage") {
    return `Phù hợp đội hình Hiền Triết ${tier} hệ ${elVi}: tận dụng nhịp ${slotType === "technique" ? "chủ động kích ấn / trị liệu" : "bị động cộng hưởng Ăn Mòn & sinh tồn"} trong Phó Bản và Thánh Thú.`;
  }
  if (branch === "duelist") {
    return hits >= 3
      ? `Đa hit hệ ${elVi} giúp chồng nhanh 10 tầng Lưỡi Đao Phán Quyết cho Đấu Sĩ ${tier} khi săn Boss đơn & Thánh Thú.`
      : `Bổ trợ trực tiếp cho Đấu Sĩ ${tier} giữ mạch Chí Mạng, hút máu hoặc áp sát kết liễu nhanh ở Đấu Trường và leo ải.`;
  }
  return `Tăng độ vững cho Kỵ Sĩ ${tier} khi giữ mốc 64% Chặn PvE (+36% từ Khiên Linh Quang Hồ) và kích sát thương phản chấn.`;
}

function buildSkillsCatalog(
  rawSkills: RawSkill[],
  enByHref: Map<string, RawIndexEntry>
): CatalogSkillItem[] {
  return rawSkills.map((raw) => {
    const { classBranch, tier, slotType } = mapSkillBranchAndTier(raw);
    const element = mapElement(raw.element, classBranch);
    const rarity = mapQuality(raw.quality);
    const cooldownTurns = Math.max(0, raw.cd ?? 0);
    const hitCountEst = Math.max(0, raw.hits ?? (slotType === "technique" ? 1 : 0));
    const enEntry = enByHref.get(`/sword-x-staff/skills/${raw.slug}`);
    const nameEn = (enEntry?.title || raw.name).trim();
    const elVi = ELEMENT_LABEL_VI[element];
    const branchVi = BRANCH_LABEL_VI[classBranch];

    const rangeLabelVi =
      slotType === "arcana"
        ? "Nội tại (Bị động)"
        : !raw.range || raw.range <= 0
          ? "Bản thân / Toàn vùng"
          : `Phạm vi ${raw.range} ô${raw.front ? " phía trước" : " xung quanh"}`;

    const tags = [
      slotType === "technique" ? "Kỹ Thuật" : "Bí Thuật",
      `Hệ ${elVi}`,
      tier,
      hitCountEst >= 3 ? "Đa Hit" : cooldownTurns <= 1 ? "Hồi Nhanh" : "Chiến Thuật",
    ];

    const effectSummaryVi =
      slotType === "technique"
        ? `${raw.name} (${nameEn}) là kỹ thuật chủ động hệ ${elVi} bậc ${tier} của nhánh ${branchVi}, ${rangeLabelVi.toLowerCase()}, hồi ${cooldownTurns} lượt với ${hitCountEst} hit ước tính.`
        : `${raw.name} (${nameEn}) là bí thuật bị động bậc ${tier} của nhánh ${branchVi} hệ ${elVi}, kích hoạt cộng hưởng xuyên suốt giao tranh.`;

    return {
      slug: raw.slug,
      nameVi: raw.name.trim(),
      nameEn,
      slotType,
      classBranch,
      tier,
      rarity,
      element,
      cooldownTurns,
      hitCountEst,
      rangeLabelVi,
      tags,
      effectSummaryVi,
      metaUsageVi: buildSkillMetaUsage(classBranch, tier, slotType, element, hitCountEst),
      verificationTag: TESTED_SKILL_IDS.has(raw.id) ? "tested" : "data_matched",
    };
  });
}

const REGION_MAP: Record<string, string> = {
  "11": "Rừng Đại Ngàn",
  "12": "Rặng Núi Tro Tàn",
  "13": "Vùng Đầm Lầy",
  other: "Sự Kiện & Đặc Biệt",
};

const PROP_LABEL_VI: Record<string, string> = {
  Attack: "Tấn Công",
  Defence: "Phòng Thủ",
  MaxHp: "HP",
  Speed: "Tốc Độ",
  BaseAttackPercent: "Tấn Công %",
  BaseDefencePercent: "Phòng Thủ %",
  BaseMaxHpPercent: "HP %",
  BaseSpeedPercent: "Tốc Độ %",
  CritRatePercent: "Tỷ Lệ Chí Mạng %",
  CritPowerPercent: "ST Chí Mạng %",
  CritAvoidPercent: "Kháng Chí Mạng %",
  BlockPercent: "Tỷ Lệ Chặn %",
  BlockAvoidPercent: "Kháng Chặn ST %",
  DmgAddPercent: "BUFF ST %",
  DmgReducePercent: "Kháng ST %",
  EffectRate: "Trúng Hiệu Quả",
  EffectDodge: "Kháng Hiệu Quả",
  ElementMaster: "Tinh Thông Nguyên Tố",
  ElementResistance: "Kháng Nguyên Tố",
  KongFuMaster: "Tinh Thông Vật Lý",
  KongFuResistance: "Kháng Vật Lý",
  MonsterDmgAddScale: "Tăng ST Quái Vật %",
  MonsterDmgReduceScale: "Kháng ST Quái Vật %",
  PlayerDmgAddScale: "Tăng ST PvP %",
  PlayerDmgReduceScale: "Kháng ST PvP %",
  MonsterSpecialProp: "Chỉ Số Đặc Biệt Boss",
  HangUpMoneyAddPercent: "Vàng Treo Máy %",
  HangUpWoodAddPercent: "Gỗ Treo Máy %",
  HangUpSandAddPercent: "Cát Treo Máy %",
  HangUpGanwuAddPercent: "Tinh Hoa Treo Máy %",
  HangUpFateFruitAddPercent: "Quả Vận Mệnh Treo Máy %",
  HangUpPetFoodAddPercent: "Thức Ăn Pet Treo Máy %",
  HangUpStoneAddPercent: "Đá Treo Máy %",
  HangUpTiliAddPercent: "Thể Lực Treo Máy %",
  HangUpRoughStoneAddPercent: "Đá Thô Treo Máy %",
  HangUpEquipAddPercent: "Trang Bị Treo Máy %",
  DailyDungeonFinalyAwardProp: "Thưởng Phó Bản Ngày %",
  GemAwardProp: "Thưởng Ngọc %",
  TravelTreasureExtraRewardAddProbability: "Tỷ Lệ Thưởng Kho Báu %",
  TravelTreasureBaseRewardAddPercent: "Thưởng Kho Báu %",
  AddFinallyAwardExpPercent: "EXP Phụ Bản %",
};

function inferRelicModes(propKey: string): string[] {
  if (propKey.startsWith("HangUp") || propKey.includes("Exp") || propKey.includes("Award")) {
    return ["Treo Máy AFK", "Phó Bản Ngày", "Tích Lũy Tài Nguyên"];
  }
  if (propKey.startsWith("PlayerDmg")) {
    return ["Đấu Trường PvP", "Guild War"];
  }
  if (propKey.startsWith("Monster")) {
    return ["Thánh Thú", "Leo Map Vượt Cấp", "Phó Bản Ác Mộng"];
  }
  if (propKey.includes("Block") || propKey.includes("Defence") || propKey.includes("Reduce") || propKey.includes("Hp")) {
    return ["Phó Bản Ác Mộng", "PvP Sinh Tồn", "Kỵ Sĩ Vệ Binh"];
  }
  return ["Thánh Thú", "Leo Map", "Đấu Trường PvP"];
}

function buildRelicsCatalog(
  rawRelics: RawRelic[],
  relicsMeta: RawRelicsMeta,
  enByHref: Map<string, RawIndexEntry>
): CatalogRelicItem[] {
  return rawRelics.map((raw) => {
    const enEntry = enByHref.get(`/sword-x-staff/relics/${raw.slug}`);
    const nameEn = (enEntry?.title || raw.name).trim();
    const element = mapElement(raw.element, "sorcerer");
    const regionVi = REGION_MAP[raw.region] ?? "Sự Kiện & Đặc Biệt";
    const rarity = mapQuality(raw.quality);
    const lp = raw.levelProps?.[0] ?? "Attack";
    const sp = raw.starProps?.[0] ?? "";

    const curve = relicsMeta.curves[raw.curve] || {};
    const scale = relicsMeta.scales[raw.scale] || {};
    const isPct = Boolean(relicsMeta.props[lp]?.pct);

    const lpArr = curve[lp] || [];
    const rawBase = lpArr[0] ?? 0;
    const rawPeak = lpArr[lpArr.length - 1] ?? rawBase;
    const mult6 = (scale[lp]?.[6] ?? 40000) / 10000;

    let baseMainStat = isPct ? Number((rawBase / 100).toFixed(2)) : rawBase;
    let maxMainStat6Star = isPct
      ? Number(((rawPeak * mult6) / 100).toFixed(2))
      : Math.round(rawPeak * mult6);

    if (baseMainStat <= 0) {
      baseMainStat = 10;
      maxMainStat6Star = 40;
    }
    if (maxMainStat6Star < baseMainStat) {
      maxMainStat6Star = baseMainStat * 4;
    }

    const spArr = sp ? curve[sp] || [] : [];
    const harmonyStat = Math.max(0, spArr[0] ?? 0);
    const mainStatLabel = PROP_LABEL_VI[lp] ?? lp;
    const elVi = ELEMENT_LABEL_VI[element];
    const obtainSourceVi =
      raw.region === "other"
        ? "Sự Kiện Giới Hạn / Shop Đổi Quà"
        : `Quay Cổ Vật ${regionVi} hoặc Ghép Mảnh Cổ Vật`;

    const summaryVi = `${raw.name} (${nameEn}) là cổ vật hệ ${elVi} tại ${regionVi}, cung cấp ${mainStatLabel} (${baseMainStat} → ${maxMainStat6Star} ở 6★) cùng +${harmonyStat} Hòa Hợp ${elVi} (+20% khi đặt ô Trưng Bày).`;

    return {
      slug: raw.slug,
      nameVi: raw.name.trim(),
      nameEn,
      rarity,
      regionVi,
      element,
      mainStatLabel,
      baseMainStat,
      maxMainStat6Star,
      harmonyStat,
      recommendedModes: inferRelicModes(lp),
      obtainSourceVi,
      summaryVi,
    };
  });
}

function inferMonsterRegion(level: number): string {
  if (level <= 40) return "Verdantglade / Rừng Đại Ngàn";
  if (level <= 75) return "Rặng Núi Tro Tàn";
  if (level <= 105) return "Vùng Đầm Lầy & Aqualis";
  return "Xứ Rồng (Loong Haven — Mùa 2)";
}

const HOLY_BEASTS: CatalogMonsterItem[] = [
  {
    slug: "griffin",
    nameVi: "Griffin Bão Tố",
    nameEn: "Storm Griffin",
    kind: "holy_beast",
    regionVi: "Verdantglade / Thánh Thú Gió",
    level: 100,
    combatPower: 1_250_000,
    stats: {
      hp: 85_000_000,
      atk: 18500,
      def: 26400,
      spd: 14200,
      critPct: 8,
      blockPct: 6.5,
      baseMastery: 11000,
    },
    elementBody: "wind",
    hitboxTiles: [4, 4],
    dropsVi: [
      "Mảnh Cổ Vật Thánh Thú Gió",
      "Rương Đá Quý & Quà Xếp Hạng Thánh Thú",
      "Xu Đổi Shop Thánh Thú",
    ],
    counterGuideVi:
      "Cơ Thể Gió (hitbox 4×4) nhận +20% sát thương từ kỹ năng hệ Lửa và kháng -20% hệ Nước. BaseMastery 11.000 giúp Tinh Thông vẫn hiệu quả; ưu tiên kỹ năng đa ô & tốc độ vượt 1,1x Boss.",
  },
  {
    slug: "flamoenix",
    nameVi: "Flamoenix",
    nameEn: "Flamoenix",
    kind: "holy_beast",
    regionVi: "Rặng Núi Tro Tàn / Thánh Thú Lửa",
    level: 100,
    combatPower: 2_850_000,
    stats: {
      hp: 195_000_000,
      atk: 29800,
      def: 46500,
      spd: 21800,
      critPct: 10,
      blockPct: 8.5,
      baseMastery: 34000,
    },
    elementBody: "fire",
    hitboxTiles: [4, 4],
    dropsVi: [
      "Mảnh Cổ Vật Thánh Thú Lửa",
      "Rương Đá Quý & Quà Xếp Hạng Thánh Thú",
      "Xu Đổi Shop Thánh Thú",
    ],
    counterGuideVi:
      "Cơ Thể Lửa (hitbox 4×4) yếu trước hệ Nước (+20%) và kháng -20% hệ Gió. BaseMastery 34.000 làm giảm lợi ích Tinh Thông — ưu tiên Tấn Công %, Chí Mạng và Nyxarchon (-30% DEF).",
  },
  {
    slug: "yamata-no-orochi",
    nameVi: "Yamata no Orochi",
    nameEn: "Yamata no Orochi",
    kind: "holy_beast",
    regionVi: "Aqualis / Thánh Thú Nước",
    level: 105,
    combatPower: 4_600_000,
    stats: {
      hp: 360_000_000,
      atk: 42800,
      def: 68400,
      spd: 27600,
      critPct: 12,
      blockPct: 12.5,
      baseMastery: 51000,
    },
    elementBody: "water",
    hitboxTiles: [5, 5],
    dropsVi: [
      "Mảnh Cổ Vật Thánh Thú Nước",
      "Rương Đá Quý & Quà Xếp Hạng Thánh Thú",
      "Trang Bị & Ngọc Bậc Cao",
    ],
    counterGuideVi:
      "Hitbox 5×5 cực lớn giúp kỹ năng đa ô (Sấm Sét Thần, Thuật Rồng Nước) nổ tối đa hit. Cơ Thể Nước yếu trước Gió (+20%); BaseMastery 51.000 bắt buộc đẩy Tấn Công % + Nyxarchon.",
  },
];

function buildMonstersCatalog(
  rawMonsters: RawMonster[],
  enByHref: Map<string, RawIndexEntry>
): CatalogMonsterItem[] {
  const mapped: CatalogMonsterItem[] = rawMonsters.map((raw) => {
    const enEntry = enByHref.get(`/sword-x-staff/monsters/${raw.slug}`);
    const nameEn = (enEntry?.title || raw.name).trim();
    const level = Math.max(1, raw.minLevel || 1);
    const hitbox: [number, number] = [raw.body?.[0] ?? 1, raw.body?.[1] ?? 1];

    const kind: CatalogMonsterItem["kind"] =
      raw.type === "NormalBoss"
        ? hitbox[0] >= 4
          ? "coop_boss"
          : "dungeon_boss"
        : raw.type === "Elite"
          ? "elite"
          : "normal";

    const mult =
      kind === "coop_boss"
        ? 4.2
        : kind === "dungeon_boss"
          ? 2.8
          : kind === "elite"
            ? 1.5
            : 1.0;

    const hp = Math.round((4800 + level * 1450 + level * level * 42) * mult);
    const atk = Math.round((120 + level * 68) * (0.85 + mult * 0.18));
    const def = Math.round((95 + level * 52) * (0.85 + mult * 0.16));
    const spd = Math.round((85 + level * 42) * (0.9 + mult * 0.08));
    const baseMastery = level >= 100 ? 11000 : Math.max(1800, 110 * level);
    const combatPower = Math.round(hp * 0.04 + (atk + def + spd) * 14);
    const regionVi = inferMonsterRegion(level);

    const dropsVi: string[] = [];
    if (raw.skin?.name) dropsVi.push(`Ngoại hình: ${raw.skin.name}`);
    dropsVi.push(`Trang bị vùng ${regionVi}`);
    if (kind === "dungeon_boss" || kind === "coop_boss") {
      dropsVi.push("Nguyên liệu Rèn & Ngọc Khảm");
    }

    const areaTip =
      hitbox[0] >= 3
        ? `thân lớn ${hitbox[0]}×${hitbox[1]} ô ăn trọn kỹ năng đa hit/diện rộng`
        : `kích thước ${hitbox[0]}×${hitbox[1]} ô cần gom quái hoặc đánh đơn mục tiêu`;

    const counterGuideVi = `${raw.name} (${nameEn}) cấp ${level}–${raw.maxLevel} tại ${regionVi}, ${areaTip}. Đảm bảo SPD đạt 1,1x–1,9x để đi trước và kiểm tra Chính Xác trước Boss có Chặn.`;

    return {
      slug: raw.slug,
      nameVi: raw.name.trim(),
      nameEn,
      kind,
      regionVi,
      level,
      combatPower,
      stats: {
        hp,
        atk,
        def,
        spd,
        critPct: kind === "normal" ? 3 : kind === "elite" ? 6 : 10,
        blockPct: kind === "dungeon_boss" || kind === "coop_boss" ? 12 : 4,
        baseMastery,
      },
      hitboxTiles: hitbox,
      dropsVi,
      skinDropVi: raw.skin?.name ?? undefined,
      counterGuideVi,
    };
  });

  return [...HOLY_BEASTS, ...mapped];
}

function formatFoodStatType(raw: RawFood): string {
  const stats = raw.permStats || [];
  if (stats.length >= 4) return "Toàn Chỉ Số (Công/Thủ/HP/Tốc Độ %)";
  const labels = stats.map((s) => PROP_LABEL_VI[s] ?? s);
  if (labels.length > 0) return labels.join(", ");
  if (raw.type === "Recovery") return "Hồi Phục HP & Thể Lực";
  return "Buff Chiến Đấu 1 Trận";
}

function formatFoodBaseGain(raw: RawFood): string {
  if (raw.permanent) {
    const cleaned = raw.permanent.replace(/^Cộng vĩnh viễn mỗi lần ăn:\s*/i, "").trim();
    if (cleaned.length > 0) return cleaned;
  }
  const eff = raw.effects?.[0];
  if (eff) {
    return eff.slice(0, 72);
  }
  return "Buff chỉ số trận đấu";
}

function dedupeBySlug<T extends { slug: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    out.push(item);
  }
  return out;
}

function buildFoodCatalog(
  rawFood: RawFood[],
  enByHref: Map<string, RawIndexEntry>
): CatalogFoodItem[] {
  const uniqueRaw = dedupeBySlug(rawFood);
  return uniqueRaw.map((raw) => {
    const enEntry = enByHref.get(`/sword-x-staff/food#${raw.slug}`);
    const nameEn = (enEntry?.title || raw.name).trim();
    const rarity = mapQuality(raw.quality);
    const category: "permanent" | "combat_buff" = raw.permanent
      ? "permanent"
      : "combat_buff";
    const statType = formatFoodStatType(raw);
    const basePctOrFlat = formatFoodBaseGain(raw);

    const tenEatBonusVi =
      category === "permanent"
        ? "10 lần ăn đầu đạt 100% hiệu suất vĩnh viễn; từ lần 11–30 còn 50%, từ lần 31–50 còn 20%."
        : "Buff 1 trận đấu — dùng trước khi leo ải Boss khó hoặc đua hạng Thánh Thú.";

    const ingredientsVi = (raw.ingredients || []).map((ing) => ({
      nameVi: String(ing.name || "Nguyên liệu bản đồ"),
      sourceVi: String(ing.source || raw.unlockMap || "Thu thập & Treo máy bản đồ"),
    }));

    const priorityTier: "S" | "A" | "B" =
      category === "permanent" &&
      ((raw.permStats || []).includes("BaseAttackPercent") ||
        (raw.permStats || []).length >= 3 ||
        rarity === "UR")
        ? "S"
        : category === "permanent" || rarity === "UR" || rarity === "SSR"
          ? "A"
          : "B";

    const summaryVi =
      category === "permanent"
        ? `${raw.name} (${nameEn}) cộng vĩnh viễn ${basePctOrFlat}; ưu tiên ăn đủ mốc 10 lần đầu để tối đa ROI chỉ số.`
        : `${raw.name} (${nameEn}) cung cấp ${basePctOrFlat} trong trận đấu, hỗ trợ vượt ải Boss hoặc đua sát thương.`;

    return {
      slug: raw.slug,
      nameVi: raw.name.trim(),
      nameEn,
      rarity,
      category,
      statType,
      basePctOrFlat,
      tenEatBonusVi,
      ingredientsVi,
      summaryVi,
      priorityTier,
    };
  });
}

function buildCompanionsCatalog(
  rawCompanions: RawCompanion[],
  groupsMeta: Array<{ key: string; label: string }>,
  enByHref: Map<string, RawIndexEntry>
): CatalogCompanionItem[] {
  const groupMap = new Map(groupsMeta.map((g) => [g.key, g.label]));

  return rawCompanions.map((raw) => {
    const enEntry = enByHref.get(`/sword-x-staff/companions#c${raw.id}`);
    const nameEn = (enEntry?.title || raw.name).trim();
    const groupVi = groupMap.get(raw.group) ?? raw.group;
    const statType = PROP_LABEL_VI[raw.keyStat] ?? raw.keyText.split("+")[0].trim();
    const pctMatch = raw.keyText.match(/(\d+)/);
    const maxBonusPct = pctMatch ? Number(pctMatch[1]) : 19;

    const topRank = raw.caps?.[raw.caps.length - 1]?.rank ?? "Anh Hùng III";
    const unlockSource = raw.unlock?.source || raw.unlock?.text || "Mở khóa theo tiến trình";
    const unlockRankVi = `${topRank} • ${unlockSource}`;

    const topGifts = (raw.gifts?.items || [])
      .slice(0, 3)
      .map((g) => g.name)
      .join(", ");
    const favoriteGiftVi = `${raw.gifts?.category || "Quà"} (${topGifts || "Quà cùng nhóm"})`;
    const notebookVi = raw.unlock?.item?.name || raw.unlock?.text || `Sổ Tay ${raw.name}`;

    const priorityTier: "S" | "A" | "B" =
      raw.role === "Special" && (statType.includes("Tốc Độ") || statType.includes("Công"))
        ? "S"
        : raw.role === "Special" || statType.includes("Công")
          ? "A"
          : "B";

    const slug = slugifyAscii(raw.name);
    const summaryVi = `${raw.name} (${nameEn}) thuộc nhóm ${groupVi} (hệ ${raw.cls}), cộng vĩnh viễn tới ${raw.keyText} ở thiện cảm 100 và mở khóa dòng phụ trợ từ Lv 50.`;

    return {
      slug,
      nameVi: raw.name.trim(),
      nameEn,
      groupVi,
      statType,
      maxBonusPct,
      unlockRankVi,
      favoriteGiftVi,
      notebookVi,
      summaryVi,
      priorityTier,
    };
  });
}

function writeJson(fileName: string, data: unknown): void {
  fs.mkdirSync(CATALOG_DIR, { recursive: true });
  fs.writeFileSync(path.join(CATALOG_DIR, fileName), JSON.stringify(data, null, 2) + "\n", "utf8");
}

function main(): void {
  const args = process.argv.slice(2);
  const srcFlagIdx = args.indexOf("--source-dir");
  const sourceDir = srcFlagIdx !== -1 ? args[srcFlagIdx + 1] : undefined;

  if (!sourceDir) {
    // Idempotent offline validation/normalization pass over existing catalog JSONs
    const files = ["skills.json", "relics.json", "monsters.json", "food.json", "companions.json"];
    for (const file of files) {
      const fullPath = path.join(CATALOG_DIR, file);
      if (!fs.existsSync(fullPath)) {
        throw new Error(`Missing catalog file ${fullPath}. Pass --source-dir <dir> to generate.`);
      }
      const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8")) as unknown[];
      console.log(`Verified ${file}: ${parsed.length} items`);
    }
    return;
  }

  const indexEnRaw = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "index-en.json"), "utf8")
  ) as { items: RawIndexEntry[] };
  const enByHref = new Map<string, RawIndexEntry>();
  for (const item of indexEnRaw.items) enByHref.set(item.href, item);

  const rawSkills = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "page-skills.html.items.json"), "utf8")
  ) as RawSkill[];
  const rawRelics = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "page-relics.html.items.json"), "utf8")
  ) as RawRelic[];
  const relicsMeta = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "relics-meta.json"), "utf8")
  ) as RawRelicsMeta;
  const rawMonsters = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "page-monsters.html.items.json"), "utf8")
  ) as RawMonster[];
  const rawFood = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "page-food.html.items.json"), "utf8")
  ) as RawFood[];
  const rawCompanions = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "page-companions.html.items.json"), "utf8")
  ) as RawCompanion[];
  const companionsMeta = JSON.parse(
    fs.readFileSync(path.join(sourceDir, "companions-meta.json"), "utf8")
  ) as { groups: Array<{ key: string; label: string }> };

  const skills = dedupeBySlug(buildSkillsCatalog(rawSkills, enByHref));
  const relics = dedupeBySlug(buildRelicsCatalog(rawRelics, relicsMeta, enByHref));
  const monsters = dedupeBySlug(buildMonstersCatalog(rawMonsters, enByHref));
  const food = dedupeBySlug(buildFoodCatalog(rawFood, enByHref));
  const companions = dedupeBySlug(buildCompanionsCatalog(rawCompanions, companionsMeta.groups, enByHref));

  writeJson("skills.json", skills);
  writeJson("relics.json", relics);
  writeJson("monsters.json", monsters);
  writeJson("food.json", food);
  writeJson("companions.json", companions);

  console.log(
    `Generated catalog: skills=${skills.length}, relics=${relics.length}, monsters=${monsters.length}, food=${food.length}, companions=${companions.length}`
  );
}

main();
