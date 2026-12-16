"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CLASS_BRANCHES,
  FANTOMONS,
  RELICS_AND_TREASURES,
} from "@/database/index";
import { ElementBadge, RarityBadge } from "@/frontend/components/ui/Badges";
import { ArrowRight, Award, Crown, Shield, Sparkles } from "lucide-react";

type TierCategory = "all" | "fantomon" | "class" | "relic";
type TierRank = "S" | "A" | "B";

interface UnifiedTierEntry {
  id: string;
  tier: TierRank;
  category: Exclude<TierCategory, "all">;
  categoryLabel: string;
  title: string;
  subtitle: string;
  reason: string;
  badgeText?: string;
  rarity?: "rare" | "epic" | "legendary" | "mythic";
  element?: "light" | "dark" | "fire" | "water" | "physical";
  href?: string;
}

const CLASS_TIER_MAP: Record<string, { tier: TierRank; verdict: string }> = {
  sorcerer: {
    tier: "S",
    verdict:
      "Vua sát thương phép đa hit lên Boss lớn (Thuật Rồng Nước + Divine Wrath giữ meta ~300 ngày). F2P 4/5, Tân thủ 4/5.",
  },
  knight: {
    tier: "S",
    verdict:
      "Thân thiện F2P & Tân thủ tuyệt đối (5/5). Đẩy Tỷ Lệ Chặn > 100% vô hiệu hóa Chí Mạng Boss, bảo kê đội hình đạt Hạng S dễ nhất.",
  },
  sage: {
    tier: "A",
    verdict:
      "Linh hoạt nhất giữa debuff Ăn Mòn Bóng Tối và Trị Liệu. Lưu ý tháo chiêu triệu hồi khi gặp Boss Aqualis hút máu diện rộng.",
  },
  duelist: {
    tier: "A",
    verdict:
      "Sát thương đơn mục tiêu bùng nổ cực cao (Chí Mạng + Liên Kích), nhưng đòi hỏi chuẩn dòng nền Tinh Thông Vật Lý & Chính Xác.",
  },
};

const RELIC_TIER_MAP: Record<string, TierRank> = {
  "lucky-statue": "S",
  "primal-gem": "S",
  "luminous-edict": "A",
  "crown-of-unbinding": "A",
  "heros-codex": "A",
  "golden-divine-tree": "B",
  "philosophers-stone": "B",
};

const TIER_META: Record<
  TierRank,
  { title: string; subtitle: string; badgeClass: string; borderClass: string }
> = {
  S: {
    title: "Tier S — Bắt Buộc Ưu Tiên / Định Hình Meta",
    subtitle: "Giá trị xuyên mùa cao nhất cho cả F2P lẫn nạp nhẹ (T1 → T4).",
    badgeClass:
      "border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300",
    borderClass: "border-amber-500/35",
  },
  A: {
    title: "Tier A — Mạnh Ổn Định / Chuyển Tiếp Chuẩn",
    subtitle: "Hiệu suất rất cao theo đúng nhánh nghề hoặc giai đoạn T2–T3.",
    badgeClass:
      "border-blue-500/40 bg-blue-500/15 text-blue-700 dark:text-sky-300",
    borderClass: "border-blue-500/30",
  },
  B: {
    title: "Tier B — Tình Huống / Đầu Game Hoặc Mùa Sau",
    subtitle: "Hữu ích lấp ô phụ đầu game hoặc săn bổ sung sau khi xong lõi Tier S.",
    badgeClass:
      "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]",
    borderClass: "border-[var(--border-subtle)]",
  },
};

