"use client";

import { useMemo } from "react";
import { calculateSpdAnalysis } from "@/extensions/spd-calculator";
import { calculateTreasureProgress } from "@/extensions/treasure-tracker";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { SeverityBadge } from "@/frontend/components/ui/Badges";

export function SpdAndTreasurePanel() {
  const [calcState, setCalcState] = useLocalStorage("sxs_v1_calculators", {
    playerSpd: 7200,
    bossSpd: 5200,
    aurodrasilEnergy: 1650,
  });

  const spd = useMemo(
    () => calculateSpdAnalysis(calcState.playerSpd, calcState.bossSpd),
    [calcState.playerSpd, calcState.bossSpd]
  );
  const treasure = useMemo(
    () => calculateTreasureProgress(calcState.aurodrasilEnergy),
    [calcState.aurodrasilEnergy]
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* SPD / CT Calculator */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <h2 className="text-base font-bold text-amber-300">1. Máy Tính Tốc Độ (SPD) &amp; Lượt Hành Động (CT)</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs">
            <span className="text-slate-400">SPD Nhân Vật</span>
            <input
              type="number"
              value={calcState.playerSpd}
              onChange={(e) => setCalcState((p) => ({ ...p, playerSpd: Number(e.target.value) || 0 }))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-slate-400">SPD Boss</span>
            <input
              type="number"
              value={calcState.bossSpd}
              onChange={(e) => setCalcState((p) => ({ ...p, bossSpd: Number(e.target.value) || 0 }))}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
            />
          </label>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-lg font-bold text-sky-300">Tỷ lệ: {spd.ratio}x SPD Boss</span>
            <SeverityBadge severity={spd.severity} label={spd.zoneLabel} />
          </div>
          <div className="text-xs text-amber-200">
            Ước tính tổng lượt hành động: <strong className="font-mono">~{spd.estimatedCt50} lượt CT / 50 hiệp</strong>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{spd.advice}</p>
        </div>
      </div>

      {/* 3,240 Grand Treasure Hunt Tracker */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <h2 className="text-base font-bold text-sky-300">2. Bộ Theo Dõi Tích Trữ 3.240 Năng Lượng Bí Bảo</h2>
        <label className="block space-y-1 text-xs">
          <span className="text-slate-400">Năng Lượng Aurodrasil hiện có trong kho</span>
          <input
            type="number"
            value={calcState.aurodrasilEnergy}
            onChange={(e) => setCalcState((p) => ({ ...p, aurodrasilEnergy: Number(e.target.value) || 0 }))}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 font-mono text-slate-100"
          />
        </label>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-bold text-slate-100">
              {treasure.currentEnergy.toLocaleString("vi-VN")} / 3.240 ({treasure.percent}%)
            </span>
            <SeverityBadge
              severity={treasure.readyToClear5Floors ? "good" : "warn"}
              label={treasure.readyToClear5Floors ? "ĐỦ DỌN 5 TẦNG" : `Thiếu ${treasure.missingEnergy.toLocaleString("vi-VN")}`}
            />
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div
              className={`h-full transition-all ${treasure.readyToClear5Floors ? "bg-emerald-400" : "bg-amber-400"}`}
              style={{ width: `${treasure.percent}%` }}
            />
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{treasure.advice}</p>
        </div>
      </div>
    </div>
  );
}
