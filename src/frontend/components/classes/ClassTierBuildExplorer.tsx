"use client";

import { useState } from "react";
import type { ClassBranch, TierId } from "@/database/types";
import { TierBadge } from "@/frontend/components/ui/Badges";
import { Flame, Shield, Sparkles, Swords } from "lucide-react";

const TIERS: TierId[] = ["T1", "T2", "T3", "T4"];

export function ClassTierBuildExplorer({ branch }: { branch: ClassBranch }) {
  const [selectedTier, setSelectedTier] = useState<TierId>("T3");

  const activeStep = branch.evolution.find((e) => e.tier === selectedTier) ?? branch.evolution[0];
  const tierCombos = branch.skillCombos.filter((c) => c.tier === selectedTier);

  return (
    <div className="space-y-6">
      {/* Tier Selector */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              Chọn Bậc Chuyển Chức (Tier) để xem Combo Kỳ Cựu
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Bộ kỹ năng dưới đây được tổng hợp từ game thủ kỳ cựu (Prydwen / Reddit / cộng đồng VN) — loại bỏ hoàn toàn bộ kỹ năng cơ bản mặc định trong game.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {TIERS.map((tier) => {
              const step = branch.evolution.find((e) => e.tier === tier);
              const active = selectedTier === tier;
              return (
                <button
                  key={tier}
                  onClick={() => setSelectedTier(tier)}
                  className={`rounded-2xl border px-3 py-2 text-center transition ${
                    active
                      ? "border-amber-400 bg-amber-500/20 text-amber-300 shadow-sm"
                      : "border-[var(--border-subtle)] bg-[var(--bg-muted)] text-slate-300 hover:border-slate-500"
                  }`}
                >
                  <div className="font-mono text-xs font-bold">{tier}</div>
                  <div className="truncate text-[11px] opacity-85">{step?.nameVi}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Tier Info Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs">
          <div className="flex items-center gap-2">
            <TierBadge tier={activeStep.tier} />
            <span className="font-bold text-slate-100">
              {activeStep.nameVi} ({activeStep.nameEn})
            </span>
            <span className="text-sky-300">• Mở ở Lv {activeStep.unlockLevel} • {activeStep.region}</span>
          </div>
          <span className="text-amber-200">{activeStep.highlight}</span>
        </div>

        {/* Skill Combos for Selected Tier */}
        <div className="mt-5 space-y-5">
          {tierCombos.map((combo) => (
            <div key={combo.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-3 py-0.5 text-[11px] font-bold text-sky-300">
                    <Sparkles className="h-3 w-3" /> {combo.modeLabel}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-amber-300">{combo.title}</h3>
                  <div className="text-[11px] text-slate-400">Nguồn thực chiến: {combo.sourceNote}</div>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* 4 Active Skills in Exact Cast Order */}
                <div className="rounded-2xl border border-amber-500/25 bg-[var(--bg-surface)] p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-300">
                    <Swords className="h-4 w-4" /> 4 Chiến Kỹ Chủ Động (Đúng Thứ Tự 1 → 4)
                  </div>
                  <ol className="space-y-2.5">
                    {combo.activeSkills.map((sk) => (
                      <li key={sk.order} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500/20 font-mono text-xs font-bold text-amber-300">
                            {sk.order}
                          </span>
                          <div>
                            <div className="text-xs font-bold text-slate-100">{sk.nameVi}</div>
                            <div className="font-mono text-[11px] text-sky-300">{sk.nameEn}</div>
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{sk.reason}</p>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* 4 Passive Charms */}
                <div className="rounded-2xl border border-sky-500/25 bg-[var(--bg-surface)] p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-300">
                    <Flame className="h-4 w-4" /> 4 Bí Thuật Bị Động (Charms / Passives)
                  </div>
                  <ol className="space-y-2.5">
                    {combo.passiveCharms.map((ch) => (
                      <li key={ch.order} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 font-mono text-xs font-bold text-sky-300">
                            P{ch.order}
                          </span>
                          <div>
                            <div className="text-xs font-bold text-slate-100">{ch.nameVi}</div>
                            <div className="font-mono text-[11px] text-amber-300">{ch.nameEn}</div>
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{ch.reason}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                  <strong>Mẹo xoay chiêu (Rotation):</strong> {combo.rotationTip}
                </div>
                <div className="rounded-xl border border-purple-500/25 bg-purple-500/10 p-3.5 text-xs text-purple-200">
                  <strong>Chỉ số trọng tâm Tier {combo.tier}:</strong> {combo.statFocus}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5 Exact In-Game Gear Slots */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex items-center gap-2 text-slate-100">
          <Shield className="h-5 w-5 text-sky-400" />
          <h2 className="text-base font-bold">5 Vị Trí Trang Bị Chuẩn Trong Game &amp; Dòng Nền Ưu Tiên</h2>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Phân biệt rõ 3 ô Tấn Công (Vũ Khí, Vũ Khí Phụ, Giày) và 2 ô Phòng Thủ (Mũ = Kháng Nguyên Tố, Áo Giáp = Kháng Vật Lý).
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-slate-400">
                <th className="py-2.5 pr-3">Vị Trí Trang Bị</th>
                <th className="py-2.5 pr-3">Nhóm</th>
                <th className="py-2.5 pr-3">Dòng Nền Ưu Tiên</th>
                <th className="py-2.5">Lưu Ý Thực Chiến</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {branch.gearSlots.map((slot) => (
                <tr key={slot.slotEn}>
                  <td className="py-2.5 pr-3 font-bold text-slate-100">
                    {slot.slotVi} <span className="font-mono text-[11px] text-slate-400">({slot.slotEn})</span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        slot.focusType === "offensive"
                          ? "bg-amber-500/15 text-amber-300"
                          : slot.focusType === "defensive"
                            ? "bg-sky-500/15 text-sky-300"
                            : "bg-purple-500/15 text-purple-300"
                      }`}
                    >
                      {slot.focusType === "offensive" ? "Tấn công" : slot.focusType === "defensive" ? "Phòng thủ" : "Linh hoạt"}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-emerald-300">{slot.recommendedBaseStat}</td>
                  <td className="py-2.5 text-slate-300">{slot.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
