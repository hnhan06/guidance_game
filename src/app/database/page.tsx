"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CLASS_BRANCHES,
  COMPANION_MILESTONES,
  FANTOMONS,
  FANTOMON_SLOT_RULES,
  GRAND_TREASURE_FLOORS,
  RELICS_AND_TREASURES,
  SHOP_RULES,
} from "@/database/index";
import type { ClassBranchSlug } from "@/database/types";
import { normalizeText } from "@/backend/search-engine";
import { ElementBadge, RarityBadge } from "@/frontend/components/ui/Badges";
import { ClassTierBuildExplorer } from "@/frontend/components/classes/ClassTierBuildExplorer";
import { CodesPanel } from "@/frontend/components/database/CodesPanel";
import { TierListPanel } from "@/frontend/components/database/TierListPanel";
import { EquipmentPanel } from "@/frontend/components/database/EquipmentPanel";
import { GuidesPanel } from "@/frontend/components/database/GuidesPanel";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Compass,
  Crown,
  Gift,
  Search,
  Swords,
  Wrench,
} from "lucide-react";

type MainTab = "items" | "tier-list" | "codes" | "combos" | "equipment" | "guides";
type ItemsSubTab = "fantomons" | "relics" | "companions" | "events";

const MAIN_TABS: Array<{ id: MainTab; label: string; icon: typeof BookOpen }> = [
  { id: "items", label: "Ảo Thú & Cổ Vật", icon: BookOpen },
  { id: "tier-list", label: "Tier List", icon: Crown },
  { id: "codes", label: "Giftcode", icon: Gift },
  { id: "combos", label: "Combo & Nghề", icon: Swords },
  { id: "equipment", label: "Trang Bị (5 Ô)", icon: Wrench },
  { id: "guides", label: "Lộ Trình & Cơ Chế", icon: Compass },
];

const LEGACY_SUBTABS: ItemsSubTab[] = ["fantomons", "relics", "companions", "events"];
const VALID_MAIN_TABS: MainTab[] = [
  "items",
  "tier-list",
  "codes",
  "combos",
  "equipment",
  "guides",
];

function resolveTabs(rawTab: string | null, itemId: string): {
  mainTab: MainTab;
  subTab: ItemsSubTab;
} {
  if (rawTab && (VALID_MAIN_TABS as string[]).includes(rawTab)) {
    const inferredSub: ItemsSubTab =
      itemId && RELICS_AND_TREASURES.some((r) => r.id === itemId)
        ? "relics"
        : "fantomons";
    return { mainTab: rawTab as MainTab, subTab: inferredSub };
  }
  if (rawTab && (LEGACY_SUBTABS as string[]).includes(rawTab)) {
    return { mainTab: "items", subTab: rawTab as ItemsSubTab };
  }
  return { mainTab: "items", subTab: "fantomons" };
}

