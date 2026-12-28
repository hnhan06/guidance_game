import type { ElementType, EncyclopediaCategory } from "./types";

const SLUG_ASSET_MAP: Record<string, string> = {
  // 4 Classes
  sorcerer: "/images/game/classes/sorcerer.webp",
  "class-sorcerer": "/images/game/classes/sorcerer.webp",
  sage: "/images/game/classes/sage.webp",
  "class-sage": "/images/game/classes/sage.webp",
  duelist: "/images/game/classes/duelist.webp",
  "class-duelist": "/images/game/classes/duelist.webp",
  knight: "/images/game/classes/knight.webp",
  "class-knight": "/images/game/classes/knight.webp",

  // 3 Holy Beast Bosses
  griffin: "/images/game/bosses/griffin.webp",
  "griffin-bao-to": "/images/game/bosses/griffin.webp",
  "boss-griffin": "/images/game/bosses/griffin.webp",
  flamoenix: "/images/game/bosses/flamoenix.webp",
  "boss-flamoenix": "/images/game/bosses/flamoenix.webp",
  "flamoenix-heroic-3": "/images/game/bosses/flamoenix.webp",
  orochi: "/images/game/bosses/yamata-no-orochi.webp",
  "yamata-no-orochi": "/images/game/bosses/yamata-no-orochi.webp",
  "boss-orochi": "/images/game/bosses/yamata-no-orochi.webp",
  "orochi-heroic-3": "/images/game/bosses/yamata-no-orochi.webp",

  // Synced Fantomons
  nyxarchon: "/images/game/fantomons/nyxarchon.webp",
  pandarial: "/images/game/fantomons/pandarial.webp",
  aegiswing: "/images/game/fantomons/aegiswing.webp",
  prismora: "/images/game/fantomons/prismora.webp",
  armopi: "/images/game/fantomons/armopi.webp",
  sylvaerie: "/images/game/fantomons/sylvaerie.webp",
  zeioletus: "/images/game/fantomons/zeioletus.webp",

  // Home / generic shortcuts
  "skill-light": "/images/game/skill-light.svg",
  "relic-default": "/images/game/relic-default.svg",
};

const ELEMENT_SKILL_MAP: Record<ElementType, string> = {
  fire: "/images/game/skill-fire.svg",
  water: "/images/game/skill-water.svg",
  wind: "/images/game/skill-wind.svg",
  light: "/images/game/skill-light.svg",
  dark: "/images/game/skill-dark.svg",
  physical: "/images/game/skill-physical.svg",
  true: "/images/game/skill-true.svg",
};

const CATEGORY_DEFAULT_MAP: Partial<Record<EncyclopediaCategory, string>> = {
  relics: "/images/game/relic-default.svg",
  gems: "/images/game/gem-default.svg",
  food: "/images/game/food-default.svg",
  companions: "/images/game/companion-default.svg",
  equipment: "/images/game/equipment-default.svg",
};

export function resolveGameAssetImage({
  slug,
  category,
  element,
  imageSrc,
}: {
  slug?: string;
  category?: EncyclopediaCategory;
  element?: ElementType;
  imageSrc?: string;
}): string | undefined {
  if (imageSrc) return imageSrc;

  if (slug) {
    const clean = slug.toLowerCase();
    if (SLUG_ASSET_MAP[clean]) return SLUG_ASSET_MAP[clean];
    for (const [key, assetPath] of Object.entries(SLUG_ASSET_MAP)) {
      if (clean.includes(key)) return assetPath;
    }
  }

  if (category === "monsters" && element) {
    return ELEMENT_SKILL_MAP[element];
  }
  if (category === "fantomons") {
    return element ? ELEMENT_SKILL_MAP[element] : "/images/game/fantomon-nyxarchon.svg";
  }
  if (category && CATEGORY_DEFAULT_MAP[category]) {
    return CATEGORY_DEFAULT_MAP[category];
  }
  if (element && ELEMENT_SKILL_MAP[element]) {
    return ELEMENT_SKILL_MAP[element];
  }
  if (category === "skills") {
    return "/images/game/skill-light.svg";
  }

  return undefined;
}
