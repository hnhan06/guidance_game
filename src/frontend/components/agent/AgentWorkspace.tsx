"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CLASS_BRANCHES } from "@/database/index";
import type {
  AgentSnapshot,
  BudgetTier,
  ClassBranchSlug,
  NextBestAction,
  PowerAuditInput,
  StatBenchmarkStatus,
} from "@/database/types";
import { analyzeCurrentPower, parseGameNumber } from "@/extensions/power-audit";
import {
  appendSnapshot,
  computeSnapshotDelta,
  createSnapshot,
  parseSnapshotsSafe,
  rankNextBestActions,
} from "@/extensions/agent-tracker";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { AccountThresholdsPanel } from "@/frontend/components/tools/AccountThresholdsPanel";
import { DailyChecklistPanel } from "@/frontend/components/tools/DailyChecklistPanel";
import { SpdAndTreasurePanel } from "@/frontend/components/tools/SpdAndTreasurePanel";
import {
  SeverityBadge,
  TierBadge,
  VerdictBadge,
} from "@/frontend/components/ui/Badges";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Calculator,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  History,
  MessageSquareText,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
} from "lucide-react";

type AgentTab = "tracker" | "thresholds" | "daily" | "calculators";

const AGENT_TABS: Array<{ id: AgentTab; label: string; icon: typeof Bot }> = [
  { id: "tracker", label: "Trợ Lý Tiến Độ (Agent)", icon: Bot },
  { id: "thresholds", label: "Mốc Tài Khoản", icon: Target },
  { id: "daily", label: "Checklist Ngày", icon: CheckSquare },
  { id: "calculators", label: "Tính SPD & Bí Bảo", icon: Calculator },
];

const PROFILE_STORAGE_KEY = "sxs_v1_power_audit";
const SNAPSHOTS_STORAGE_KEY = "sxs_v2_agent_snapshots";
const MAX_SNAPSHOTS = 30;

const DEFAULT_AGENT_INPUT: PowerAuditInput = {
  level: 55,
  combatPower: 195000,
  serverDay: 7,
  classBranch: "sorcerer",
  budget: "light",
  currentMap: "Rặng Núi Tro Tàn V",
  totalClassLevel: 44,
  t2ClassLevel: 14,
  playerSpd: 6200,
  bossSpd: 5200,
  critRatePct: 16,
  blockRatePct: 8,
  accuracyPct: 14,
  buffDmgPct: 4,
  healBuffPct: 0,
  monsterDmgPct: 3.5,
  elementalMasteryFlat: 720,
  elementalMasteryPct: 0,
  elementalResFlat: 180,
  physicalMasteryFlat: 210,
  physicalResFlat: 160,
  harmonyWind: 240,
  harmonyWater: 180,
  harmonyFire: 120,
  harmonyLight: 950,
  harmonyDark: 220,
  equipmentNote: "",
  relicNote: "",
  equippedSkillsNote: "",
  fantomonTeamNote: "",
  stellatie: 140,
  skillTickets: 30,
  dawnium: 2800,
  fateFruits: 180,
  petCrystals: 45,
  aurodrasilEnergy: 1650,
  spareGearShards: 12,
  relicRollPct: 48,
};

