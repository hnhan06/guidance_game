"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckSquare,
  Clock,
  Sparkles,
  Square,
  Swords,
  Zap,
} from "lucide-react";
import { CLASS_BRANCHES } from "@/database/classes";
import { DAILY_CHECKLIST_ITEMS } from "@/database/roadmap";
import type {
  EncyclopediaCategory,
  GameRarity,
  PowerAuditInput,
} from "@/database/types";
import { rankNextBestActions } from "@/extensions/agent-tracker";
import { analyzeCurrentPower } from "@/extensions/power-audit";
import { calculateBedExpStatus } from "@/extensions/treasure-tracker";
import { RpgItemFrame, SeverityBadge } from "@/frontend/components/ui/Badges";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";

interface DailyState {
  dateKey: string;
  checkedIds: string[];
  bedLastClaimTs: number;
}

const DEFAULT_DAILY_STATE: DailyState = {
  dateKey: "",
  checkedIds: [],
  bedLastClaimTs: 0,
};

const DEFAULT_PROFILE_FALLBACK: PowerAuditInput = {
  level: 95,
  combatPower: 1_650_000,
  serverDay: 38,
  classBranch: "sorcerer",
  budget: "f2p",
  currentMap: "Aqualis XI",
  totalClassLevel: 72,
  t2ClassLevel: 24,
  atkFlat: 54_000,
  defFlat: 24_500,
  hpFlat: 520_000,
  playerSpd: 14_800,
  bossSpd: 12_500,
  critRatePct: 38,
  critDmgPct: 125,
  blockRatePct: 12,
  accuracyPct: 24,
  buffDmgPct: 10,
  dmgResPct: 10,
  healBuffPct: 0,
  monsterDmgPct: 12,
  elementalMasteryFlat: 3800,
  elementalMasteryPct: 35,
  elementalResFlat: 1800,
  physicalMasteryFlat: 300,
  physicalResFlat: 1700,
  harmonyLight: 1800,
  harmonyWind: 400,
  harmonyWater: 300,
  harmonyFire: 250,
  harmonyDark: 250,
  targetBossId: "griffin",
  characterName: "ChiếnBinhVN",
  serverTag: "S1",
  equippedLoadout: {
    techniques: ["sam-set-than", "thuat-rong-nuoc", "lua-thien-thach", "con-gio-hoan-hy"],
    arcana: ["thi-trien-tuc-thi", "bi-thuat-sam-set", "hao-quang-bat-on", "ma-luc-tuon-trao"],
    mainFantomonId: "pandarial",
  },
  stellatie: 120,
  skillTickets: 35,
  dawnium: 3400,
  fateFruits: 180,
  petCrystals: 60,
  aurodrasilEnergy: 2250,
  spareGearShards: 24,
  relicRollPct: 68,
};

const QUICK_SHORTCUTS: ReadonlyArray<{
  href: string;
  label: string;
  category: EncyclopediaCategory;
  rarity: GameRarity;
  slug: string;
}> = [
  {
    href: "/database?cat=skills",
    label: "Kỹ năng",
    category: "skills",
    rarity: "SSR",
    slug: "skill-light",
  },
  {
    href: "/classes",
    label: "Hệ phái",
    category: "equipment",
    rarity: "UR",
    slug: "class-sorcerer",
  },
  {
    href: "/database?cat=relics",
    label: "Cổ vật",
    category: "relics",
    rarity: "MR",
    slug: "relic-default",
  },
  {
    href: "/database?cat=codes",
    label: "Giftcode",
    category: "codes",
    rarity: "SR",
    slug: "code-gift",
  },
  {
    href: "/qa",
    label: "Hỏi đáp",
    category: "fantomons",
    rarity: "LR",
    slug: "boss-orochi",
  },
];

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function formatCombatPower(cp: number): string {
  if (!Number.isFinite(cp) || cp <= 0) return "0";
  if (cp >= 1_000_000) return `${(cp / 1_000_000).toFixed(2)}M`;
  if (cp >= 1_000) return `${Math.round(cp / 1_000)}K`;
  return cp.toLocaleString("vi-VN");
}