function buildUnifiedTierEntries(): UnifiedTierEntry[] {
  const fantomonEntries: UnifiedTierEntry[] = FANTOMONS.map((f) => ({
    id: `pet-${f.id}`,
    tier: f.tier,
    category: "fantomon",
    categoryLabel: "Ảo Thú",
    title: f.nameVi,
    subtitle: f.roleVi,
    reason: f.summary,
    badgeText: f.costNote,
    rarity: f.rarity,
    element: f.element,
    href: `/database?tab=items&item=${f.id}`,
  }));

  const classEntries: UnifiedTierEntry[] = CLASS_BRANCHES.map((c) => {
    const mapped = CLASS_TIER_MAP[c.slug] ?? { tier: "A" as TierRank, verdict: c.summary };
    return {
      id: `class-${c.slug}`,
      tier: mapped.tier,
      category: "class",
      categoryLabel: "Nghề T1–T4",
      title: c.nameVi,
      subtitle: `${c.roleVi} • F2P ${c.f2pFriendly}/5 • Tân thủ ${c.newbieFriendly}/5`,
      reason: mapped.verdict,
      element: c.element,
      href: `/classes/${c.slug}`,
    };
  });

  const relicEntries: UnifiedTierEntry[] = RELICS_AND_TREASURES.map((r) => ({
    id: `relic-${r.id}`,
    tier: RELIC_TIER_MAP[r.id] ?? "A",
    category: "relic",
    categoryLabel: "Cổ Vật & Bảo Vật",
    title: r.nameVi,
    subtitle: `${r.nameEn} • ${r.regionOrPhase}`,
    reason: `${r.effect} ${r.priorityNote}`,
    rarity: r.rarity,
    href: `/database?tab=items&item=${r.id}`,
  }));

  return [...fantomonEntries, ...classEntries, ...relicEntries];
}

const ALL_ENTRIES = buildUnifiedTierEntries();

export function TierListPanel() {
  const [category, setCategory] = useState<TierCategory>("all");

  const visibleEntries =
    category === "all"
      ? ALL_ENTRIES
      : ALL_ENTRIES.filter((entry) => entry.category === category);

  return (
    <div className="space-y-6">
      {/* Header & Category Filter */}
      <div className="sxs-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
              <Crown className="h-3.5 w-3.5" />
              Bảng Xếp Hạng Tổng Hợp S / A / B
            </div>
            <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              Tier List Ảo Thú, Nghề (T1–T4 / F2P) &amp; Bảo Vật Thần Thoại
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
              Đánh giá dựa trên sát thương thực đánh Boss, hiệu quả đầu tư F2P/nạp nhẹ và giá trị sử dụng xuyên mùa giải.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
          {(
            [
              ["all", "Tất cả hạng mục"],
              ["fantomon", "Ảo Thú (Fantomon)"],
              ["class", "Nghề T1–T4 / F2P"],
              ["relic", "Cổ Vật & Bảo Vật"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                category === key
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tier Sections */}
      {(["S", "A", "B"] as const).map((tier) => {
        const items = visibleEntries.filter((e) => e.tier === tier);
        if (items.length === 0) return null;
        const meta = TIER_META[tier];

        return (
          <section key={tier} className={`sxs-card border p-5 sm:p-6 ${meta.borderClass}`}>
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border font-mono text-lg font-extrabold ${meta.badgeClass}`}
              >
                {tier}
              </span>
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {meta.title}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">{meta.subtitle}</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3.5 md:grid-cols-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="sxs-surface-soft flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                        {item.category === "fantomon" && <Sparkles className="h-3 w-3 text-[var(--accent-primary)]" />}
                        {item.category === "class" && <Shield className="h-3 w-3 text-[var(--accent-secondary)]" />}
                        {item.category === "relic" && <Award className="h-3 w-3 text-[var(--accent-primary)]" />}
                        {item.categoryLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.rarity && <RarityBadge rarity={item.rarity} />}
                        {item.element && <ElementBadge element={item.element} />}
                      </div>
                    </div>

                    <h4 className="mt-2.5 text-sm font-bold text-[var(--text-primary)] sm:text-base">
                      {item.title}
                    </h4>
                    <div className="mt-0.5 text-xs font-semibold text-[var(--accent-secondary)]">
                      {item.subtitle}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.reason}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                    {item.badgeText ? (
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        {item.badgeText}
                      </span>
                    ) : (
                      <span />
                    )}
                    {item.href && (
                      <Link
                        href={item.href}
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        Chi tiết <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