const QUICK_PRESETS: Array<{ id: string; label: string; input: PowerAuditInput }> = [
  {
    id: "t1",
    label: "Tân Thủ T1 (Cấp 35)",
    input: {
      ...DEFAULT_AGENT_INPUT,
      level: 35,
      combatPower: 82000,
      serverDay: 3,
      classBranch: "sorcerer",
      budget: "f2p",
      currentMap: "Thung Lũng Gió III",
      totalClassLevel: 26,
      t2ClassLevel: 0,
      playerSpd: 2600,
      bossSpd: 2200,
      critRatePct: 9,
      blockRatePct: 5,
      accuracyPct: 12,
      buffDmgPct: 3,
      monsterDmgPct: 2,
      elementalMasteryFlat: 260,
      physicalMasteryFlat: 110,
      elementalResFlat: 0,
      physicalResFlat: 0,
      stellatie: 90,
      skillTickets: 15,
      dawnium: 2100,
      fateFruits: 90,
      petCrystals: 0,
      aurodrasilEnergy: 600,
      spareGearShards: 8,
      relicRollPct: 25,
      equipmentNote: "Vũ khí Lam Tinh Thông, Mũ + Áo đang nâng tạm",
    },
  },
  {
    id: "t2",
    label: "Trung Cấp T2 (Cấp 75)",
    input: {
      ...DEFAULT_AGENT_INPUT,
      level: 75,
      combatPower: 640000,
      serverDay: 18,
      classBranch: "sorcerer",
      budget: "light",
      currentMap: "Rặng Núi Tro Tàn IX",
      totalClassLevel: 48,
      t2ClassLevel: 16,
      playerSpd: 8900,
      bossSpd: 6800,
      critRatePct: 22,
      blockRatePct: 12,
      accuracyPct: 19,
      buffDmgPct: 6.5,
      monsterDmgPct: 4.5,
      elementalMasteryFlat: 920,
      physicalMasteryFlat: 320,
      elementalResFlat: 420,
      physicalResFlat: 390,
      stellatie: 310,
      skillTickets: 55,
      dawnium: 3600,
      fateFruits: 240,
      petCrystals: 62,
      aurodrasilEnergy: 2700,
      spareGearShards: 20,
      relicRollPct: 56,
      equipmentNote: "Mũ Kháng NT, Áo Kháng VL, Vũ khí + Phụ + Giày Tinh Thông",
      fantomonTeamNote: "Nyxarchon Main + 3 Sub Lv 80",
    },
  },
  {
    id: "t3",
    label: "Cuối Game T3 (Cấp 120)",
    input: {
      ...DEFAULT_AGENT_INPUT,
      level: 120,
      combatPower: 3150000,
      serverDay: 55,
      classBranch: "sorcerer",
      budget: "mid",
      currentMap: "Aqualis X / Loong Haven",
      totalClassLevel: 72,
      t2ClassLevel: 24,
      playerSpd: 18500,
      bossSpd: 13200,
      critRatePct: 48,
      blockRatePct: 18,
      accuracyPct: 32,
      buffDmgPct: 11,
      monsterDmgPct: 8,
      elementalMasteryFlat: 2950,
      physicalMasteryFlat: 850,
      elementalResFlat: 1350,
      physicalResFlat: 1280,
      stellatie: 120,
      skillTickets: 25,
      dawnium: 5200,
      fateFruits: 340,
      petCrystals: 95,
      aurodrasilEnergy: 3320,
      spareGearShards: 14,
      relicRollPct: 72,
      equipmentNote: "Bộ 3 Vàng + 2 Đỏ, 2 set Mũ NT & Áo VL",
      relicNote: "4 ô Cộng Hưởng Ánh Sáng tối đa",
      equippedSkillsNote: "Divine Wrath + Thiên Lôi + Bí Thuật Sấm Sét",
      fantomonTeamNote: "Nyxarchon Lv 110 + Pandarial + 2 Sub",
    },
  },
];

const ACTION_CATEGORY_META: Record<
  NextBestAction["category"],
  { label: string; className: string }