function DatabaseContent() {
  const router = useRouter();
  const params = useSearchParams();
  const rawTab = params.get("tab");
  const highlightId = params.get("item") || "";
  const rawClass = params.get("class") as ClassBranchSlug | null;

  const initial = resolveTabs(rawTab, highlightId);
  const [mainTab, setMainTab] = useState<MainTab>(initial.mainTab);
  const [subTab, setSubTab] = useState<ItemsSubTab>(initial.subTab);
  const [filterQuery, setFilterQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"ALL" | "S" | "A" | "B">("ALL");
  const [selectedClassSlug, setSelectedClassSlug] = useState<ClassBranchSlug>(
    rawClass && CLASS_BRANCHES.some((b) => b.slug === rawClass)
      ? rawClass
      : CLASS_BRANCHES[0].slug
  );

  // Keep local state in sync when URL query changes (e.g. clicking links)
  useEffect(() => {
    const resolved = resolveTabs(rawTab, highlightId);
    setMainTab(resolved.mainTab);
    if (
      rawTab &&
      ((LEGACY_SUBTABS as string[]).includes(rawTab) ||
        (highlightId && RELICS_AND_TREASURES.some((r) => r.id === highlightId)))
    ) {
      setSubTab(resolved.subTab);
    }
  }, [rawTab, highlightId]);

  useEffect(() => {
    if (rawClass && CLASS_BRANCHES.some((b) => b.slug === rawClass)) {
      setSelectedClassSlug(rawClass);
    }
  }, [rawClass]);

  const handleSelectMainTab = (nextTab: MainTab) => {
    setMainTab(nextTab);
    router.replace(`/database?tab=${nextTab}`, { scroll: false });
  };

  const normQ = normalizeText(filterQuery);

  const filteredFantomons = useMemo(() => {
    return FANTOMONS.filter((f) => {
      if (tierFilter !== "ALL" && f.tier !== tierFilter) return false;
      if (!normQ) return true;
      const hay = normalizeText(
        `${f.nameVi} ${f.nameEn} ${f.roleVi} ${f.summary} ${f.aliases.join(" ")}`
      );
      return hay.includes(normQ);
    });
  }, [normQ, tierFilter]);

  const filteredRelics = useMemo(() => {
    return RELICS_AND_TREASURES.filter((r) => {
      if (!normQ) return true;
      const hay = normalizeText(
        `${r.nameVi} ${r.nameEn} ${r.effect} ${r.regionOrPhase} ${r.aliases.join(" ")}`
      );
      return hay.includes(normQ);
    });
  }, [normQ]);

  const selectedBranch =
    CLASS_BRANCHES.find((b) => b.slug === selectedClassSlug) ?? CLASS_BRANCHES[0];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
          Thư Viện Dữ Liệu <span className="text-[var(--accent-primary)]">Sword x Staff</span>
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Trung tâm tra cứu hợp nhất: Ảo Thú, Bảo Vật, Tier List, Giftcode, Combo Kỹ Năng T1–T4, 5 Ô Trang Bị và Lộ Trình &amp; Cơ Chế.
        </p>
      </div>

      {/* 6 Primary Tabs */}
      <div
        role="tablist"
        aria-label="Danh mục cơ sở dữ liệu"
        className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4"
      >
        {MAIN_TABS.map((t) => {
          const Icon = t.icon;
          const active = mainTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectMainTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ITEMS (Fantomons, Relics, Companions, Events & Shops) */}
      {mainTab === "items" && (
        <div className="space-y-5">
          {/* Sub-tabs + Search */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["fantomons", "Ảo Thú (Fantomon)"],
                  ["relics", "Cổ Vật & Bảo Vật"],
                  ["companions", "Đồng Hành"],
                  ["events", "Sự Kiện & Cửa Hàng"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSubTab(key)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    subTab === key
                      ? "border-[var(--accent-secondary)] bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {(subTab === "fantomons" || subTab === "relics") && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Lọc nhanh tên Việt / Anh..."
                  className="sxs-input w-full py-2 pl-9 pr-3 text-xs placeholder:text-[var(--text-muted)]"
                />
              </div>
            )}
          </div>

          {/* SUBTAB 1.1: FANTOMONS */}
          {subTab === "fantomons" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Lọc Tier:
                </span>
                {(["ALL", "S", "A", "B"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTierFilter(t)}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition ${
                      tierFilter === t
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {t === "ALL" ? "Tất cả" : `Tier ${t}`}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {filteredFantomons.map((f) => (
                  <div
                    key={f.id}
                    className={`sxs-card p-5 transition ${
                      highlightId === f.id
                        ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30"
                        : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg border border-amber-500/35 bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-primary)]">
                          Tier {f.tier}
                        </span>
                        <h3 className="text-base font-bold text-[var(--text-primary)]">
                          {f.nameVi}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <RarityBadge rarity={f.rarity} />
                        <ElementBadge element={f.element} />
                      </div>
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[var(--accent-secondary)]">
                      {f.roleVi}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {f.summary}
                    </p>
                    <ul className="mt-2.5 space-y-1 text-xs text-[var(--text-muted)]">
                      {f.skills.map((s) => (
                        <li key={s}>• {s}</li>
                      ))}
                    </ul>
                    <div className="sxs-surface-soft mt-3 px-3 py-2 text-[11px] text-[var(--text-primary)]">
                      <strong className="text-[var(--accent-primary)]">
                        Chi phí / Mục tiêu:
                      </strong>{" "}
                      {f.costNote}
                    </div>
                  </div>
                ))}
              </div>

              <div className="sxs-card border-blue-500/30 p-5">
                <h3 className="text-sm font-bold text-[var(--accent-secondary)]">
                  Quy Tắc Vàng Hệ Thống 4 Ô Ảo Thú
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {FANTOMON_SLOT_RULES.map((rule) => (
                    <li key={rule}>• {rule}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* SUBTAB 1.2: RELICS & TREASURES */}
          {subTab === "relics" && (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredRelics.map((r) => (
                <div
                  key={r.id}
                  className={`sxs-card p-5 transition ${
                    highlightId === r.id
                      ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30"
                      : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {r.nameVi}
                    </h3>
                    <RarityBadge rarity={r.rarity} />
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[var(--accent-secondary)]">
                    {r.nameEn} • {r.regionOrPhase}
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
                    {r.effect}
                  </p>
                  <div className="mt-3 rounded-xl border border-amber-500/25 bg-[var(--accent-primary-soft)] p-3 text-xs text-[var(--text-primary)]">
                    <strong className="text-[var(--accent-primary)]">Chiến thuật:</strong>{" "}
                    {r.priorityNote}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SUBTAB 1.3: COMPANIONS */}
          {subTab === "companions" && (
            <div className="space-y-3">
              {COMPANION_MILESTONES.map((m) => (
                <div
                  key={m.level}
                  className={`sxs-card p-5 ${
                    m.level === 60 ? "border-red-500/40 bg-red-500/5" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-sm font-bold text-[var(--accent-primary)]">
                      Lv {m.level}
                    </span>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {m.scope}
                    </h3>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[var(--accent-secondary)]">
                    {m.unlockBenefit}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {m.rule}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* SUBTAB 1.4: EVENTS & SHOPS */}
          {subTab === "events" && (
            <div className="space-y-6">
              <div className="sxs-card p-5">
                <h2 className="text-base font-bold text-[var(--accent-primary)]">
                  Bí Bảo Đại Tác Chiến (Grand Treasure Hunt) — Mốc 3.240 Năng Lượng
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Mở từ Ngày 8 (chu kỳ 2–3 tuần). Năng lượng Aurodrasil được bảo lưu xuyên chu kỳ (~2.250/tuần) — tuyệt đối không xả lẻ khi chưa đủ ~3.240.
                </p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th className="py-2 pr-3">Tầng</th>
                        <th className="py-2 pr-3">Phần Thưởng Tối Ưu</th>
                        <th className="py-2">Lý Do &amp; Cảnh Báo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {GRAND_TREASURE_FLOORS.map((fl) => (
                        <tr key={fl.floor}>
                          <td className="py-2.5 pr-3 font-mono font-bold text-[var(--accent-primary)]">
                            Tầng {fl.floor}
                          </td>
                          <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                            {fl.bestPick}
                          </td>
                          <td className="py-2.5 text-[var(--text-secondary)]">
                            {fl.reason}
                            {fl.warning && (
                              <div className="mt-1 flex items-center gap-1 font-semibold text-red-700 dark:text-red-300">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                {fl.warning}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {SHOP_RULES.map((shop) => (
                  <div key={shop.id} className="sxs-card space-y-2 p-5">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {shop.nameVi}
                    </h3>
                    <div className="font-mono text-[11px] text-[var(--accent-secondary)]">
                      {shop.nameEn}
                    </div>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                      <strong>Nên mua:</strong> {shop.mustBuy}
                    </p>
                    <p className="text-xs text-red-700 dark:text-red-300">
                      <strong>Tránh:</strong> {shop.avoid}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">{shop.budgetRule}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TIER LIST */}
      {mainTab === "tier-list" && <TierListPanel />}

      {/* TAB 3: GIFTCODES */}
      {mainTab === "codes" && <CodesPanel />}

      {/* TAB 4: COMBOS & CLASS TREE */}
      {mainTab === "combos" && (
        <div className="space-y-6">
          <div className="sxs-card p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Chọn Nhánh Nghề (Cây Chuyển Chức T1 → T4)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Bấm chọn 1 trong 4 nhánh chủ lực để xem bộ combo 4 Chiến Kỹ + 4 Bí Thuật thực chiến &amp; 5 ô trang bị chuẩn.
                </p>
              </div>
              <Link
                href={`/classes/${selectedBranch.slug}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition hover:border-[var(--accent-primary)]"
              >
                Mở trang chi tiết nghề <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CLASS_BRANCHES.map((branch) => {
                const isSelected = branch.slug === selectedBranch.slug;
                return (
                  <button
                    key={branch.slug}
                    type="button"
                    onClick={() => setSelectedClassSlug(branch.slug)}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                        Gốc {branch.rootNameVi}
                      </span>
                      <ElementBadge element={branch.element} />
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                      {branch.nameVi}
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      Tân thủ {branch.newbieFriendly}/5 • F2P {branch.f2pFriendly}/5
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <ClassTierBuildExplorer branch={selectedBranch} />
        </div>
      )}

      {/* TAB 5: EQUIPMENT */}
      {mainTab === "equipment" && <EquipmentPanel />}

      {/* TAB 6: GUIDES & MECHANICS */}
      {mainTab === "guides" && <GuidesPanel />}
    </div>
  );
}

export default function DatabasePage() {
  return (
    <Suspense
      fallback={
        <div className="sxs-card p-6 text-sm text-[var(--text-muted)]">
          Đang tải thư viện dữ liệu Sword x Staff...
        </div>
      }
    >
      <DatabaseContent />
    </Suspense>
  );
}
