import {
  CLASS_BRANCHES,
  DAMAGE_LAYERS,
  FANTOMONS,
  FAQ_ITEMS,
  GLOSSARY_TERMS,
  RELICS_AND_TREASURES,
  ROADMAP_PHASES,
  ROI_PACKS,
} from "@/database/index";
import type { SearchDocument } from "@/database/types";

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

  // Tools
  docs.push(
    {
      id: "tool-power-audit",
      type: "tool",
      typeLabel: "Công cụ AI",
      title: "Kiểm Tra Sức Mạnh Hiện Tại & Cố Vấn AI",
      subtitle: "Power Audit • Gacha • Dùng hay Để dành đồ thừa",
      summary: "Nhập Cấp độ, Lực chiến, Nghề và kho đồ để tính Sát Thương Thực, lộ trình đi map, lịch gacha Pet/Skill/Cổ Vật có tích hợp Gemini AI.",
      href: "/tools?tab=power-audit",
      keywords: ["kiem tra suc manh", "power audit", "ai", "luc chien ao", "gacha", "do thua", "de danh"],
    },
    {
      id: "tool-spd",
      type: "tool",
      typeLabel: "Công cụ",
      title: "Máy Tính Tốc Độ (SPD/CT) & Tích Trữ 3.240 Bí Bảo",
      subtitle: "SPD vs Boss • Aurodrasil Energy",
      summary: "Tính tỷ lệ SPD so với Boss, ước tính lượt CT/50 hiệp và tiến độ gom 3.240 Năng Lượng Bí Bảo Đại Tác Chiến.",
      href: "/tools?tab=calculators",
      keywords: ["spd", "toc do", "ct", "3240", "bi bao", "aurodrasil"],
    }
  );

  // Classes
  for (const c of CLASS_BRANCHES) {
    docs.push({
      id: `class-${c.slug}`,
      type: "class",
      typeLabel: "Nghề & Build",
      title: c.nameVi,
      subtitle: `${c.nameEn} • ${c.elementVi}`,
      summary: c.summary,
      href: `/classes/${c.slug}`,
      keywords: [...c.aliases, c.nameVi, c.nameEn, c.elementVi, c.primarySubstat, c.relicFocus],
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
      href: `/roadmap#${p.tier.toLowerCase()}`,
      keywords: [p.tier, p.titleVi, p.titleEn, p.regionVi, p.regionEn, p.levelRange],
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
      href: `/database?tab=fantomons&item=${f.id}`,
      keywords: [...f.aliases, f.nameVi, f.nameEn, f.roleVi, "ao thu", "fantomon", "pet"],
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
      href: `/database?tab=relics&item=${r.id}`,
      keywords: [...r.aliases, r.nameVi, r.nameEn, r.regionOrPhase, "co vat", "bao vat", "relic"],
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
      href: "/mechanics#damage-pipeline",
      keywords: [layer.title, layer.subtitle, layer.mechanism, "sat thuong", "luc chien ao", "micaela", "ngoc"],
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
      href: "/mechanics#roi-packs",
      keywords: [pack.nameVi, pack.nameEn, "nap tien", "goi nap", "roi", "the thang", "quy ao khe"],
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
      href: `/faq#${faq.id}`,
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
      href: `/faq#glossary`,
      keywords: [...term.aliases, term.vi, term.en, term.meaning],
    });
  }

  cachedIndex = docs;
  return docs;
}

export function searchAll(query: string, limit: number = 12): SearchDocument[] {
  const normQuery = normalizeText(query);
  const docs = buildSearchIndex();
  if (!normQuery) return docs.slice(0, limit);

  const tokens = normQuery.split(" ").filter(Boolean);

  const scored = docs
    .map((doc) => {
      const normTitle = normalizeText(doc.title);
      const normSub = normalizeText(doc.subtitle);
      const normSummary = normalizeText(doc.summary);
      const normKeywords = doc.keywords.map(normalizeText).join(" ");

      let score = 0;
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