> = {
  gear: {
    label: "Trang Bị",
    className: "border-amber-500/35 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]",
  },
  stats: {
    label: "Chỉ Số",
    className: "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300",
  },
  gacha: {
    label: "Tài Nguyên / Gacha",
    className: "border-purple-500/35 bg-purple-500/10 text-purple-700 dark:text-purple-300",
  },
  progression: {
    label: "Tiến Độ LC",
    className: "border-blue-500/35 bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)]",
  },
  map: {
    label: "Đẩy Ải / Map",
    className: "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
};

const BENCHMARK_STATUS_STYLES: Record<
  StatBenchmarkStatus,
  { pill: string; bar: string }
> = {
  critical_low: {
    pill: "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300",
    bar: "bg-red-500",
  },
  low: {
    pill: "border-amber-500/35 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]",
    bar: "bg-amber-500",
  },
  optimal: {
    pill: "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    bar: "bg-emerald-500",
  },
  excess: {
    pill: "border-blue-500/35 bg-[var(--accent-secondary-soft)] text-[var(--accent-secondary)]",
    bar: "bg-blue-500",
  },
  wasted: {
    pill: "border-fuchsia-500/35 bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300",
    bar: "bg-fuchsia-500",
  },
};

function resolveAgentTab(raw: string | null): AgentTab {
  if (raw === "thresholds" || raw === "daily" || raw === "calculators" || raw === "tracker") {
    return raw;
  }
  return "tracker";
}

function formatSigned(val: number, suffix = ""): string {
  const rounded = Math.round(val * 100) / 100;
  if (rounded > 0) return `+${rounded.toLocaleString("vi-VN")}${suffix}`;
  if (rounded < 0) return `${rounded.toLocaleString("vi-VN")}${suffix}`;
  return `0${suffix}`;
}

function formatTimestamp(ms: number): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

function deltaToneClass(val: number, invertGood = false): string {
  if (val === 0) return "text-[var(--text-muted)]";
  const isPositiveGood = invertGood ? val < 0 : val > 0;
  return isPositiveGood
    ? "text-emerald-700 dark:text-emerald-300"
    : "text-red-700 dark:text-red-300";
}

export function AgentWorkspace() {
  const router = useRouter();
  const params = useSearchParams();
  const rawTab = params.get("tab");

  const [activeTab, setActiveTab] = useState<AgentTab>(() => resolveAgentTab(rawTab));
  const [formInput, setFormInput, resetFormInput] = useLocalStorage<PowerAuditInput>(
    PROFILE_STORAGE_KEY,
    DEFAULT_AGENT_INPUT
  );
  const [cpText, setCpText] = useState<string>(String(DEFAULT_AGENT_INPUT.combatPower));
  const cpDirtyRef = useRef(false);
  const [snapshotLabel, setSnapshotLabel] = useState<string>("");
  const [snapshots, setSnapshots] = useState<AgentSnapshot[]>([]);
  const [snapshotsLoaded, setSnapshotsLoaded] = useState(false);
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(resolveAgentTab(rawTab));
  }, [rawTab]);

  // Sync CP text only on initial localStorage hydration (never clobber user typing K/M/decimals)
  useEffect(() => {
    if (!cpDirtyRef.current) {
      setCpText(String(formInput.combatPower));
    }
  }, [formInput.combatPower]);

  // Load snapshots safely via parseSnapshotsSafe
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SNAPSHOTS_STORAGE_KEY);
      setSnapshots(parseSnapshotsSafe(raw));
    } catch {
      setSnapshots([]);
    } finally {
      setSnapshotsLoaded(true);
    }
  }, []);

  // Persist snapshots safely
  useEffect(() => {
    if (!snapshotsLoaded) return;
    try {
      window.localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(snapshots));
    } catch {
      // Ignore storage quota errors
    }
  }, [snapshots, snapshotsLoaded]);

  const handleSelectTab = (next: AgentTab) => {
    setActiveTab(next);
    router.replace(`/agent?tab=${next}`, { scroll: false });
  };

  const updateField = <K extends keyof PowerAuditInput>(
    key: K,
    value: PowerAuditInput[K]
  ) => {
    setFormInput((prev) => ({ ...prev, [key]: value }));
  };

  const updateNum = (key: keyof PowerAuditInput, raw: string) => {
    const parsed = parseGameNumber(raw);
    setFormInput((prev) => ({ ...prev, [key]: parsed }));
  };

  const handleApplyPreset = (presetInput: PowerAuditInput, label: string) => {
    cpDirtyRef.current = false;
    setFormInput(presetInput);
    setCpText(String(presetInput.combatPower));
    setSavedNotice(`Đã điền nhanh mẫu "${label}". Bấm "Lưu Mốc & Phân Tích" để ghi nhận vào lịch sử.`);
  };

  const handleSaveAndAnalyze = () => {
    const parsedCp = parseGameNumber(cpText);
    const normalizedInput: PowerAuditInput = {
      ...formInput,
      combatPower: parsedCp,
    };
    setFormInput(normalizedInput);

    const nextSnap = createSnapshot(normalizedInput, snapshotLabel || undefined);
    setSnapshots((prev) => appendSnapshot(prev, nextSnap, MAX_SNAPSHOTS));
    setSnapshotLabel("");
    setSavedNotice(`Đã lưu mốc "${nextSnap.label}" và cập nhật phân tích tiến độ.`);
  };

  const handleDeleteSnapshot = (id: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleClearSnapshots = () => {
    setSnapshots([]);
    setSavedNotice("Đã xóa toàn bộ lịch sử mốc tiến độ.");
  };

  const handleLoadSnapshot = (snap: AgentSnapshot) => {
    cpDirtyRef.current = false;
    setFormInput({ ...DEFAULT_AGENT_INPUT, ...snap.input });
    setCpText(String(snap.input.combatPower));
    setSavedNotice(`Đã nạp lại chỉ số từ mốc "${snap.label}".`);
  };

  const report = useMemo(() => analyzeCurrentPower(formInput), [formInput]);
  const nextBestActions = useMemo(
    () => rankNextBestActions(formInput, report),
    [formInput, report]
  );

  const latestSnapshot = snapshots[0] ?? null;
  const previousSnapshot = snapshots[1] ?? null;
  const latestDelta = useMemo(() => {
    if (!latestSnapshot) return null;
    return computeSnapshotDelta(previousSnapshot, latestSnapshot);
  }, [latestSnapshot, previousSnapshot]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Trợ Lý <span className="text-[var(--accent-primary)]">Agent</span> &amp; Công Cụ Tiến Độ
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Theo dõi biến động Lực Chiến theo từng mốc, xếp hạng hành động ưu tiên và chẩn đoán chỉ số hoàn toàn cục bộ trên trình duyệt.
          </p>
        </div>

        <Link
          href="/qa?tab=ml"
          className="inline-flex items-center gap-1.5 self-start rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-secondary)] transition hover:border-[var(--accent-secondary)] sm:self-auto"
        >
          <MessageSquareText className="h-3.5 w-3.5" />
          Hỏi ML theo hồ sơ này <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* 4 Sub-tabs */}
      <div
        role="tablist"
        aria-label="Công cụ Agent"
        className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4"
      >
        {AGENT_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectTab(t.id)}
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

      {/* TAB 1: AGENT PROGRESS TRACKER */}
      {activeTab === "tracker" && (
        <div className="space-y-6">
          {/* Quick-fill Presets */}
          <div className="sxs-card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Mẫu điền nhanh:
              </span>
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleApplyPreset(p.input, p.label)}
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--accent-primary)]"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                cpDirtyRef.current = false;
                resetFormInput();
                setCpText(String(DEFAULT_AGENT_INPUT.combatPower));
                setSavedNotice("Đã đặt lại biểu mẫu về giá trị mặc định.");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại mẫu
            </button>
          </div>

          {savedNotice && (
            <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {savedNotice}
            </div>
          )}

          {/* Profile Input Form (ZERO image upload controls) */}
          <section className="sxs-card space-y-6 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                1. Hồ Sơ Nhân Vật &amp; Tài Nguyên Hiện Tại
              </h2>
              <div className="flex items-center gap-2">
                <TierBadge tier={report.detectedTier} />
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Tự động lưu cục bộ
                </span>
              </div>
            </div>

            {/* Group A: Core Info */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Cấp Nhân Vật</span>
                <input
                  type="number"
                  min={1}
                  value={formInput.level}
                  onChange={(e) => updateNum("level", e.target.value)}
                  className="sxs-input w-full px-3 py-2 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Lực Chiến (hỗ trợ 195K, 1.4M)
                </span>
                <input
                  type="text"
                  value={cpText}
                  onChange={(e) => {
                    cpDirtyRef.current = true;
                    setCpText(e.target.value);
                    updateField("combatPower", parseGameNumber(e.target.value));
                  }}
                  placeholder="VD: 195000 hoặc 195K"
                  className="sxs-input w-full px-3 py-2 font-mono text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Nhánh Nghề</span>
                <select
                  value={formInput.classBranch}
                  onChange={(e) =>
                    updateField("classBranch", e.target.value as ClassBranchSlug)
                  }
                  className="sxs-input w-full px-3 py-2 text-sm"
                >
                  {CLASS_BRANCHES.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.nameVi} ({b.nameEn})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Ngân Sách</span>
                <select
                  value={formInput.budget}
                  onChange={(e) => updateField("budget", e.target.value as BudgetTier)}
                  className="sxs-input w-full px-3 py-2 text-sm"
                >
                  <option value="f2p">F2P (Chay)</option>
                  <option value="light">Nạp Nhẹ (Thẻ tháng / Quỹ)</option>
                  <option value="mid">Nạp Trung Bình</option>
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Ngày Server</span>
                <input
                  type="number"
                  min={1}
                  value={formInput.serverDay}
                  onChange={(e) => updateNum("serverDay", e.target.value)}
                  className="sxs-input w-full px-3 py-2 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Tổng Cấp Nghề (Mốc 48)
                </span>
                <input
                  type="number"
                  min={0}
                  value={formInput.totalClassLevel}
                  onChange={(e) => updateNum("totalClassLevel", e.target.value)}
                  className="sxs-input w-full px-3 py-2 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Cấp Nghề T2 (Mốc 16)
                </span>
                <input
                  type="number"
                  min={0}
                  value={formInput.t2ClassLevel}
                  onChange={(e) => updateNum("t2ClassLevel", e.target.value)}
                  className="sxs-input w-full px-3 py-2 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Ải / Map Hiện Tại</span>
                <input
                  type="text"
                  value={formInput.currentMap}
                  onChange={(e) => updateField("currentMap", e.target.value)}
                  placeholder="VD: Rặng Núi Tro Tàn V"
                  className="sxs-input w-full px-3 py-2 text-sm"
                />
              </label>
            </div>

            {/* Group B: Core Combat Stats */}
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Chỉ Số Chiến Đấu Chính
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAdvancedStats((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-secondary)] hover:underline"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  {showAdvancedStats ? "Ẩn chỉ số mở rộng" : "Mở rộng (BUFF ST, Hòa Hợp 5 hệ)"}
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Chí Mạng (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={formInput.critRatePct}
                    onChange={(e) => updateNum("critRatePct", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Chính Xác (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={formInput.accuracyPct}
                    onChange={(e) => updateNum("accuracyPct", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Tỷ Lệ Chặn (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={formInput.blockRatePct}
                    onChange={(e) => updateNum("blockRatePct", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Tốc Độ (SPD)</span>
                  <input
                    type="number"
                    value={formInput.playerSpd}
                    onChange={(e) => updateNum("playerSpd", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">SPD Boss Ải</span>
                  <input
                    type="number"
                    value={formInput.bossSpd}
                    onChange={(e) => updateNum("bossSpd", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Tinh Thông NT</span>
                  <input
                    type="number"
                    value={formInput.elementalMasteryFlat ?? 0}
                    onChange={(e) => updateNum("elementalMasteryFlat", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Tinh Thông VL</span>
                  <input
                    type="number"
                    value={formInput.physicalMasteryFlat ?? 0}
                    onChange={(e) => updateNum("physicalMasteryFlat", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Kháng Nguyên Tố</span>
                  <input
                    type="number"
                    value={formInput.elementalResFlat ?? 0}
                    onChange={(e) => updateNum("elementalResFlat", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">Kháng Vật Lý</span>
                  <input
                    type="number"
                    value={formInput.physicalResFlat ?? 0}
                    onChange={(e) => updateNum("physicalResFlat", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>
              </div>

              {showAdvancedStats && (
                <div className="sxs-surface-soft grid gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">BUFF ST (%)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={formInput.buffDmgPct ?? 0}
                      onChange={(e) => updateNum("buffDmgPct", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">ST Quái (%)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={formInput.monsterDmgPct ?? 0}
                      onChange={(e) => updateNum("monsterDmgPct", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      BUFF Trị Liệu (%)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      value={formInput.healBuffPct ?? 0}
                      onChange={(e) => updateNum("healBuffPct", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">Hòa Hợp Gió</span>
                    <input
                      type="number"
                      value={formInput.harmonyWind ?? 0}
                      onChange={(e) => updateNum("harmonyWind", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">Hòa Hợp Nước</span>
                    <input
                      type="number"
                      value={formInput.harmonyWater ?? 0}
                      onChange={(e) => updateNum("harmonyWater", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">Hòa Hợp Lửa</span>
                    <input
                      type="number"
                      value={formInput.harmonyFire ?? 0}
                      onChange={(e) => updateNum("harmonyFire", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">Hòa Hợp Sáng</span>
                    <input
                      type="number"
                      value={formInput.harmonyLight ?? 0}
                      onChange={(e) => updateNum("harmonyLight", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">Hòa Hợp Tối</span>
                    <input
                      type="number"
                      value={formInput.harmonyDark ?? 0}
                      onChange={(e) => updateNum("harmonyDark", e.target.value)}
                      className="sxs-input w-full px-3 py-1.5 text-sm"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Group C: Notes for 5 Gear Slots / Relics / Skills / Fantomons */}
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Ghi Chú 5 Ô Trang Bị, Cổ Vật, Kỹ Năng &amp; Ảo Thú
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    5 Ô Trang Bị (Vũ khí / Phụ / Mũ / Áo / Giày)
                  </span>
                  <input
                    type="text"
                    value={formInput.equipmentNote ?? ""}
                    onChange={(e) => updateField("equipmentNote", e.target.value)}
                    placeholder="VD: Mũ Kháng NT, Áo Kháng VL, Vũ khí Lam Tinh Thông..."
                    className="sxs-input w-full px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Cổ Vật &amp; 4 Ô Cộng Hưởng
                  </span>
                  <input
                    type="text"
                    value={formInput.relicNote ?? ""}
                    onChange={(e) => updateField("relicNote", e.target.value)}
                    placeholder="VD: Đang dồn 4 ô Ánh Sáng, Rương Mythic lấy Crit..."
                    className="sxs-input w-full px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Bộ Kỹ Năng Đang Đeo (4 Chiến Kỹ + 4 Bí Thuật)
                  </span>
                  <input
                    type="text"
                    value={formInput.equippedSkillsNote ?? ""}
                    onChange={(e) => updateField("equippedSkillsNote", e.target.value)}
                    placeholder="VD: Thiên Lôi + Bí Thuật Sấm Sét..."
                    className="sxs-input w-full px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Đội Hình Ảo Thú (Main / 3 Sub)
                  </span>
                  <input
                    type="text"
                    value={formInput.fantomonTeamNote ?? ""}
                    onChange={(e) => updateField("fantomonTeamNote", e.target.value)}
                    placeholder="VD: Nyxarchon Main + Pandarial + 2 Sub Lv 80..."
                    className="sxs-input w-full px-3 py-2 text-sm placeholder:text-[var(--text-muted)]"
                  />
                </label>
              </div>
            </div>

            {/* Group D: Surplus Inventory */}
            <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Túi Tài Nguyên Hiện Có
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Tinh Lệ / Đá Ước Nguyện (Stellatie)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formInput.stellatie}
                    onChange={(e) => updateNum("stellatie", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Vé Mảnh Kỹ Năng
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formInput.skillTickets}
                    onChange={(e) => updateNum("skillTickets", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Thần Tinh (Dawnium)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formInput.dawnium}
                    onChange={(e) => updateNum("dawnium", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Tinh Thể Ảo Thú
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formInput.petCrystals}
                    onChange={(e) => updateNum("petCrystals", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Năng Lượng Thần Thụ (Mốc 3.240)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formInput.aurodrasilEnergy}
                    onChange={(e) => updateNum("aurodrasilEnergy", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Trái Định Mệnh
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formInput.fateFruits}
                    onChange={(e) => updateNum("fateFruits", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Mảnh Trang Bị Dư
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={formInput.spareGearShards}
                    onChange={(e) => updateNum("spareGearShards", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Tiến Độ Cổ Vật Vùng (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={formInput.relicRollPct}
                    onChange={(e) => updateNum("relicRollPct", e.target.value)}
                    className="sxs-input w-full px-3 py-2 text-sm"
                  />
                </label>
              </div>
            </div>

            {/* Primary Action Bar */}
            <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 sm:flex-row sm:items-center">
              <input
                type="text"
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                placeholder="Nhãn mốc tùy chọn (VD: Trước khi xả 6 lượt Phó Bản)"
                className="sxs-input flex-1 px-4 py-2.5 text-sm placeholder:text-[var(--text-muted)]"
              />
              <button
                type="button"
                onClick={handleSaveAndAnalyze}
                className="sxs-btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-6 py-2.5 text-sm transition hover:opacity-90"
              >
                <Save className="h-4 w-4" />
                Lưu Mốc &amp; Phân Tích
              </button>
            </div>
          </section>

          {/* SECTION 1: BIẾN ĐỘNG SO VỚI MỐC TRƯỚC */}
          <section className="sxs-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-[var(--accent-primary)]" />
                <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                  Biến Động So Với Mốc Trước
                </h2>
              </div>

              {!latestSnapshot ? (
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-muted)]">
                  Chưa có mốc lưu
                </span>
              ) : !latestDelta ? (
                <span className="rounded-full border border-[var(--accent-secondary)]/35 bg-[var(--accent-secondary-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-secondary)]">
                  Mốc đầu tiên
                </span>
              ) : (
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-xs text-[var(--text-secondary)]">
                  Cách mốc trước: {latestDelta.elapsedHours}h
                </span>
              )}
            </div>

            {!latestSnapshot ? (
              <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
                Bấm <strong>&ldquo;Lưu Mốc &amp; Phân Tích&rdquo;</strong> ở trên để ghi lại mốc đầu tiên. Từ mốc thứ 2 trở đi, Agent sẽ tự tính biến động Cấp, Lực Chiến, Chí Mạng, Chính Xác, SPD và Cảnh báo.
              </p>
            ) : !latestDelta ? (
              <div className="sxs-surface-soft p-4 text-xs text-[var(--text-secondary)] sm:text-sm">
                Đã ghi nhận <strong className="text-[var(--text-primary)]">Mốc đầu tiên</strong>:{" "}
                <span className="font-semibold text-[var(--accent-primary)]">
                  {latestSnapshot.label}
                </span>{" "}
                ({latestSnapshot.input.combatPower.toLocaleString("vi-VN")} LC •{" "}
                {formatTimestamp(latestSnapshot.createdAt)}). Lần tới khi bạn cập nhật chỉ số và lưu thêm mốc mới, bảng biến động sẽ tự động so sánh.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <div className="sxs-surface-soft p-3.5">
                  <div className="text-[11px] font-semibold text-[var(--text-muted)]">Cấp Độ</div>
                  <div
                    className={`mt-1 font-mono text-lg font-bold ${deltaToneClass(
                      latestDelta.levelDelta
                    )}`}
                  >
                    {formatSigned(latestDelta.levelDelta)}
                  </div>
                </div>
                <div className="sxs-surface-soft p-3.5">
                  <div className="text-[11px] font-semibold text-[var(--text-muted)]">Lực Chiến</div>
                  <div
                    className={`mt-1 font-mono text-lg font-bold ${deltaToneClass(
                      latestDelta.combatPowerDelta
                    )}`}
                  >
                    {formatSigned(latestDelta.combatPowerDelta)}
                  </div>
                </div>
                <div className="sxs-surface-soft p-3.5">
                  <div className="text-[11px] font-semibold text-[var(--text-muted)]">Chí Mạng</div>
                  <div
                    className={`mt-1 font-mono text-lg font-bold ${deltaToneClass(
                      latestDelta.critRateDelta
                    )}`}
                  >
                    {formatSigned(latestDelta.critRateDelta, "%")}
                  </div>
                </div>
                <div className="sxs-surface-soft p-3.5">
                  <div className="text-[11px] font-semibold text-[var(--text-muted)]">Chính Xác</div>
                  <div
                    className={`mt-1 font-mono text-lg font-bold ${deltaToneClass(
                      latestDelta.accuracyDelta
                    )}`}
                  >
                    {formatSigned(latestDelta.accuracyDelta, "%")}
                  </div>
                </div>
                <div className="sxs-surface-soft p-3.5">
                  <div className="text-[11px] font-semibold text-[var(--text-muted)]">Tốc Độ (SPD)</div>
                  <div
                    className={`mt-1 font-mono text-lg font-bold ${deltaToneClass(
                      latestDelta.spdDelta
                    )}`}
                  >
                    {formatSigned(latestDelta.spdDelta)}
                  </div>
                </div>
                <div className="sxs-surface-soft p-3.5">
                  <div className="text-[11px] font-semibold text-[var(--text-muted)]">Cảnh Báo</div>
                  <div
                    className={`mt-1 font-mono text-lg font-bold ${deltaToneClass(
                      latestDelta.warningsDelta,
                      true
                    )}`}
                  >
                    {formatSigned(latestDelta.warningsDelta)}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* SECTION 2: TOP HÀNH ĐỘNG ƯU TIÊN (NEXT BEST ACTIONS) */}
          <section className="sxs-card space-y-4 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[var(--accent-primary)]" />
              <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                Top Hành Động Ưu Tiên (Next Best Actions)
              </h2>
            </div>

            <div className="space-y-3">
              {nextBestActions.map((action, idx) => {
                const cat = ACTION_CATEGORY_META[action.category];
                return (
                  <article
                    key={action.id}
                    className="sxs-surface-soft space-y-2 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] font-mono text-xs font-bold text-[var(--accent-primary)]">
                          {idx + 1}
                        </span>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                          {action.title}
                        </h3>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cat.className}`}
                        >
                          {cat.label}
                        </span>
                      </div>

                      <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--accent-primary)]">
                        Impact {action.impactScore}/100
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                      <strong>Lý do:</strong> {action.reason}
                    </p>
                    <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                      <strong className="text-[var(--accent-secondary)]">Bước làm ngay:</strong>{" "}
                      {action.concreteStep}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* SECTION 3: CHẨN ĐOÁN RULE ENGINE */}
          <section className="space-y-4">
            {/* 3A: LC Verdict & Warnings */}
            <div className="sxs-card space-y-3 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-[var(--accent-secondary)]" />
                  <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                    Chẩn Đoán Rule Engine
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <TierBadge tier={report.detectedTier} />
                  <SeverityBadge
                    severity={report.lcStatus}
                    label={`${report.lcRatioPct}% mốc chuẩn`}
                  />
                </div>
              </div>

              <div className="text-sm font-bold text-[var(--text-primary)]">
                {report.lcVerdictTitle}
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {report.lcVerdictSummary}
              </p>

              {report.warnings.length > 0 && (
                <div className="space-y-2 rounded-2xl border border-red-500/35 bg-red-500/10 p-4">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Cảnh Báo Cần Xử Lý ({report.warnings.length})
                  </div>
                  <ul className="space-y-1 text-xs leading-relaxed text-red-800 dark:text-red-200">
                    {report.warnings.map((w) => (
                      <li key={w}>• {w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* 3B: Stat Benchmarks */}
            <div className="sxs-card space-y-4 p-5 sm:p-6">
              <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                Định Mức Chỉ Số Bậc {report.detectedTier}
              </h3>
              <div className="grid gap-3 md:grid-cols-2">
                {report.statBenchmarks.map((b) => {
                  const style = BENCHMARK_STATUS_STYLES[b.status];
                  return (
                    <div key={b.id} className="sxs-surface-soft space-y-2 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                          {b.label}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${style.pill}`}
                        >
                          {b.statusLabel}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {b.currentDisplay}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          Mục tiêu: {b.targetDisplay}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                        <div
                          className={`h-full rounded-full ${style.bar}`}
                          style={{ width: `${Math.max(4, Math.min(100, b.fillPct))}%` }}
                        />
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        {b.actionTip}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3C: Gacha Decisions */}
            <div className="sxs-card space-y-4 p-5 sm:p-6">
              <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                Quyết Định Gacha (Kỹ Năng / Ảo Thú / Cổ Vật)
              </h3>
              <div className="grid gap-3 md:grid-cols-3">
                {report.gachaDecisions.map((g) => (
                  <div key={g.channel} className="sxs-surface-soft space-y-2 p-4">
                    <div className="text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                      {g.title}
                    </div>
                    <div>
                      <VerdictBadge action={g.action} label={g.actionLabel} />
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      {g.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3D: Inventory Verdicts */}
            <div className="sxs-card space-y-4 p-5 sm:p-6">
              <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                Phán Quyết Túi Tài Nguyên (Xả Ngay vs Tích Trữ)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Tài Nguyên</th>
                      <th className="py-2 pr-3">Đang Có</th>
                      <th className="py-2 pr-3">Khuyến Nghị</th>
                      <th className="py-2">Chi Tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {report.inventoryVerdicts.map((v) => (
                      <tr key={v.item}>
                        <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                          {v.item}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[var(--accent-primary)]">
                          {v.amountLabel}
                        </td>
                        <td className="py-2.5 pr-3">
                          <VerdictBadge action={v.action} label={v.actionLabel} />
                        </td>
                        <td className="py-2.5 text-[var(--text-secondary)]">{v.advice}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* SECTION 4: COLLAPSIBLE SNAPSHOT HISTORY */}
          <section className="sxs-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="inline-flex items-center gap-2 text-left text-base font-bold text-[var(--text-primary)]"
              >
                <History className="h-5 w-5 text-[var(--accent-primary)]" />
                <span>Lịch Sử Mốc Tiến Độ ({snapshots.length}/{MAX_SNAPSHOTS})</span>
                {showHistory ? (
                  <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
                )}
              </button>

              {snapshots.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSnapshots}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-red-700 transition hover:border-red-500/40 dark:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa toàn bộ
                </button>
              )}
            </div>

            {showHistory && (
              <div className="mt-4 space-y-2.5">
                {snapshots.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Chưa có mốc tiến độ nào được lưu. Bấm &ldquo;Lưu Mốc &amp; Phân Tích&rdquo; để bắt đầu theo dõi.
                  </p>
                ) : (
                  snapshots.map((snap, idx) => (
                    <div
                      key={snap.id}
                      className="sxs-surface-soft flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <TierBadge tier={snap.detectedTier} />
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {snap.label}
                          </span>
                          {idx === 0 && (
                            <span className="rounded-full bg-[var(--accent-secondary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-secondary)]">
                              Mới nhất
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                          <span>{formatTimestamp(snap.createdAt)}</span>
                          <span className="font-mono font-semibold text-[var(--accent-primary)]">
                            {snap.input.combatPower.toLocaleString("vi-VN")} LC ({snap.lcRatioPct}%)
                          </span>
                          <span>Cảnh báo: {snap.warningsCount}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLoadSnapshot(snap)}
                          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-secondary)] transition hover:border-[var(--accent-secondary)]"
                        >
                          Nạp lại
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSnapshot(snap.id)}
                          aria-label={`Xóa mốc ${snap.label}`}
                          className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] transition hover:border-red-500/40 hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: ACCOUNT THRESHOLDS */}
      {activeTab === "thresholds" && <AccountThresholdsPanel />}

      {/* TAB 3: DAILY CHECKLIST */}
      {activeTab === "daily" && <DailyChecklistPanel />}

      {/* TAB 4: SPD & TREASURE CALCULATORS */}
      {activeTab === "calculators" && <SpdAndTreasurePanel />}
    </div>
  );
}
