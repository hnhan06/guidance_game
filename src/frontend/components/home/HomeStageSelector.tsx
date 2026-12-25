"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Compass } from "lucide-react";
import { ROADMAP_PHASES } from "@/database/roadmap";
import type { TierId } from "@/database/types";
import { TierBadge } from "@/frontend/components/ui/Badges";

export function HomeStageSelector() {
  const [selectedTier, setSelectedTier] = useState<TierId>("T2");
  const currentPhase =
    ROADMAP_PHASES.find((phase) => phase.tier === selectedTier) ?? ROADMAP_PHASES[0];

  return (
    <section className="sxs-bento p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <Compass className="h-4 w-4" />
            Lộ Trình Thực Chiến T1 → T4
          </div>
          <h2 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
            Bạn đang ở bậc chuyển chức nào?
          </h2>
          <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
            Chọn bậc hiện tại để xem việc ưu tiên và bẫy tài nguyên cần né.
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {ROADMAP_PHASES.map((phase) => (
            <button
              key={phase.tier}
              type="button"
              onClick={() => setSelectedTier(phase.tier)}
              className={`rounded-2xl border px-3 py-2 text-center font-mono text-xs font-bold transition sm:text-sm ${
                selectedTier === phase.tier
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-sm"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--text-primary)]"
              }`}
            >
              {phase.tier}
            </button>
          ))}
        </div>
      </div>

      <div className="sxs-surface-soft mt-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <TierBadge tier={currentPhase.tier} />
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            {currentPhase.titleVi}
          </h3>
          <span className="text-xs font-semibold text-[var(--accent-primary)]">
            • {currentPhase.levelRange} • {currentPhase.dayRange} • {currentPhase.regionVi}
          </span>
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">{currentPhase.summary}</p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> Việc ưu tiên nhất
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {currentPhase.topPriorities.slice(0, 3).map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300">
              <AlertTriangle className="h-4 w-4" /> Sai lầm cần tránh
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {currentPhase.criticalMistakes.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Link
            href={`/database?tab=guides#${currentPhase.tier.toLowerCase()}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] hover:underline"
          >
            Đọc chi tiết giai đoạn {currentPhase.tier} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
