import type {
  ClassBranchSlug,
  ElementType,
  EncyclopediaCategory,
  GameRarity,
  TierId,
  VerificationTag,
} from "../types";
import { EQUIPMENT_SLOTS } from "../equipment";
import { GEMS } from "../gems";
import { FANTOMONS } from "../fantomons";
import { GIFT_CODES } from "../codes";
import skillsRaw from "./skills.json";
import relicsRaw from "./relics.json";
import monstersRaw from "./monsters.json";
import foodRaw from "./food.json";
import companionsRaw from "./companions.json";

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

export interface UnifiedEncyclopediaEntry {
  category: EncyclopediaCategory;
  slug: string;
  nameVi: string;
  nameEn: string;
  summaryVi: string;
  href: string;
  rarity?: GameRarity;
  element?: ElementType;
  tags: string[];
  iconUrl?: string;
  data:
    | CatalogSkillItem
    | CatalogRelicItem
    | CatalogMonsterItem
    | CatalogFoodItem
    | CatalogCompanionItem
    | (typeof EQUIPMENT_SLOTS)[number]
    | (typeof GEMS)[number]
    | (typeof FANTOMONS)[number]
    | (typeof GIFT_CODES)[number];
}

export const CATALOG_SKILLS: CatalogSkillItem[] = skillsRaw as CatalogSkillItem[];
export const CATALOG_RELICS: CatalogRelicItem[] = relicsRaw as CatalogRelicItem[];
export const CATALOG_MONSTERS: CatalogMonsterItem[] = monstersRaw as CatalogMonsterItem[];
export const CATALOG_FOOD: CatalogFoodItem[] = foodRaw as CatalogFoodItem[];
export const CATALOG_COMPANIONS: CatalogCompanionItem[] =
  companionsRaw as CatalogCompanionItem[];

