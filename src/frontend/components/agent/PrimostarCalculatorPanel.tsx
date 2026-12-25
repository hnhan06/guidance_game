"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Star } from "lucide-react";
import { ASTRAL_PACT_MILESTONES } from "@/database/astralpact";
import type { PrimostarCalcInput, SpendTier } from "@/database/types";
import { calculatePrimostarPlan } from "@/extensions/primostar-calculator";

export function PrimostarCalculatorPanel() {
  const [form, setForm] = useState<PrimostarCalcInput>({
    season: "S1",
    spendTier: "f2p",
    currentStars: 92,
    avgGearLevel: 95,
    avgSkillLevel: 97,
    avgRelicLevel: 11,
    daysRemaining: 6,
    dailyStamina: 300,
    currentMaterials: {
      rawOre: 450,
      refinedStone: 120,
      rolla: 600_000,
      battleEssence: 180,
      timeSand: 90,
    },
  });

  const result = useMemo(() => calculatePrimostarPlan(form), [form]);

  return (
    <div className="space-y-5">
      <section className="sxs-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
              <Star className="h-5 w-5 text-[var(--accent-gold)]" />
              Tính Sao Nguyên Thủy &amp; Chia Thể Lực (Hợp Ước Tinh Tượng)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              So sánh tỷ giá Mùa 1 (100đ/sao) vs Mùa 2 (27đ/sao) và tính chính xác lượng Cát / Sắt
              cần đào để chốt tròn mốc 88 / 104 / 128 / 176 / 200 sao.
            </p>
          </div>
        </div>

        {/* Inputs */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Mùa giải</span>
            <select
              value={form.season}
              onChange={(e) =>
                setForm((p) => ({ ...p, season: e.target.value as "S1" | "S2" }))
              }
              className="sxs-input w-full px-3 py-2 font-semibold"
            >
              <option value="S1">Mùa 1 (100 điểm/sao)</option>
              <option value="S2">Mùa 2 — Xứ Rồng (27 điểm/sao)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Nhóm nạp</span>
            <select
              value={form.spendTier ?? "f2p"}
              onChange={(e) =>
                setForm((p) => ({ ...p, spendTier: e.target.value as SpendTier }))
              }
              className="sxs-input w-full px-3 py-2 font-semibold"
            >
              <option value="f2p">F2P</option>
              <option value="light">Nạp nhẹ</option>
              <option value="mid">Nạp vừa</option>
              <option value="whale">Whale</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Số sao hiện tại</span>
            <input
              type="number"
              min={0}
              max={250}
              value={form.currentStars}
              onChange={(e) =>
                setForm((p) => ({ ...p, currentStars: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="sxs-input w-full px-3 py-2 font-mono font-bold"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Mốc sao mục tiêu</span>
            <select
              value={form.targetStars ?? ""}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  targetStars: e.target.value ? Number(e.target.value) : undefined,
                }))
              }
              className="sxs-input w-full px-3 py-2 font-mono font-semibold"
            >
              <option value="">Tự động theo nhóm</option>
              {ASTRAL_PACT_MILESTONES.map((m) => (
                <option key={m.stars} value={m.stars}>
                  {m.stars}★ — {m.tierLabelVi}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Cấp Trang bị TB</span>
            <input
              type="number"
              min={1}
              value={form.avgGearLevel}
              onChange={(e) =>
                setForm((p) => ({ ...p, avgGearLevel: Math.max(1, Number(e.target.value) || 1) }))
              }
              className="sxs-input w-full px-3 py-2 font-mono"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Cấp Kỹ năng TB</span>
            <input
              type="number"
              min={1}
              value={form.avgSkillLevel}
              onChange={(e) =>
                setForm((p) => ({ ...p, avgSkillLevel: Math.max(1, Number(e.target.value) || 1) }))
              }
              className="sxs-input w-full px-3 py-2 font-mono"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Cấp Cổ Vật TB</span>
            <input
              type="number"
              min={1}
              value={form.avgRelicLevel}
              onChange={(e) =>
                setForm((p) => ({ ...p, avgRelicLevel: Math.max(1, Number(e.target.value) || 1) }))
              }
              className="sxs-input w-full px-3 py-2 font-mono"
            />
          </label>

          <label className="space-y-1">
            <span className="font-bold text-[var(--text-secondary)]">Ngày còn lại / Thể lực</span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={form.daysRemaining}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    daysRemaining: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="sxs-input w-full px-2.5 py-2 font-mono"
                aria-label="Số ngày còn lại"
              />
              <input
                type="number"
                min={1}
                value={form.dailyStamina}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    dailyStamina: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="sxs-input w-full px-2.5 py-2 font-mono"
                aria-label="Thể lực mỗi ngày"
              />
            </div>
          </label>
        </div>
      </section>

      {/* Output */}
      <section className="sxs-bento p-5 space-y-4">
        {result.s1OverpushWarningVi && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-500/12 p-3.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{result.s1OverpushWarningVi}</span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded-2xl bg-[var(--bg-muted)] p-3.5">
            <div className="text-[var(--text-muted)]">Mốc chốt đề xuất</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-[var(--accent-primary)]">
              {result.targetStars}★
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {result.recommendedMilestone.rewardSummaryVi}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--bg-muted)] p-3.5">
            <div className="text-[var(--text-muted)]">Điểm cần thêm</div>
            <div className="mt-1 font-mono text-xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {result.pointsNeeded.toLocaleString("vi-VN")}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {result.starCostPerUnit} điểm/sao ({form.season})
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--bg-muted)] p-3.5">
            <div className="text-[var(--text-muted)]">Chia Thể Lực Ngày</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-[var(--accent-primary)] tabular-nums">
              {result.sandStaminaPct}% Cát / {result.ironStaminaPct}% Sắt
            </div>
            <div className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
              <div
                className="bg-[var(--accent-gold)]"
                style={{ width: `${result.sandStaminaPct}%` }}
              />
              <div
                className="bg-[var(--accent-primary)]"
                style={{ width: `${result.ironStaminaPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--bg-muted)] p-3.5">
            <div className="text-[var(--text-muted)]">Khả thi trước cuối mùa</div>
            <div className="mt-1 inline-flex items-center gap-1.5 font-mono text-lg font-extrabold">
              <CheckCircle2
                className={`h-4 w-4 ${
                  result.withinSeasonFeasible ? "text-emerald-500" : "text-red-500"
                }`}
              />
              {result.estimatedDaysNeeded} ngày
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {result.withinSeasonFeasible ? "Kịp tiến độ" : "Thiếu ngày — nên chốt mốc dưới"}
            </div>
          </div>
        </div>

        {/* Material Deficits */}
        <div className="grid gap-2 sm:grid-cols-5 text-xs">
          {result.materialDeficits.map((d) => (
            <div
              key={d.materialKey}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3"
            >
              <div className="font-bold text-[var(--text-primary)]">{d.labelVi}</div>
              <div className="mt-1 font-mono text-sm font-extrabold text-[var(--accent-primary)] tabular-nums">
                Thiếu: {d.deficit.toLocaleString("vi-VN")}
              </div>
              <div className="text-[10px] text-[var(--text-muted)]">
                Cần {d.required.toLocaleString("vi-VN")} / Có {d.current.toLocaleString("vi-VN")}
              </div>
            </div>
          ))}
        </div>

        <p className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3 text-xs text-[var(--text-primary)]">
          <strong>Khuyến nghị chiến lược:</strong> {result.adviceVi}
        </p>
      </section>
    </div>
  );
}
