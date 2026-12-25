"use client";

import { useEffect, useState } from "react";
import { DAILY_CHECKLIST_ITEMS } from "@/database/roadmap";
import { calculateBedExpStatus } from "@/extensions/treasure-tracker";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { SeverityBadge } from "@/frontend/components/ui/Badges";
import { CheckSquare, Clock, RotateCcw, Square } from "lucide-react";

interface DailyState {
  dateKey: string;
  checkedIds: string[];
  bedLastClaimTs: number;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function DailyChecklistPanel() {
  const [state, setState] = useLocalStorage<DailyState>("sxs_v1_daily_checklist", {
    dateKey: getTodayKey(),
    checkedIds: [],
    bedLastClaimTs: Date.now() - 8 * 3600 * 1000,
  });

  const [nowTs, setNowTs] = useState<number>(() => Date.now());

  useEffect(() => {
    const today = getTodayKey();
    if (state.dateKey !== today) {
      setState((prev) => ({ ...prev, dateKey: today, checkedIds: [] }));
    }
    const timer = setInterval(() => setNowTs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [state.dateKey, setState]);

  const toggleItem = (id: string) => {
    setState((prev) => {
      const exists = prev.checkedIds.includes(id);
      return {
        ...prev,
        dateKey: getTodayKey(),
        checkedIds: exists ? prev.checkedIds.filter((x) => x !== id) : [...prev.checkedIds, id],
      };
    });
  };

  const bedStatus = calculateBedExpStatus(state.bedLastClaimTs, nowTs);
  const doneCount = state.checkedIds.length;

  return (
    <div className="space-y-5">
      {/* Bed EXP 36h Tracker */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-300">
            <Clock className="h-5 w-5" />
            <h2 className="text-base font-bold">Đồng Hồ EXP Giường (Trần Tối Đa 36 Giờ)</h2>
          </div>
          <SeverityBadge
            severity={bedStatus.severity}
            label={`${bedStatus.hoursElapsed}h / 36h (${bedStatus.percentFull}%)`}
          />
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
          <div
            className={`h-full transition-all ${
              bedStatus.severity === "critical"
                ? "bg-red-500"
                : bedStatus.severity === "warn"
                  ? "bg-amber-400"
                  : "bg-emerald-400"
            }`}
            style={{ width: `${bedStatus.percentFull}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-300">{bedStatus.advice}</p>
          <button
            onClick={() => setState((p) => ({ ...p, bedLastClaimTs: Date.now() }))}
            className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
          >
            Vừa thu hoạch EXP Giường
          </button>
        </div>
      </div>

      {/* 6 Daily Checklist */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Checklist 6 Đầu Việc Bắt Buộc Hằng Ngày ({doneCount}/{DAILY_CHECKLIST_ITEMS.length})
            </h2>
            <p className="text-xs text-slate-400">Tự động lưu trên trình duyệt và làm mới khi sang ngày mới.</p>
          </div>
          <button
            onClick={() => setState((p) => ({ ...p, checkedIds: [] }))}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1.5 text-xs text-slate-300 hover:border-amber-400/50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Bỏ tick hết
          </button>
        </div>

        <ul className="mt-4 space-y-2.5">
          {DAILY_CHECKLIST_ITEMS.map((item) => {
            const checked = state.checkedIds.includes(item.id);
            return (
              <li key={item.id}>
                <button
                  onClick={() => toggleItem(item.id)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    checked
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-[var(--border-subtle)] bg-[var(--bg-muted)] hover:border-slate-500"
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  ) : (
                    <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
                  )}
                  <div className="flex-1">
                    <div className={`text-sm font-semibold ${checked ? "text-emerald-200 line-through" : "text-slate-100"}`}>
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{item.detail}</p>
                  </div>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                    {item.tag}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
