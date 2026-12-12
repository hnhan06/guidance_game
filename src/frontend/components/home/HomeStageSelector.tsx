"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { ROADMAP_PHASES } from "@/database/roadmap";
import type { TierId } from "@/database/types";
import { TierBadge } from "@/frontend/components/ui/Badges";

export function HomeStageSelector() {
  const [selectedTier, setSelectedTier] = useState<TierId>("T2");
  const currentPhase = ROADMAP_PHASES.find((p) => p.tier === selectedTier) ?? ROADMAP_PHASES[0];

  return (
    <section className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Bạn đang ở giai đoạn nào?</h2>
          <p className="text-xs text-slate-400 sm:text-sm">
            Chọn đúng bậc hiện tại để xem ngay việc cần làm &amp; bẫy tài nguyên cần né.
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {ROADMAP_PHASES.map((phase) => (
            <button
              key={phase.tier}
              onClick={() => setSelectedTier(phase.tier)}
              className={`rounded-2xl border px-3 py-2 text-center font-mono text-xs font-bold transition sm:text-sm ${
                selectedTier === phase.tier
                  ? "border-amber-400 bg-amber-500/20 text-amber-300"
                  : "border-[#25314d] bg-[#0b0f19] text-slate-400 hover:border-slate-500 hover:text-slate-200"
              }`}
            >
              {phase.tier}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-[#25314d] bg-[#0e1422] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <TierBadge tier={currentPhase.tier} />
          <h3 className="text-base font-bold text-slate-100">{currentPhase.titleVi}</h3>
          <span className="text-xs text-sky-300">
            • {currentPhase.levelRange} • {currentPhase.dayRange} • {currentPhase.regionVi}
          </span>
        </div>
        <p className="mt-2 text-sm text-slate-300">{currentPhase.summary}</p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> Việc ưu tiên nhất
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
              {currentPhase.topPriorities.slice(0, 3).map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-red-500/25 bg-red-500/5 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-300">
              <AlertTriangle className="h-4 w-4" /> Sai lầm cần tránh
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
              {currentPhase.criticalMistakes.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Link
            href={`/roadmap#${currentPhase.tier.toLowerCase()}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:underline"
          >
            Đọc chi tiết giai đoạn {currentPhase.tier} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