function normalizeLookupSlug(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Explicit alias map connecting curated CLASS_BRANCHES `skillSlug`s and boss
 * alternate slugs to their canonical catalog entry slugs.
 */
const SKILL_ALIAS_TO_CANONICAL: Record<string, string> = {
  "sam-set-than": "sam-set-than-10037",
  "luoi-dao-phan-quyet": "luoi-dao-phan-quyet-10574",
  "bong-toi-ket-thuc": "bong-toi-ket-thuc-10078",
  "khien-linh-quang-ho": "khien-linh-quang-ho-10024",
  "hinh-nhan-ket-noi": "hinh-nhan-ket-noi-10097",
  "phan-xa-vector": "phan-xa-vector-10541",
  "cau-bao-to": "dan-hoi-gio-10001",
  "loc-xoay-gao-thet": "cuong-phong-gao-thet-10057",
  "lua-thien-thach": "sao-bang-lua-10070",
  "hao-quang-bat-on": "khi-the-bat-on-10512",
  "anh-sang-binh-minh": "tia-sang-binh-minh-10075",
  "chay-sang": "chieu-xa-quang-nang-10577",
  "con-gio-hoan-hy": "long-vu-than-gio-10036",
  "thi-trien-tuc-thi": "tung-niem-nhanh-10604",
  "bung-no-ma-luc": "no-ma-nang-10064",
  "dan-bong-toi": "dan-am-linh-10081",
  "ban-tay-vuc-tham": "tay-vuc-tham-10040",
  "va-cham-bong-toi": "xung-kich-bong-toi-10076",
  "tai-uong-lien-ket": "lien-ket-xui-xeo-10585",
  "bao-thu-bong-toi": "bong-toi-phuc-thu-10586",
  "phuc-lanh-hu-khong": "cau-nguyen-hu-khong-10060",
  "phuc-hoi-rang-ro": "anh-sang-tri-lieu-10021",
  "vat-to-cuong-no": "vat-to-cuong-nhiet-10080",
  "anh-trang-thanh-tay": "thanh-tay-thanh-quang-10079",
  "hoi-sinh": "hoi-sinh-ke-chet-10531",
  "tinh-thong-hoi-phuc": "tinh-thong-tri-lieu-10514",
  "hoi-mau-vuot-tran": "tri-lieu-du-10570",
  "phuc-lanh-man-dem": "ban-phuoc-dem-toi-10528",
  "huyet-chien-soi-suc": "y-chi-bung-chay-10051",
  "tram-loc-xoay": "luoi-xoay-chem-10014",
  "liet-hoa-tram": "tram-lua-10026",
  "kiem-hut-hon": "luoi-dao-hap-thu-10519",
  "cuong-bao-chi-mang": "tinh-thong-chi-mang-10588",
  "nhip-danh-lien-hoan": "quyet-dau-sieu-toc-10564",
  "huyet-khi-ben-bi": "co-the-tram-tran-10582",
  "lien-hoan-su-tu": "lien-tram-su-tu-10011",
  "lien-tram-toc-do": "tram-lien-hoan-nguyet-thuc-10065",
  "y-chi-xuyen-giap": "dot-kich-pha-giap-10568",
  "tram-phan-quyet-toi-thuong": "tram-tuyet-khi-10087",
  "hoa-hon-bung-chay": "khi-the-ruc-chay-10543",
  "dot-kich-anh-chop": "chop-toc-do-10016",
  "tieng-gam-chinh-phuc": "bong-den-khiep-so-10104",
  "dung-khi-dang-trao": "co-vu-tran-dia-10066",
  "nhay-dap-pha-giap": "nhay-chem-10015",
  "kiem-xoay-ho-ve": "vu-dieu-song-nuoc-10082",
  "tinh-thong-chan-don": "tinh-thong-do-don-10587",
  "giap-sat-kien-co": "thanh-dong-vach-sat-10571",
  "hoi-phuc-khi-chan": "giap-tinh-tam-10539",
  "buc-tuong-thep": "y-chi-thep-10592",
  "tram-pha-tinh": "tram-sao-bang-10039",
  "tieng-gam-khieu-khich": "tam-thach-thuc-10049",
  "hao-quang-bao-ho": "loi-the-bao-ho-10580",
};

const MONSTER_ALIAS_TO_CANONICAL: Record<string, string> = {
  "griffin-bao-to": "griffin",
  "griffin-bao-to-3703": "griffin",
  "storm-griffin": "griffin",
  "flamoenix-3704": "flamoenix",
  "yamata-no-orochi-3705": "yamata-no-orochi",
};

function toUnifiedEntries(): Map<EncyclopediaCategory, UnifiedEncyclopediaEntry[]> {
  const map = new Map<EncyclopediaCategory, UnifiedEncyclopediaEntry[]>();

  map.set(
    "skills",
    CATALOG_SKILLS.map((item) => ({
      category: "skills",
      slug: item.slug,
      nameVi: item.nameVi,
      nameEn: item.nameEn,
      summaryVi: item.effectSummaryVi,
      href: `/database/skills/${item.slug}`,
      rarity: item.rarity,
      element: item.element,
      tags: item.tags,
      iconUrl: item.iconUrl,
      data: item,
    }))
  );

  map.set(
    "relics",
    CATALOG_RELICS.map((item) => ({
      category: "relics",
      slug: item.slug,
      nameVi: item.nameVi,
      nameEn: item.nameEn,
      summaryVi: item.summaryVi,
      href: `/database/relics/${item.slug}`,
      rarity: item.rarity,
      element: item.element,
      tags: [item.regionVi, item.mainStatLabel, ...item.recommendedModes],
      iconUrl: item.iconUrl,
      data: item,
    }))
  );

  map.set(
    "monsters",
    CATALOG_MONSTERS.map((item) => ({
      category: "monsters",
      slug: item.slug,
      nameVi: item.nameVi,
      nameEn: item.nameEn,
      summaryVi: item.counterGuideVi,
      href: `/database/monsters/${item.slug}`,
      element: item.elementBody,
      tags: [item.kind, item.regionVi, `${item.hitboxTiles[0]}x${item.hitboxTiles[1]}`],
      iconUrl: item.iconUrl,
      data: item,
    }))
  );

  map.set(
    "equipment",
    EQUIPMENT_SLOTS.map((slot) => ({
      category: "equipment",
      slug: slot.id,
      nameVi: slot.slotVi,
      nameEn: slot.slotEn,
      summaryVi: slot.resonanceTip,
      href: `/database/equipment/${slot.id}`,
      tags: [slot.role, slot.coreStat],
      data: slot,
    }))
  );

  map.set(
    "gems",
    GEMS.map((gem) => ({
      category: "gems",
      slug: gem.slug,
      nameVi: gem.nameVi,
      nameEn: gem.nameEn,
      summaryVi: gem.summaryVi,
      href: `/database/gems/${gem.slug}`,
      rarity: gem.gameRarity,
      element: gem.element,
      tags: [gem.category, gem.primaryStatLabel, ...gem.aliases],
      data: gem,
    }))
  );

  map.set(
    "fantomons",
    FANTOMONS.map((pet) => ({
      category: "fantomons",
      slug: pet.slug,
      nameVi: pet.nameVi,
      nameEn: pet.nameEn,
      summaryVi: pet.summary,
      href: `/database/fantomons/${pet.slug}`,
      rarity: pet.gameRarity,
      element: pet.element,
      tags: [pet.tier, pet.roleVi, ...pet.aliases],
      data: pet,
    }))
  );

  map.set(
    "companions",
    CATALOG_COMPANIONS.map((comp) => ({
      category: "companions",
      slug: comp.slug,
      nameVi: comp.nameVi,
      nameEn: comp.nameEn,
      summaryVi: comp.summaryVi,
      href: `/database/companions/${comp.slug}`,
      tags: [comp.groupVi, comp.statType, comp.priorityTier],
      data: comp,
    }))
  );

  map.set(
    "food",
    CATALOG_FOOD.map((dish) => ({
      category: "food",
      slug: dish.slug,
      nameVi: dish.nameVi,
      nameEn: dish.nameEn,
      summaryVi: dish.summaryVi,
      href: `/database/food/${dish.slug}`,
      rarity: dish.rarity,
      tags: [dish.category, dish.statType, dish.priorityTier],
      data: dish,
    }))
  );

  map.set(
    "codes",
    GIFT_CODES.map((codeItem) => ({
      category: "codes",
      slug: codeItem.id,
      nameVi: `Giftcode ${codeItem.code}`,
      nameEn: `Giftcode ${codeItem.code}`,
      summaryVi: `${codeItem.rewards}${codeItem.note ? ` — ${codeItem.note}` : ""}`,
      href: `/database/codes/${codeItem.id}`,
      tags: [codeItem.status, codeItem.code],
      data: codeItem,
    }))
  );

  return map;
}

const CATEGORY_LISTS = toUnifiedEntries();

function buildSlugLookupMaps(
  lists: Map<EncyclopediaCategory, UnifiedEncyclopediaEntry[]>
): Map<EncyclopediaCategory, Map<string, UnifiedEncyclopediaEntry>> {
  const index = new Map<EncyclopediaCategory, Map<string, UnifiedEncyclopediaEntry>>();

  for (const [category, entries] of lists.entries()) {
    const slugMap = new Map<string, UnifiedEncyclopediaEntry>();

    // Pass 1: Register exact primary slugs
    for (const entry of entries) {
      slugMap.set(entry.slug, entry);
    }

    // Pass 2: Register explicit category aliases
    const explicitAliases =
      category === "skills"
        ? SKILL_ALIAS_TO_CANONICAL
        : category === "monsters"
          ? MONSTER_ALIAS_TO_CANONICAL
          : undefined;

    if (explicitAliases) {
      for (const [alias, canonical] of Object.entries(explicitAliases)) {
        const target = slugMap.get(canonical);
        if (target) slugMap.set(alias, target);
      }
    }

    // Pass 3: Register fallback aliases (base slug without trailing ID, VI/EN normalized slugs, code lowercase)
    for (const entry of entries) {
      const baseSlug = entry.slug.replace(/-\d+$/, "");
      if (baseSlug && !slugMap.has(baseSlug)) {
        slugMap.set(baseSlug, entry);
      }
      const viSlug = normalizeLookupSlug(entry.nameVi);
      if (viSlug && !slugMap.has(viSlug)) {
        slugMap.set(viSlug, entry);
      }
      const enSlug = normalizeLookupSlug(entry.nameEn);
      if (enSlug && !slugMap.has(enSlug)) {
        slugMap.set(enSlug, entry);
      }
      if (category === "codes") {
        const codeText = (entry.data as (typeof GIFT_CODES)[number]).code.toLowerCase();
        if (!slugMap.has(codeText)) slugMap.set(codeText, entry);
      }
    }

    index.set(category, slugMap);
  }

  return index;
}

const CATEGORY_SLUG_MAPS = buildSlugLookupMaps(CATEGORY_LISTS);
const ALL_ENCYCLOPEDIA_ENTRIES: UnifiedEncyclopediaEntry[] = Array.from(
  CATEGORY_LISTS.values()
).flat();

export function getAllEncyclopediaEntries(): UnifiedEncyclopediaEntry[] {
  return ALL_ENCYCLOPEDIA_ENTRIES;
}

export function getEncyclopediaByCategory(
  category: EncyclopediaCategory
): UnifiedEncyclopediaEntry[] {
  return CATEGORY_LISTS.get(category) ?? [];
}

const VALID_ENCYCLOPEDIA_CATEGORIES = new Set<EncyclopediaCategory>([
  "skills",
  "relics",
  "monsters",
  "equipment",
  "gems",
  "fantomons",
  "companions",
  "food",
  "codes",
]);

export function resolveDatabaseRouteEntry(
  category: string,
  slug: string
): UnifiedEncyclopediaEntry | null {
  if (!category || !slug) return null;
  if (!VALID_ENCYCLOPEDIA_CATEGORIES.has(category as EncyclopediaCategory)) {
    return null;
  }
  return getEncyclopediaEntry(category as EncyclopediaCategory, slug) ?? null;
}

export function getEncyclopediaEntry(
  category: EncyclopediaCategory,
  slug: string
): UnifiedEncyclopediaEntry | undefined {
  const bucket = CATEGORY_SLUG_MAPS.get(category);
  if (!bucket) return undefined;
  return bucket.get(slug) ?? bucket.get(slug.toLowerCase()) ?? bucket.get(normalizeLookupSlug(slug));
}
