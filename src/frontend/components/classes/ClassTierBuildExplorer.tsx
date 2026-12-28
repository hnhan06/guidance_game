"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { ClassBranch, SkillComboBuild, TierId } from "@/database/types";
import { getEncyclopediaEntry } from "@/database/catalog";
import { RpgItemFrame, TierBadge } from "@/frontend/components/ui/Badges";
import { ArrowUpRight, Flame, Shield, Sparkles, Swords, Ticket } from "lucide-react";

const TIERS: TierId[] = ["T1", "T2", "T3", "T4"];

type ModeFilter = "all" | SkillComboBuild["mode"];

const MODE_TABS: Array<{ id: ModeFilter; label: string }> = [
  { id: "all", label: "Tất cả kịch bản" },
  { id: "boss", label: "Đánh Boss" },
  { id: "aoe", label: "Dọn map" },
  { id: "pvp", label: "PvP 1v1" },
  { id: "support", label: "Đi đội / Hỗ trợ" },
];

export function ClassTierBuildExplorer({ branch }: { branch: ClassBranch }) {
  const [selectedTier, setSelectedTier] = useState<TierId>("T3");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");

  const activeStep = branch.evolution.find((e) => e.tier === selectedTier) ?? branch.evolution[0];
  const tierCombos = useMemo(() => {
    const byTier = branch.skillCombos.filter((c) => c.tier === selectedTier);
    if (modeFilter === "all") return byTier;
    const matched = byTier.filter((c) => c.mode === modeFilter);
    return matched.length > 0 ? matched : byTier;
  }, [branch.skillCombos, selectedTier, modeFilter]);

  return (
    <div className="space-y-6">
      <section className="sxs-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Chọn Bậc (T1–T4) &amp; Kịch Bản Chiến Đấu
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Bấm vào tên từng Kỹ Thuật hoặc Bí Thuật để mở trang chi tiết hồi chiêu, tầm đánh và
              mức độ ưu tiên quay vé.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {TIERS.map((tier) => {
              const step = branch.evolution.find((e) => e.tier === tier);
              const active = selectedTier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSelectedTier(tier)}
                  className={`rounded-2xl border px-3 py-2 text-center transition ${
                    active
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-sm"
                      : "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--text-primary)]"
                  }`}
                >
                  <div className="font-mono text-xs font-bold">{tier}</div>
                  <div className="truncate text-[11px] opacity-90">{step?.nameVi}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Multi-Scenario Tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {MODE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setModeFilter(tab.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                modeFilter === tab.id
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Selected Tier Info Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <TierBadge tier={activeStep.tier} />
            <span className="font-bold text-[var(--text-primary)]">
              {activeStep.nameVi} ({activeStep.nameEn})
            </span>
            <span className="text-[var(--accent-primary)] font-semibold">
              • Mở ở Lv {activeStep.unlockLevel} • {activeStep.region}
            </span>
          </div>
          <span className="text-[var(--text-secondary)]">{activeStep.highlight}</span>
        </div>

        {/* Combos */}
        <div className="mt-5 space-y-5">
          {tierCombos.map((combo) => (
            <div
              key={combo.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-primary-soft)] px-3 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
                    <Sparkles className="h-3 w-3" /> {combo.modeLabel}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                    {combo.title}
                  </h3>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Nguồn: {combo.sourceNote}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* 4 Active Skills */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--accent-primary)]">
                    <Swords className="h-4 w-4" /> 4 Kỹ Thuật
                  </div>
                  <ol className="space-y-2.5">
                    {combo.activeSkills.map((sk) => {
                      const href = sk.skillSlug ? `/database/skills/${sk.skillSlug}` : undefined;
                      const resolved = sk.skillSlug
                        ? getEncyclopediaEntry("skills", sk.skillSlug)
                        : undefined;
                      return (
                        <li
                          key={sk.order}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] font-mono text-xs font-bold text-white">
                                {sk.order}
                              </span>
                              <RpgItemFrame
                                rarity={resolved?.rarity ?? "SSR"}
                                element={resolved?.element}
                                category="skills"
                                slug={resolved?.slug ?? sk.skillSlug}
                                imageSrc={resolved?.iconUrl}
                                size="sm"
                                label={sk.nameVi}
                              />
                              <div>
                                {href ? (
                                  <Link
                                    href={href}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                                  >
                                    {sk.nameVi}
                                    <ArrowUpRight className="h-3 w-3" />
                                  </Link>
                                ) : (
                                  <div className="text-xs font-bold text-[var(--text-primary)]">
                                    {sk.nameVi}
                                  </div>
                                )}
                                <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                                  {sk.nameEn}
                                </div>
                              </div>
                            </div>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {sk.reason}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* 4 Passive Charms */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[var(--accent-gold)]">
                    <Flame className="h-4 w-4" /> 4 Bí Thuật (Bị Động)
                  </div>
                  <ol className="space-y-2.5">
                    {combo.passiveCharms.map((ch) => {
                      const href = ch.skillSlug ? `/database/skills/${ch.skillSlug}` : undefined;
                      const resolved = ch.skillSlug
                        ? getEncyclopediaEntry("skills", ch.skillSlug)
                        : undefined;
                      return (
                        <li
                          key={ch.order}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3"
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-gold)] font-mono text-xs font-bold text-[#10213f]">
                              P{ch.order}
                            </span>
                            <RpgItemFrame
                              rarity={resolved?.rarity ?? "SSR"}
                              element={resolved?.element}
                              category="skills"
                              slug={resolved?.slug ?? ch.skillSlug}
                              imageSrc={resolved?.iconUrl}
                              size="sm"
                              label={ch.nameVi}
                            />
                            <div>
                              {href ? (
                                <Link
                                  href={href}
                                  className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline"
                                >
                                  {ch.nameVi}
                                  <ArrowUpRight className="h-3 w-3" />
                                </Link>
                              ) : (
                                <div className="text-xs font-bold text-[var(--text-primary)]">
                                  {ch.nameVi}
                                </div>
                              )}
                              <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                                {ch.nameEn}
                              </div>
                            </div>
                          </div>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {ch.reason}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] p-3 text-xs text-[var(--text-primary)] space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <Ticket className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  Ưu tiên dồn vé quay ({branch.nameVi}):
                </div>
                <div>• <strong>Ước Nguyện (T1–T3):</strong> {branch.ticketPriority.wishTargetVi}</div>
                <div>• <strong>Khế Ước Sao (T4):</strong> {branch.ticketPriority.starPactTargetVi}</div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-[var(--text-primary)]">
                  <strong className="text-emerald-700 dark:text-emerald-300">
                    Mẹo xoay chiêu:
                  </strong>{" "}
                  {combo.rotationTip}
                </div>
                <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3.5 text-xs text-[var(--text-primary)]">
                  <strong className="text-[var(--accent-primary)]">
                    Chỉ số trọng tâm Tier {combo.tier}:
                  </strong>{" "}
                  {combo.statFocus}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5 Gear Slots */}
      <section className="sxs-card p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[var(--text-primary)]">
          <Shield className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="text-base font-bold">5 Vị Trí Trang Bị Chuẩn &amp; Dòng Nền Ưu Tiên</h2>
        </div>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          3 ô Tấn Công (Vũ Khí, Vũ Khí Phụ, Giày) và 2 ô Phòng Thủ (Mũ = Kháng Nguyên Tố, Áo Giáp =
          Kháng Vật Lý).
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2.5 pr-3">Vị Trí Trang Bị</th>
                <th className="py-2.5 pr-3">Nhóm</th>
                <th className="py-2.5 pr-3">Dòng Nền Ưu Tiên</th>
                <th className="py-2.5">Lưu Ý Thực Chiến</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {branch.gearSlots.map((slot) => (
                <tr key={slot.slotEn}>
                  <td className="py-2.5 pr-3 font-bold text-[var(--text-primary)]">
                    {slot.slotVi}{" "}
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      ({slot.slotEn})
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        slot.focusType === "offensive"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : slot.focusType === "defensive"
                            ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                            : "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                      }`}
                    >
                      {slot.focusType === "offensive"
                        ? "Tấn công"
                        : slot.focusType === "defensive"
                          ? "Phòng thủ"
                          : "Linh hoạt"}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-emerald-700 dark:text-emerald-300">
                    {slot.recommendedBaseStat}
                  </td>
                  <td className="py-2.5 text-[var(--text-secondary)]">{slot.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