export function AssistantDashboard() {
  const [daily, setDaily] = useLocalStorage<DailyState>(
    "sxs_v1_daily_checklist",
    DEFAULT_DAILY_STATE
  );
  const [profile] = useLocalStorage<PowerAuditInput>(
    "sxs_v1_power_audit",
    DEFAULT_PROFILE_FALLBACK
  );
  const [nowTs, setNowTs] = useState<number | null>(null);

  useEffect(() => {
    const currentNow = Date.now();
    setNowTs(currentNow);

    const today = getTodayKey();
    setDaily((prev) => {
      const needsDateReset = prev.dateKey !== today;
      const needsBedInit = !prev.bedLastClaimTs;
      if (!needsDateReset && !needsBedInit) return prev;
      return {
        dateKey: today,
        checkedIds: prev.dateKey && prev.dateKey !== today ? [] : prev.checkedIds,
        bedLastClaimTs: prev.bedLastClaimTs || currentNow - 8 * 3600 * 1000,
      };
    });

    const timer = setInterval(() => setNowTs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [setDaily]);

  const toggleChecklist = (id: string) => {
    const today = getTodayKey();
    setDaily((prev) => {
      const exists = prev.checkedIds.includes(id);
      return {
        ...prev,
        dateKey: today,
        checkedIds: exists
          ? prev.checkedIds.filter((x) => x !== id)
          : [...prev.checkedIds, id],
      };
    });
  };

  const bedStatus = useMemo(() => {
    if (nowTs === null || !daily.bedLastClaimTs) {
      return {
        hoursElapsed: 0,
        percentFull: 0,
        severity: "good" as const,
        advice: "Đang đồng bộ đồng hồ EXP giường...",
      };
    }
    return calculateBedExpStatus(daily.bedLastClaimTs, nowTs);
  }, [daily.bedLastClaimTs, nowTs]);

  const topActions = useMemo(() => {
    const report = analyzeCurrentPower(profile);
    return rankNextBestActions(profile, report).slice(0, 3);
  }, [profile]);

  const classInfo = CLASS_BRANCHES.find((b) => b.slug === profile.classBranch);
  const doneCount = daily.checkedIds.length;

  return (
    <div className="space-y-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Block 1: Nhắc việc hôm nay */}
        <section className="sxs-card flex flex-col justify-between space-y-4 p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Clock className="h-4 w-4 text-[var(--accent-gold)]" />
              Nhắc việc hôm nay
            </h2>
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--text-secondary)]">
              {doneCount}/{DAILY_CHECKLIST_ITEMS.length} việc
            </span>
          </div>

          {/* Compact 36h Bed EXP Bar */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                EXP Giường (36h)
              </span>
              <SeverityBadge
                severity={bedStatus.severity}
                label={`${bedStatus.hoursElapsed}h / 36h (${bedStatus.percentFull}%)`}
              />
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className={`h-full transition-all ${
                  bedStatus.severity === "critical"
                    ? "bg-red-500"
                    : bedStatus.severity === "warn"
                      ? "bg-amber-400"
                      : "bg-emerald-500"
                }`}
                style={{ width: `${bedStatus.percentFull}%` }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="truncate text-[11px] text-[var(--text-secondary)]">
                {bedStatus.advice}
              </span>
              <button
                type="button"
                onClick={() =>
                  setDaily((prev) => ({
                    ...prev,
                    dateKey: getTodayKey(),
                    bedLastClaimTs: Date.now(),
                  }))
                }
                className="shrink-0 rounded-lg bg-[var(--accent-gold)] px-3 py-1.5 text-xs font-bold text-[#10213f] transition hover:brightness-105"
              >
                Vừa thu hoạch
              </button>
            </div>
          </div>

          {/* Compact 6 Daily Checklist Items */}
          <ul className="grid gap-2 sm:grid-cols-2">
            {DAILY_CHECKLIST_ITEMS.map((item) => {
              const checked = daily.checkedIds.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggleChecklist(item.id)}
                    className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                      checked
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50"
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <span className={`truncate font-medium ${checked ? "line-through" : ""}`}>
                      {item.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Block 2: Gợi ý hành động */}
        <section className="sxs-card flex flex-col justify-between space-y-4 p-5 lg:col-span-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <Zap className="h-4 w-4 text-[var(--accent-primary)]" />
                Gợi ý hành động
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] px-3 py-0.5 text-xs font-bold text-[var(--accent-primary)]">
                <Swords className="h-3.5 w-3.5" />
                {classInfo?.nameVi ?? "Thuật Sĩ"} • Lv {profile.level} • LC{" "}
                {formatCombatPower(profile.combatPower)}
              </span>
            </div>

            <ol className="space-y-2.5">
              {topActions.map((action, idx) => (
                <li
                  key={action.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] font-mono text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          {action.title}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                          {action.concreteStep}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--accent-primary)]">
                      {action.impactScore}đ
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              Cập nhật chỉ số từ ảnh nhân vật
            </span>
            <Link
              href="/agent"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
            >
              <Camera className="h-3.5 w-3.5" />
              Quét 7 ảnh cập nhật
            </Link>
          </div>
        </section>
      </div>

      {/* Block 3: Tra cứu nhanh */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Tra cứu nhanh
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {QUICK_SHORTCUTS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="sxs-card group flex items-center gap-3 p-3 transition hover:border-[var(--accent-primary)]"
            >
              <RpgItemFrame
                rarity={item.rarity}
                category={item.category}
                slug={item.slug}
                size="sm"
                label={item.label}
              />
              <span className="truncate text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
