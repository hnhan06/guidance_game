import type { ElementType, EncyclopediaCategory } from "./types";

const SLUG_ASSET_MAP: Record<string, string> = {
  // 4 Classes
  sorcerer: "/images/game/class-sorcerer.svg",
  "class-sorcerer": "/images/game/class-sorcerer.svg",
  sage: "/images/game/class-sage.svg",
  "class-sage": "/images/game/class-sage.svg",
  duelist: "/images/game/class-duelist.jpg",
  "class-duelist": "/images/game/class-duelist.jpg",
  knight: "/images/game/class-knight.svg",
  "class-knight": "/images/game/class-knight.svg",

  // 3 Holy Beast Bosses
  griffin: "/images/game/boss-griffin.svg",
  "boss-griffin": "/images/game/boss-griffin.svg",
  flamoenix: "/images/game/boss-flamoenix.jpg",
  "boss-flamoenix": "/images/game/boss-flamoenix.jpg",
  "flamoenix-heroic-3": "/images/game/boss-flamoenix.jpg",
  orochi: "/images/game/boss-orochi.svg",
  "yamata-no-orochi": "/images/game/boss-orochi.svg",
  "boss-orochi": "/images/game/boss-orochi.svg",
  "orochi-heroic-3": "/images/game/boss-orochi.svg",

  // 4 UR Fantomons
  nyxarchon: "/images/game/fantomon-nyxarchon.svg",
  pandarial: "/images/game/fantomon-pandarial.svg",
  aegiswing: "/images/game/fantomon-aegiswing.svg",
  prismora: "/images/game/fantomon-prismora.svg",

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
