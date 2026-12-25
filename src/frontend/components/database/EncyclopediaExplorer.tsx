"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Crown,
  Flame,
  Gem,
  Gift,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Users,
  Utensils,
} from "lucide-react";
import {
  CATALOG_COMPANIONS,
  CATALOG_FOOD,
  CATALOG_MONSTERS,
  CATALOG_RELICS,
  CATALOG_SKILLS,
  getEncyclopediaByCategory,
  type CatalogMonsterItem,
  type CatalogSkillItem,
  type UnifiedEncyclopediaEntry,
} from "@/database/catalog";
import { CLASS_BRANCHES } from "@/database/classes";
import { GIFT_CODES } from "@/database/codes";
import { EQUIPMENT_SLOTS } from "@/database/equipment";
import { FANTOMONS } from "@/database/fantomons";
import { GEMS } from "@/database/gems";
import { normalizeText } from "@/backend/search-engine";
import {
  ElementBadge,
  GameRarityBadge,
  RpgItemFrame,
  VerificationBadge,
} from "@/frontend/components/ui/Badges";
import { ClassTierBuildExplorer } from "@/frontend/components/classes/ClassTierBuildExplorer";
import { CodesPanel } from "@/frontend/components/database/CodesPanel";
import { EquipmentPanel } from "@/frontend/components/database/EquipmentPanel";
import { GuidesPanel } from "@/frontend/components/database/GuidesPanel";
import { TierListPanel } from "@/frontend/components/database/TierListPanel";
import type { ClassBranchSlug, ElementType, EncyclopediaCategory, GameRarity } from "@/database/types";

const PAGE_SIZE = 48;

interface CategoryMeta {
  id: EncyclopediaCategory;
  label: string;
  count: number;
  icon: typeof BookOpen;
}

const CATEGORIES: CategoryMeta[] = [
  { id: "skills", label: "Kỹ năng", count: CATALOG_SKILLS.length, icon: Swords },
  { id: "relics", label: "Cổ vật", count: CATALOG_RELICS.length, icon: Sparkles },
  { id: "monsters", label: "Quái & Thánh Thú", count: CATALOG_MONSTERS.length, icon: Skull },
  { id: "equipment", label: "Trang bị", count: EQUIPMENT_SLOTS.length, icon: Shield },
  { id: "gems", label: "Ngọc", count: GEMS.length, icon: Gem },
  { id: "fantomons", label: "Fantomon", count: FANTOMONS.length, icon: Flame },
  { id: "companions", label: "Đồng hành", count: CATALOG_COMPANIONS.length, icon: Users },
  { id: "food", label: "Món ăn", count: CATALOG_FOOD.length, icon: Utensils },
  { id: "codes", label: "Giftcode", count: GIFT_CODES.length, icon: Gift },
];

type SpecialView = "tier-list" | "combos" | "guides";

const SPECIAL_TABS: Array<{ id: SpecialView; label: string; icon: typeof Crown }> = [
  { id: "tier-list", label: "Tier List S/A/B", icon: Crown },
  { id: "combos", label: "Combo & Nghề", icon: Swords },
  { id: "guides", label: "Lộ Trình & Cơ Chế", icon: Compass },
];

function resolveInitialState(rawCat: string | null, rawTab: string | null): {
  mode: "category" | SpecialView;
  category: EncyclopediaCategory;
} {
  if (rawCat && CATEGORIES.some((c) => c.id === rawCat)) {
    return { mode: "category", category: rawCat as EncyclopediaCategory };
  }
  switch (rawTab) {
    case "tier-list":
      return { mode: "tier-list", category: "skills" };
    case "combos":
      return { mode: "combos", category: "skills" };
    case "guides":
      return { mode: "guides", category: "skills" };
    case "codes":
      return { mode: "category", category: "codes" };
    case "equipment":
      return { mode: "category", category: "equipment" };
    case "relics":
      return { mode: "category", category: "relics" };
    case "companions":
      return { mode: "category", category: "companions" };
    case "items":
    case "fantomons":
      return { mode: "category", category: "fantomons" };
    default:
      return { mode: "category", category: "skills" };
  }
}

