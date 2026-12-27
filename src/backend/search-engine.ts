import {
  CLASS_BRANCHES,
  DAMAGE_LAYERS,
  EQUIPMENT_SLOTS,
  FANTOMONS,
  FAQ_ITEMS,
  GIFT_CODES,
  GLOSSARY_TERMS,
  RELICS_AND_TREASURES,
  ROADMAP_PHASES,
  ROI_PACKS,
  getAllEncyclopediaEntries,
} from "@/database/index";
import type { EncyclopediaCategory, SearchDocument } from "@/database/types";

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let cachedIndex: SearchDocument[] | null = null;

export function buildSearchIndex(): SearchDocument[] {
  if (cachedIndex) return cachedIndex;

  const docs: SearchDocument[] = [];

  // Tools / Agent hub
  docs.push(
    {
      id: "tool-power-audit",
      type: "tool",
      typeLabel: "Agent Tiến Độ",
      title: "Kiểm Tra Sức Mạnh Hiện Tại & Agent Đề Xuất",
      subtitle: "Power Audit • Gacha • Next Best Actions",
      summary:
        "Nhập Cấp độ, Lực chiến, Nghề và kho đồ để tính Sát Thương Thực, lộ trình đi map, lịch gacha Pet/Skill/Cổ Vật và theo dõi tiến độ.",
      href: "/agent",
      keywords: [
        "kiem tra suc manh",
        "power audit",
        "agent",
        "ai",
        "luc chien ao",
        "gacha",
        "do thua",
        "de danh",
      ],
    },
    {
      id: "tool-spd",
      type: "tool",
      typeLabel: "Công cụ",
      title: "Máy Tính Tốc Độ (SPD/CT) & Tích Trữ 3.240 Bí Bảo",
      subtitle: "SPD vs Boss • Aurodrasil Energy",
      summary:
        "Tính tỷ lệ SPD so với Boss, ước tính lượt CT/50 hiệp và tiến độ gom 3.240 Năng Lượng Bí Bảo Đại Tác Chiến.",
      href: "/agent?tab=calculators",
      keywords: ["spd", "toc do", "ct", "3240", "bi bao", "aurodrasil"],
    }
  );

  // Giftcodes summary + individual codes
  docs.push({
    id: "codes-hub-sea",
    type: "faq",
    typeLabel: "Giftcode",
    title: "Kho Giftcode Sword x Staff SEA",
    subtitle: "Tổng hợp Giftcode bản SEA (Facebook / Discord / Google)",
    summary: "Danh sách mã quà tặng Sword x Staff SEA mới nhất và hướng dẫn nhập code Android/PC/iOS.",
    href: "/database?tab=codes",
    keywords: ["giftcode", "gift code", "code", "code sea", "ma qua tang", "sword x staff sea"],
  });

  for (const code of GIFT_CODES) {
    const statusVi = code.status === "active" ? "Đang hoạt động" : "Hết hạn";
    docs.push({
      id: code.id.startsWith("code-") ? code.id : `code-${code.id}`,
      type: "faq",
      typeLabel: "Giftcode",
      title: `Giftcode ${code.code}`,
      subtitle: `${statusVi} • Cập nhật ${code.updatedAt}`,
      summary: code.rewards,
      href: "/database?tab=codes",
      keywords: [
        code.code,
        "giftcode",
        "gift code",
        "code",
        "code moi nhat",
        "ma qua tang",
        code.rewards,
        code.note ?? "",
      ],
    });
  }

  // 5-slot Equipment Guides
  for (const slot of EQUIPMENT_SLOTS) {
    docs.push({
      id: slot.id.startsWith("equip-") ? slot.id : `equip-${slot.id}`,
      type: "mechanics",
      typeLabel: "Trang Bị",
      title: `${slot.slotVi} (${slot.slotEn})`,
      subtitle: `${slot.role === "offensive" ? "Ô Công" : "Ô Thủ"} • ${slot.coreStat}`,
      summary: `${slot.coreStat}. Ưu tiên: ${slot.substatPriority.join(", ")}.`,
      href: "/database?tab=equipment",
      keywords: [
        slot.slotVi,
        slot.slotEn,
        slot.coreStat,
        ...slot.substatPriority,
        "trang bi",
        "equipment",
        "dong nen",
        "micaela",
      ],
    });
  }

  // Classes
  for (const c of CLASS_BRANCHES) {
    docs.push({
      id: `class-${c.slug}`,
      type: "class",
      typeLabel: "Nghề & Build",
      title: c.nameVi,
      subtitle: `${c.nameEn} • ${c.elementVi}`,
      summary: c.summary,
      href: `/database?tab=combos&class=${c.slug}`,
      keywords: [
        ...c.aliases,
        c.nameVi,
        c.nameEn,
        c.elementVi,
        c.primarySubstat,
        c.relicFocus,
        ...c.skillCombos.map((sc) => sc.title),
      ],
    });
  }

  // Roadmap phases
  for (const p of ROADMAP_PHASES) {
    docs.push({
      id: `roadmap-${p.tier.toLowerCase()}`,
      type: "roadmap",
      typeLabel: "Lộ trình",
      title: p.titleVi,
      subtitle: `${p.levelRange} • ${p.dayRange} • ${p.regionVi}`,
      summary: p.summary,
      href: `/database?tab=guides#${p.tier.toLowerCase()}`,
      keywords: [
        p.tier,
        p.titleVi,
        p.titleEn,
        p.regionVi,
        p.regionEn,
        p.levelRange,
      ],
    });
  }

  // Fantomons
  for (const f of FANTOMONS) {
    docs.push({
      id: `fantomon-${f.id}`,
      type: "fantomon",
      typeLabel: "Ảo Thú",
      title: `${f.nameVi} (Tier ${f.tier})`,
      subtitle: `${f.roleVi} • ${f.costNote}`,
      summary: f.summary,
      href: `/database?tab=items&item=${f.id}`,
      keywords: [
        ...f.aliases,
        f.nameVi,
        f.nameEn,
        f.roleVi,
        "ao thu",
        "fantomon",
        "pet",
      ],
    });
  }

  // Relics & Treasures
  for (const r of RELICS_AND_TREASURES) {
    docs.push({
      id: `relic-${r.id}`,
      type: "relic",
      typeLabel: "Cổ Vật & Bảo Vật",
      title: r.nameVi,
      subtitle: `${r.nameEn} • ${r.regionOrPhase}`,
      summary: r.effect,
      href: `/database?tab=items&item=${r.id}`,
      keywords: [
        ...r.aliases,
        r.nameVi,
        r.nameEn,
        r.regionOrPhase,
        "co vat",
        "bao vat",
        "relic",
      ],
    });
  }

  // Mechanics & ROI
  for (const layer of DAMAGE_LAYERS) {
    docs.push({
      id: `mech-layer-${layer.layer}`,
      type: "mechanics",
      typeLabel: "Cơ chế",
      title: layer.title,
      subtitle: layer.subtitle,
      summary: layer.rule,
      href: "/database?tab=guides#damage-pipeline",
      keywords: [
        layer.title,
        layer.subtitle,
        layer.mechanism,
        "sat thuong",
        "luc chien ao",
        "micaela",
        "ngoc",
      ],
    });
  }
  for (const pack of ROI_PACKS) {
    docs.push({
      id: `roi-${pack.rank}`,
      type: "mechanics",
      typeLabel: "ROI Gói nạp",
      title: `#${pack.rank} ${pack.nameVi} (ROI ${pack.roiScore}/100)`,
      subtitle: `${pack.nameEn} • ${pack.priceRef}`,
      summary: pack.impact,
      href: "/database?tab=guides#roi-packs",
      keywords: [
        pack.nameVi,
        pack.nameEn,
        "nap tien",
        "goi nap",
        "roi",
        "the thang",
        "quy ao khe",
      ],
    });
  }

  // FAQ
  for (const faq of FAQ_ITEMS) {
    docs.push({
      id: faq.id,
      type: "faq",
      typeLabel: "Hỏi–Đáp",
      title: faq.question,
      subtitle: faq.categoryLabel,
      summary: faq.answer,
      href: `/qa?tab=faq#${faq.id}`,
      keywords: [...faq.aliases, faq.question, faq.categoryLabel, faq.answer],
    });
  }

  // Glossary
  for (const term of GLOSSARY_TERMS) {
    docs.push({
      id: term.id,
      type: "glossary",
      typeLabel: "Thuật ngữ",
      title: `${term.vi} (${term.en})`,
      subtitle: "Từ điển Việt – Anh",
      summary: term.meaning,
      href: "/qa?tab=glossary",
      keywords: [...term.aliases, term.vi, term.en, term.meaning],
    });
  }

  // Full 880+ Encyclopedia Catalog Entries (/database/[category]/[slug])
  const CATEGORY_META: Record<
    EncyclopediaCategory,
    { type: SearchDocument["type"]; typeLabel: string }
  > = {
    skills: { type: "skill", typeLabel: "Kỹ Năng" },
    relics: { type: "relic", typeLabel: "Cổ Vật" },
    monsters: { type: "monster", typeLabel: "Quái & Boss" },
    equipment: { type: "equipment", typeLabel: "Trang Bị" },
    gems: { type: "gem", typeLabel: "Đá Quý" },
    fantomons: { type: "fantomon", typeLabel: "Ảo Thú" },
    companions: { type: "companion", typeLabel: "Đồng Hành" },
    food: { type: "food", typeLabel: "Thức Ăn" },
    codes: { type: "code", typeLabel: "Giftcode" },
  };

  for (const entry of getAllEncyclopediaEntries()) {
    const meta = CATEGORY_META[entry.category];
    const subtitleParts = [meta.typeLabel];
    if (entry.nameEn && entry.nameEn !== entry.nameVi) {
      subtitleParts.push(entry.nameEn);
    }
    if (entry.rarity) {
      subtitleParts.push(entry.rarity);
    }

    docs.push({
      id: `catalog-${entry.category}-${entry.slug}`,
      type: meta.type,
      typeLabel: meta.typeLabel,
      title: entry.nameVi,
      subtitle: subtitleParts.join(" • "),
      summary: entry.summaryVi,
      href: entry.href,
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

  cachedIndex = docs;
  return docs;
}

const CATEGORY_FILTER_MAP: Record<string, SearchDocument["type"]> = {
  skills: "skill",
  skill: "skill",
  relics: "relic",
  relic: "relic",
  monsters: "monster",
  monster: "monster",
  equipment: "equipment",
  gems: "gem",
  gem: "gem",
  fantomons: "fantomon",
  fantomon: "fantomon",
  companions: "companion",
  companion: "companion",
  food: "food",
  codes: "code",
  code: "code",
  class: "class",
  classes: "class",
  roadmap: "roadmap",
  mechanics: "mechanics",
  faq: "faq",
  glossary: "glossary",
  tool: "tool",
};

function scoreSearchDocs(
  docs: SearchDocument[],
  query: string,
  limit: number
): SearchDocument[] {
  const normQuery = normalizeText(query);
  if (!normQuery) return docs.slice(0, limit);

  const tokens = normQuery.split(" ").filter(Boolean);

  const scored = docs
    .map((doc) => {
      const normTitle = normalizeText(doc.title);
      const normSub = normalizeText(doc.subtitle);
      const normSummary = normalizeText(doc.summary);
      const normKeywords = doc.keywords.map(normalizeText).join(" ");

      let score = 0;
      if (normTitle === normQuery) score += 60;
      if (normTitle.includes(normQuery)) score += 100;
      if (normKeywords.includes(normQuery)) score += 70;
      if (normSub.includes(normQuery)) score += 50;
      if (normSummary.includes(normQuery)) score += 25;

      let matchedTokens = 0;
      for (const token of tokens) {
        if (normTitle.includes(token)) {
          score += 30;
          matchedTokens++;
        } else if (normKeywords.includes(token)) {
          score += 20;
          matchedTokens++;
        } else if (normSub.includes(token) || normSummary.includes(token)) {
          score += 10;
          matchedTokens++;
        }
      }

      // Bonus if all tokens matched
      if (tokens.length > 1 && matchedTokens === tokens.length) {
        score += 40;
      }

      return { doc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.doc);

  return scored;
}

export function searchWiki(
  query: string,
  limit: number = 12
): SearchDocument[] {
  return scoreSearchDocs(buildSearchIndex(), query, limit);
}

export function searchAll(
  query: string,
  limit: number = 12,
  categoryFilter?: string
): SearchDocument[] {
  const allDocs = buildSearchIndex();
  const normalizedFilter = categoryFilter?.trim().toLowerCase();
  if (!normalizedFilter || normalizedFilter === "all") {
    return scoreSearchDocs(allDocs, query, limit);
  }
  const targetType = CATEGORY_FILTER_MAP[normalizedFilter] ?? normalizedFilter;
  const filteredDocs = allDocs.filter((d) => d.type === targetType);
  return scoreSearchDocs(filteredDocs, query, limit);
}
