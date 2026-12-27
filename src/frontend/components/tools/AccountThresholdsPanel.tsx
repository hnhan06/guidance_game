"use client";

import { useMemo } from "react";
import Link from "next/link";
import { evaluateSixThresholds, type SixThresholdInput } from "@/extensions/account-checker";
import type { BudgetTier, ClassBranchSlug } from "@/database/types";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { SeverityBadge } from "@/frontend/components/ui/Badges";

const DEFAULT_THRESHOLDS: SixThresholdInput = {
  classBranch: "sorcerer",
  budget: "light",
  totalClassLevel: 45,
  t2ClassLevel: 15,
  dawnium: 2800,
  fateFruits: 190,
  petCrystals: 48,
  elementalMasteryFlat: 1850,
  elementalMasteryPct: 108,
  blockRatePct: 10,
  critRatePct: 35,
  accuracyPct: 20,
};

export function AccountThresholdsPanel() {
  const [form, setForm, resetForm] = useLocalStorage<SixThresholdInput>(
    "sxs_v1_six_thresholds",
    DEFAULT_THRESHOLDS
  );
  const result = useMemo(() => evaluateSixThresholds(form), [form]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Tự Kiểm Tra 6 Ngưỡng Chuẩn Bị T2 → T3</h2>
          <p className="mt-1 text-xs text-slate-400">
            Đối chiếu nhanh 6 mốc sống còn trước khi chuyển chức T3 tại Aqualis IX. (Người chơi T1 hoặc T4 có thể xem lộ trình riêng tại{" "}
            <Link href="/roadmap" className="text-sky-300 underline">Lộ Trình T1–T4</Link>.)
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 font-mono text-sm font-bold text-amber-300">
            Điểm chuẩn: {result.score}%
          </div>
          <button
            onClick={resetForm}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs text-slate-300 hover:border-amber-400/50"
          >
            Đặt lại
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:grid-cols-4">
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">Nghề T2</span>
          <select
            value={form.classBranch}
            onChange={(e) => setForm((p) => ({ ...p, classBranch: e.target.value as ClassBranchSlug }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-2 text-slate-100"
          >
            <option value="sorcerer">Thuật Sĩ</option>
            <option value="sage">Hiền Triết</option>
            <option value="duelist">Đấu Sĩ</option>
            <option value="knight">Kỵ Sĩ</option>
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">Ngân sách</span>
          <select
            value={form.budget}
            onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value as BudgetTier }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-2 text-slate-100"
          >
            <option value="f2p">F2P</option>
            <option value="light">Nạp nhẹ</option>
            <option value="mid">Nạp vừa</option>
          </select>
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">Tổng cấp nghề (/48)</span>
          <input
            type="number"
            value={form.totalClassLevel}
            onChange={(e) => setForm((p) => ({ ...p, totalClassLevel: Number(e.target.value) || 0 }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">Cấp nghề T2 (/16)</span>
          <input
            type="number"
            value={form.t2ClassLevel}
            onChange={(e) => setForm((p) => ({ ...p, t2ClassLevel: Number(e.target.value) || 0 }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">Dawnium</span>
          <input
            type="number"
            value={form.dawnium}
            onChange={(e) => setForm((p) => ({ ...p, dawnium: Number(e.target.value) || 0 }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">Trái Định Mệnh</span>
          <input
            type="number"
            value={form.fateFruits}
            onChange={(e) => setForm((p) => ({ ...p, fateFruits: Number(e.target.value) || 0 }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">Tinh Thể Ảo Thú</span>
          <input
            type="number"
            value={form.petCrystals}
            onChange={(e) => setForm((p) => ({ ...p, petCrystals: Number(e.target.value) || 0 }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="text-slate-400">
            {form.classBranch === "knight" ? "Tỷ Lệ Chặn (%)" : "Tinh Thông NT (số phẳng)"}
          </span>
          <input
            type="number"
            value={
              form.classBranch === "knight"
                ? form.blockRatePct
                : form.elementalMasteryFlat ?? 1850
            }
            onChange={(e) =>
              setForm((p) =>
                p.classBranch === "knight"
                  ? { ...p, blockRatePct: Number(e.target.value) || 0 }
                  : { ...p, elementalMasteryFlat: Number(e.target.value) || 0 }
              )
            }
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
          />
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {result.items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-100">
                #{item.id}. {item.title}
              </h3>
              <SeverityBadge severity={item.severity} label={item.statusLabel} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.recommendation}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