export function EncyclopediaExplorer() {
  const router = useRouter();
  const params = useSearchParams();
  const rawCat = params.get("cat");
  const rawTab = params.get("tab");
  const rawClass = params.get("class") as ClassBranchSlug | null;

  const initial = resolveInitialState(rawCat, rawTab);
  const [mode, setMode] = useState<"category" | SpecialView>(initial.mode);
  const [activeCategory, setActiveCategory] = useState<EncyclopediaCategory>(initial.category);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [elementFilter, setElementFilter] = useState<"all" | ElementType>("all");
  const [rarityFilter, setRarityFilter] = useState<"all" | GameRarity>("all");
  const [classFilter, setClassFilter] = useState<"all" | ClassBranchSlug>("all");
  const [page, setPage] = useState(1);
  const [selectedComboClass, setSelectedComboClass] = useState<ClassBranchSlug>(
    rawClass && CLASS_BRANCHES.some((b) => b.slug === rawClass) ? rawClass : "sorcerer"
  );

  useEffect(() => {
    const next = resolveInitialState(rawCat, rawTab);
    setMode(next.mode);
    setActiveCategory(next.category);
    setPage(1);
  }, [rawCat, rawTab]);

  const entries = useMemo(() => {
    return getEncyclopediaByCategory(activeCategory);
  }, [activeCategory]);

  const normQ = useMemo(() => normalizeText(deferredQuery), [deferredQuery]);

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (elementFilter !== "all" && entry.element !== elementFilter) return false;
      if (rarityFilter !== "all" && entry.rarity !== rarityFilter) return false;
      if (classFilter !== "all" && activeCategory === "skills") {
        const sk = entry.data as CatalogSkillItem;
        if (sk.classBranch !== classFilter) return false;
      }
      if (normQ) {
        const hay = normalizeText(
          `${entry.nameVi} ${entry.nameEn} ${entry.summaryVi} ${entry.tags.join(" ")}`
        );
        if (!hay.includes(normQ)) return false;
      }
      return true;
    });
  }, [entries, elementFilter, rarityFilter, classFilter, activeCategory, normQ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const selectCategory = (cat: EncyclopediaCategory) => {
    setMode("category");
    setActiveCategory(cat);
    setPage(1);
    setElementFilter("all");
    setRarityFilter("all");
    setClassFilter("all");
    router.replace(`/database?cat=${cat}`, { scroll: false });
  };

  const selectSpecial = (tab: SpecialView) => {
    setMode(tab);
    router.replace(`/database?tab=${tab}`, { scroll: false });
  };

  const selectedBranch =
    CLASS_BRANCHES.find((b) => b.slug === selectedComboClass) ?? CLASS_BRANCHES[0];

  return (
    <div className="space-y-6">
      <header className="sxs-bento p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              <BookOpen className="h-4 w-4" />
              Bách Khoa Toàn Thư Funtap VN
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              Thư Viện Dữ Liệu 879+ Mục
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
              Chuyển nhanh giữa 9 chuyên mục chuẩn Funtap VN hoặc bấm vào từng mục để xem thông số
              chi tiết, bảng nâng sao &amp; mẹo khắc chế.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {SPECIAL_TABS.map((t) => {
              const Icon = t.icon;
              const active = mode === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectSpecial(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 9-Category Switcher */}
        <div className="mt-5 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = mode === "category" && activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => selectCategory(cat.id)}
                className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] shadow-sm"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{cat.label}</span>
                <span className="rounded-full bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Special Views */}
      {mode === "tier-list" && <TierListPanel />}
      {mode === "guides" && <GuidesPanel />}
      {mode === "combos" && (
        <div className="space-y-6">
          <div className="sxs-card p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CLASS_BRANCHES.map((branch) => {
                const isSelected = branch.slug === selectedBranch.slug;
                return (
                  <button
                    key={branch.slug}
                    type="button"
                    onClick={() => setSelectedComboClass(branch.slug)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-muted)]"
                    }`}
                  >
                    <ElementBadge element={branch.element} />
                    <div className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                      {branch.nameVi}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <ClassTierBuildExplorer branch={selectedBranch} />
        </div>
      )}

      {/* 9-Category Catalog Explorer */}
      {mode === "category" && (
        <div className="space-y-5">
          {/* Interactive Giftcode & Equipment extra panels when selected */}
          {activeCategory === "codes" && <CodesPanel />}
          {activeCategory === "equipment" && <EquipmentPanel />}

          {/* Filter Bar */}
          <div className="sxs-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={`Lọc nhanh trong ${entries.length} mục ${CATEGORIES.find((c) => c.id === activeCategory)?.label ?? ""}...`}
                className="sxs-input w-full py-2 pl-9 pr-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeCategory === "skills" && (
                <select
                  aria-label="Lọc hệ phái"
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value as "all" | ClassBranchSlug);
                    setPage(1);
                  }}
                  className="sxs-input px-3 py-2 text-xs font-semibold"
                >
                  <option value="all">Mọi hệ phái</option>
                  <option value="sorcerer">Thuật Sĩ / Hủy Diệt</option>
                  <option value="sage">Hiền Triết / Thống Trị</option>
                  <option value="duelist">Đấu Sĩ / Chinh Phục</option>
                  <option value="knight">Kỵ Sĩ / Vệ Binh</option>
                </select>
              )}

              <select
                aria-label="Lọc nguyên tố"
                value={elementFilter}
                onChange={(e) => {
                  setElementFilter(e.target.value as "all" | ElementType);
                  setPage(1);
                }}
                className="sxs-input px-3 py-2 text-xs font-semibold"
              >
                <option value="all">Mọi nguyên tố</option>
                <option value="physical">Vật Lý</option>
                <option value="fire">Lửa</option>
                <option value="water">Nước</option>
                <option value="wind">Gió</option>
                <option value="light">Ánh Sáng</option>
                <option value="dark">Bóng Tối</option>
              </select>

              <select
                aria-label="Lọc phẩm chất"
                value={rarityFilter}
                onChange={(e) => {
                  setRarityFilter(e.target.value as "all" | GameRarity);
                  setPage(1);
                }}
                className="sxs-input px-3 py-2 text-xs font-semibold"
              >
                <option value="all">Mọi phẩm chất</option>
                <option value="LR">LR</option>
                <option value="MR">MR (Đỏ)</option>
                <option value="UR">UR (Vàng)</option>
                <option value="SSR">SSR (Cam)</option>
                <option value="SR">SR (Tím)</option>
                <option value="R">R (Lam)</option>
              </select>

              <span className="font-mono text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                {filtered.length} kết quả
              </span>
            </div>
          </div>

          {/* Grid (48 per page) */}
          {pagedItems.length === 0 ? (
            <div className="sxs-card p-8 text-center text-sm text-[var(--text-muted)]">
              Không có mục nào khớp bộ lọc hiện tại.
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {pagedItems.map((entry: UnifiedEncyclopediaEntry) => {
                const isSkill = entry.category === "skills";
                const isMonster = entry.category === "monsters";
                const skillData = isSkill ? (entry.data as CatalogSkillItem) : null;
                const monsterData = isMonster ? (entry.data as CatalogMonsterItem) : null;
                return (
                  <Link
                    key={`${entry.category}:${entry.slug}`}
                    href={entry.href}
                    className="sxs-card group flex items-start gap-3.5 p-4 transition hover:border-[var(--accent-primary)]"
                  >
                    <RpgItemFrame
                      rarity={entry.rarity ?? "R"}
                      element={entry.element}
                      category={entry.category}
                      size="md"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                            {entry.nameVi}
                          </h3>
                          <div className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                            {entry.nameEn}
                          </div>
                        </div>
                        <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <GameRarityBadge rarity={entry.rarity ?? "R"} />
                        {entry.element && <ElementBadge element={entry.element} />}
                        {skillData && (
                          <VerificationBadge tag={skillData.verificationTag} />
                        )}
                        {monsterData && monsterData.kind === "holy_beast" && (
                          <span className="rounded-full bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-primary)]">
                            Thánh Thú {monsterData.hitboxTiles[0]}×{monsterData.hitboxTiles[1]}
                          </span>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                        {entry.summaryVi}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40"
              >
                Trang trước
              </button>
              <span className="font-mono text-xs font-bold text-[var(--text-secondary)] tabular-nums">
                Trang {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-1.5 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
