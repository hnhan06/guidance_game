"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  History,
  RotateCcw,
  Save,
  Sparkles,
  Star,
  Swords,
  Trash2,
  User,
} from "lucide-react";
import { CLASS_BRANCHES } from "@/database/classes";
import { BOSS_BENCHMARKS } from "@/database/mechanics";
import type {
  AgentSnapshot,
  ClassBranchSlug,
  PlayerLoadout,
  PowerAuditInput,
  SpendTier,
} from "@/database/types";
import {
  appendSnapshot,
  computeSnapshotDelta,
  createSnapshot,
  rankNextBestActions,
} from "@/extensions/agent-tracker";
import { detectTierFromLevel, runMlPowerOptimization } from "@/extensions/ml-power-optimizer";
import { analyzeCurrentPower, parseGameNumber } from "@/extensions/power-audit";
import { LoadoutPicker } from "@/frontend/components/agent/LoadoutPicker";
import { OpponentComparePanel } from "@/frontend/components/agent/OpponentComparePanel";
import { PrimostarCalculatorPanel } from "@/frontend/components/agent/PrimostarCalculatorPanel";
import { ScreenshotStatUploader } from "@/frontend/components/agent/ScreenshotStatUploader";
import { AccountThresholdsPanel } from "@/frontend/components/tools/AccountThresholdsPanel";
import { DailyChecklistPanel } from "@/frontend/components/tools/DailyChecklistPanel";
import { SpdAndTreasurePanel } from "@/frontend/components/tools/SpdAndTreasurePanel";
import { SeverityBadge, TierBadge, VerdictBadge } from "@/frontend/components/ui/Badges";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";

type AgentTab = "optimizer" | "primostar" | "snapshots" | "checklists";

const AGENT_TABS: Array<{ id: AgentTab; label: string; icon: typeof Bot }> = [
  { id: "optimizer", label: "Phân Tích Cá Nhân", icon: User },
  { id: "primostar", label: "Sao Nguyên Thủy", icon: Star },
  { id: "snapshots", label: "Lịch Sử Mốc", icon: History },
  { id: "checklists", label: "Ngưỡng & Checklist", icon: CheckSquare },
];

const PROFILE_STORAGE_KEY = "sxs_v1_power_audit";
const SNAPSHOTS_STORAGE_KEY = "sxs_v2_agent_snapshots";
const MAX_SNAPSHOTS = 30;

const DEFAULT_AGENT_INPUT: PowerAuditInput = {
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

const QUICK_PRESETS: Array<{ label: string; patch: Partial<PowerAuditInput> }> = [
  {
    label: "T1 • Lv 35 (82K LC)",
    patch: {
      level: 35,
      combatPower: 82_000,
      serverDay: 3,
      atkFlat: 4_800,
      defFlat: 2_100,
      hpFlat: 45_000,
      playerSpd: 3_600,
      bossSpd: 3_000,
      critRatePct: 12,
      accuracyPct: 15,
      elementalMasteryFlat: 350,
      targetBossId: "griffin",
    },
  },
  {
    label: "T2 • Lv 75 (640K LC)",
    patch: {
      level: 75,
      combatPower: 640_000,
      serverDay: 14,
      atkFlat: 26_000,
      defFlat: 12_000,
      hpFlat: 230_000,
      playerSpd: 9_600,
      bossSpd: 8_200,
      critRatePct: 26,
      accuracyPct: 20,
      elementalMasteryFlat: 1_850,
      targetBossId: "flamoenix-heroic-3",
    },
  },
  {
    label: "T3 • Lv 100 (2.1M LC)",
    patch: {
      level: 100,
      combatPower: 2_100_000,
      serverDay: 45,
      atkFlat: 62_000,
      defFlat: 28_000,
      hpFlat: 640_000,
      playerSpd: 19_800,
      bossSpd: 24_432,
      critRatePct: 48,
      critDmgPct: 138,
      accuracyPct: 26,
      elementalMasteryFlat: 4_200,
      targetBossId: "orochi-heroic-3",
    },
  },
  {
    label: "T4 • Lv 116 (4.2M LC)",
    patch: {
      level: 116,
      combatPower: 4_200_000,
      serverDay: 56,
      atkFlat: 115_000,
      defFlat: 54_000,
      hpFlat: 1_450_000,
      playerSpd: 28_500,
      bossSpd: 26_000,
      critRatePct: 62,
      critDmgPct: 175,
      accuracyPct: 34,
      elementalMasteryFlat: 8_200,
      targetBossId: "holy-beast-transcendent",
    },
  },
];

function resolveAgentTab(raw: string | null): AgentTab {
  if (raw === "primostar") return "primostar";
  if (raw === "snapshots") return "snapshots";
  if (raw === "checklists" || raw === "thresholds" || raw === "daily" || raw === "calculators") {
    return "checklists";
  }
  return "optimizer";
}

export function AgentWorkspace() {
  const router = useRouter();
  const params = useSearchParams();
  const rawTab = params.get("tab");

  const [activeTab, setActiveTab] = useState<AgentTab>(resolveAgentTab(rawTab));
  const [input, setInput] = useLocalStorage<PowerAuditInput>(
    PROFILE_STORAGE_KEY,
    DEFAULT_AGENT_INPUT
  );
  const [rawSnapshots, setRawSnapshots] = useLocalStorage<AgentSnapshot[]>(
    SNAPSHOTS_STORAGE_KEY,
    []
  );
  const [fullSheetOpen, setFullSheetOpen] = useState(false);
  const [ruleDetailsOpen, setRuleDetailsOpen] = useState(false);
  const [snapshotNote, setSnapshotNote] = useState("");

  useEffect(() => {
    setActiveTab(resolveAgentTab(rawTab));
  }, [rawTab]);

  const snapshots = useMemo(
    () => (Array.isArray(rawSnapshots) ? rawSnapshots : []),
    [rawSnapshots]
  );
  const detectedTier = useMemo(() => detectTierFromLevel(input.level), [input.level]);
  const ruleReport = useMemo(() => analyzeCurrentPower(input), [input]);
  const nextBestActions = useMemo(
    () => rankNextBestActions(input, ruleReport),
    [input, ruleReport]
  );
  const mlReport = useMemo(
    () =>
      runMlPowerOptimization(input, undefined, {
        bossId: input.targetBossId,
      }),
    [input]
  );

  const handleSelectTab = (tab: AgentTab) => {
    setActiveTab(tab);
    router.replace(`/agent?tab=${tab}`, { scroll: false });
  };

  const setNumField = (key: keyof PowerAuditInput, raw: string) => {
    const val = parseGameNumber(raw);
    setInput((prev) => ({ ...prev, [key]: val }));
  };

  const handleSaveSnapshot = () => {
    const snap = createSnapshot(input, snapshotNote);
    setRawSnapshots((prev) =>
      appendSnapshot(Array.isArray(prev) ? prev : [], snap, MAX_SNAPSHOTS)
    );
    setSnapshotNote("");
  };

  const latestSnap = snapshots[snapshots.length - 1];
  const previousSnap = snapshots.length >= 2 ? snapshots[snapshots.length - 2] : undefined;
  const delta = useMemo(
    () => (latestSnap && previousSnap ? computeSnapshotDelta(previousSnap, latestSnap) : null),
    [latestSnap, previousSnap]
  );

  const loadoutValue: PlayerLoadout = input.equippedLoadout ?? {
    techniques: [],
    arcana: [],
  };

  const { bossEvaluation, topServerEvaluation, counterfactualUpgrades } = mlReport;

  return (
    <div className="space-y-6">
      {/* Header & Tab Strip */}
      <header className="sxs-bento p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              <Sparkles className="h-4 w-4 text-[var(--accent-gold)]" />
              Hồ Sơ Cá Nhân • Sword x Staff SEA
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              Cá Nhân — Phân Tích &amp; So Sánh 1-vs-1
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
              Chụp ảnh thông số để điền nhanh, đo độ nhạy <code className="font-mono">ATK vs Tinh Thông</code>{" "}
              trước từng Thánh Thú và đọ <strong>1-vs-1</strong> trực tiếp với ảnh chỉ số của người chơi khác.
            </p>
          </div>
          <Link
            href="/qa"
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-bold text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
          >
            Hỏi đáp AI về chỉ số →
          </Link>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {AGENT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-sm"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* TAB 1: ML POWER OPTIMIZER */}
      {activeTab === "optimizer" && (
        <div className="space-y-6">
          {/* Input Form + Presets + Loadout Picker */}
          <section className="sxs-card p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[var(--text-muted)]">Mẫu nhanh:</span>
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setInput((prev) => ({ ...prev, ...preset.patch }))}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInput(DEFAULT_AGENT_INPUT)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại
                </button>
              </div>
            </div>

            {/* Screenshot OCR Auto-Fill */}
            <ScreenshotStatUploader
              title="Chụp / Tải ảnh thông số cá nhân để điền tự động"
              subtitle="Hệ thống đọc bảng chỉ số trong game (hỗ trợ cả tiếng Việt & tiếng Anh bản SEA)"
              onStatsExtracted={(extracted) =>
                setInput((prev) => ({
                  ...prev,
                  ...extracted,
                }))
              }
            />

            {/* Quick Mode (~10 Core Combat Fields + Identity + Target Boss) */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Hệ phái</span>
                <select
                  value={input.classBranch}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, classBranch: e.target.value as ClassBranchSlug }))
                  }
                  className="sxs-input w-full px-3 py-2 font-semibold"
                >
                  {CLASS_BRANCHES.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.nameVi}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Mức nạp</span>
                <select
                  value={input.budget}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, budget: e.target.value as SpendTier }))
                  }
                  className="sxs-input w-full px-3 py-2 font-semibold"
                >
                  <option value="f2p">F2P (Chay)</option>
                  <option value="light">Nạp nhẹ</option>
                  <option value="mid">Nạp vừa</option>
                  <option value="whale">Whale</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Cấp độ (Tier {detectedTier})</span>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={input.level}
                  onChange={(e) => setNumField("level", e.target.value)}
                  className="sxs-input w-full px-3 py-2 font-mono font-bold"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Lực Chiến (LC)</span>
                <input
                  type="number"
                  min={0}
                  value={input.combatPower}
                  onChange={(e) => setNumField("combatPower", e.target.value)}
                  className="sxs-input w-full px-3 py-2 font-mono font-bold"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Boss / Thánh Thú mục tiêu</span>
                <select
                  value={input.targetBossId ?? "griffin"}
                  onChange={(e) => setInput((p) => ({ ...p, targetBossId: e.target.value }))}
                  className="sxs-input w-full px-3 py-2 font-semibold"
                >
                  {BOSS_BENCHMARKS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nameVi} (Base {b.baseMastery.toLocaleString("vi-VN")})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Tấn Công (ATK)</span>
                <input
                  type="number"
                  min={0}
                  value={input.atkFlat ?? 0}
                  onChange={(e) => setNumField("atkFlat", e.target.value)}
                  className="sxs-input w-full px-3 py-2 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">
                  {input.classBranch === "duelist" || input.classBranch === "knight"
                    ? "Tinh Thông Vật Lý"
                    : "Tinh Thông Nguyên Tố"}
                </span>
                <input
                  type="number"
                  min={0}
                  value={
                    input.classBranch === "duelist" || input.classBranch === "knight"
                      ? input.physicalMasteryFlat ?? 0
                      : input.elementalMasteryFlat ?? 0
                  }
                  onChange={(e) =>
                    setNumField(
                      input.classBranch === "duelist" || input.classBranch === "knight"
                        ? "physicalMasteryFlat"
                        : "elementalMasteryFlat",
                      e.target.value
                    )
                  }
                  className="sxs-input w-full px-3 py-2 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Chí Mạng % / ST CM %</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={input.critRatePct}
                    onChange={(e) => setNumField("critRatePct", e.target.value)}
                    className="sxs-input w-full px-2 py-2 font-mono"
                    aria-label="Tỷ lệ Chí Mạng %"
                  />
                  <input
                    type="number"
                    min={50}
                    max={450}
                    value={input.critDmgPct ?? 100}
                    onChange={(e) => setNumField("critDmgPct", e.target.value)}
                    className="sxs-input w-full px-2 py-2 font-mono"
                    aria-label="Sát thương Chí Mạng %"
                  />
                </div>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Chính Xác % / Chặn %</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={0}
                    max={115}
                    value={input.accuracyPct}
                    onChange={(e) => setNumField("accuracyPct", e.target.value)}
                    className="sxs-input w-full px-2 py-2 font-mono"
                    aria-label="Chính Xác %"
                  />
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={input.blockRatePct}
                    onChange={(e) => setNumField("blockRatePct", e.target.value)}
                    className="sxs-input w-full px-2 py-2 font-mono"
                    aria-label="Tỷ lệ Chặn %"
                  />
                </div>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-[var(--text-secondary)]">Tốc Độ (SPD)</span>
                <input
                  type="number"
                  min={0}
                  value={input.playerSpd}
                  onChange={(e) => setNumField("playerSpd", e.target.value)}
                  className="sxs-input w-full px-3 py-2 font-mono"
                />
              </label>
            </div>

            {/* Expandable Full Sheet Mode */}
            <div>
              <button
                type="button"
                onClick={() => setFullSheetOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)] hover:underline"
              >
                {fullSheetOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {fullSheetOpen
                  ? "Thu gọn bảng chỉ số đầy đủ"
                  : "Mở rộng Bảng Đầy Đủ (DEF, HP, Hòa Hợp 5 hệ, Kháng, Tài nguyên Gacha)"}
              </button>

              {fullSheetOpen && (
                <div className="mt-3 grid gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4 sm:grid-cols-3 lg:grid-cols-6 text-xs">
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Ngày Server</span>
                    <input
                      type="number"
                      value={input.serverDay}
                      onChange={(e) => setNumField("serverDay", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Phòng Thủ (DEF)</span>
                    <input
                      type="number"
                      value={input.defFlat ?? 0}
                      onChange={(e) => setNumField("defFlat", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Sinh Lực (HP)</span>
                    <input
                      type="number"
                      value={input.hpFlat ?? 0}
                      onChange={(e) => setNumField("hpFlat", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">BUFF ST %</span>
                    <input
                      type="number"
                      value={input.buffDmgPct ?? 0}
                      onChange={(e) => setNumField("buffDmgPct", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Kháng ST %</span>
                    <input
                      type="number"
                      value={input.dmgResPct ?? 0}
                      onChange={(e) => setNumField("dmgResPct", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Hòa Hợp Ánh Sáng</span>
                    <input
                      type="number"
                      value={input.harmonyLight ?? 0}
                      onChange={(e) => setNumField("harmonyLight", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Hòa Hợp Lửa</span>
                    <input
                      type="number"
                      value={input.harmonyFire ?? 0}
                      onChange={(e) => setNumField("harmonyFire", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Hòa Hợp Nước</span>
                    <input
                      type="number"
                      value={input.harmonyWater ?? 0}
                      onChange={(e) => setNumField("harmonyWater", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Hòa Hợp Gió</span>
                    <input
                      type="number"
                      value={input.harmonyWind ?? 0}
                      onChange={(e) => setNumField("harmonyWind", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Hòa Hợp Bóng Tối</span>
                    <input
                      type="number"
                      value={input.harmonyDark ?? 0}
                      onChange={(e) => setNumField("harmonyDark", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Tổng Cấp Nghề</span>
                    <input
                      type="number"
                      value={input.totalClassLevel}
                      onChange={(e) => setNumField("totalClassLevel", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Sao Mai (Dawnium)</span>
                    <input
                      type="number"
                      value={input.dawnium}
                      onChange={(e) => setNumField("dawnium", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Kháng Nguyên Tố</span>
                    <input
                      type="number"
                      value={input.elementalResFlat ?? 0}
                      onChange={(e) => setNumField("elementalResFlat", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Kháng Vật Lý</span>
                    <input
                      type="number"
                      value={input.physicalResFlat ?? 0}
                      onChange={(e) => setNumField("physicalResFlat", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Trúng Hiệu Quả</span>
                    <input
                      type="number"
                      value={input.effectHitFlat ?? 0}
                      onChange={(e) => setNumField("effectHitFlat", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[var(--text-muted)]">Kháng Hiệu Quả</span>
                    <input
                      type="number"
                      value={input.effectResFlat ?? 0}
                      onChange={(e) => setNumField("effectResFlat", e.target.value)}
                      className="sxs-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Structured Visual Loadout Picker */}
            <LoadoutPicker
              classBranch={input.classBranch}
              tier={detectedTier}
              value={loadoutValue}
              onChange={(next) => setInput((p) => ({ ...p, equippedLoadout: next }))}
            />

            {/* Character Identity + Save Snapshot Bar */}
            <div className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  value={input.characterName ?? ""}
                  onChange={(e) => setInput((p) => ({ ...p, characterName: e.target.value }))}
                  placeholder="Tên nhân vật của bạn"
                  className="sxs-input w-48 px-3 py-2 font-semibold"
                  aria-label="Tên nhân vật"
                />
                <input
                  value={input.serverTag ?? "S1"}
                  onChange={(e) => setInput((p) => ({ ...p, serverTag: e.target.value }))}
                  placeholder="Server (vd: S1)"
                  className="sxs-input w-24 px-3 py-2 font-mono font-bold uppercase"
                  aria-label="Mã Server"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  value={snapshotNote}
                  onChange={(e) => setSnapshotNote(e.target.value)}
                  placeholder="Ghi chú mốc (tùy chọn)..."
                  className="sxs-input w-44 px-3 py-2"
                />
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-4 py-2 font-bold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                >
                  <Save className="h-4 w-4" />
                  Lưu Mốc ({snapshots.length})
                </button>
              </div>
            </div>
          </section>

          {/* BOSS PHYSICS & MARGINAL SENSITIVITY + FAKE CP CHECK */}
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <section className="sxs-bento p-5 space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    <Swords className="h-4 w-4" />
                    1. Đánh Giá &amp; Độ Nhạy Trước Boss
                  </div>
                  <h2 className="mt-0.5 text-lg font-extrabold text-[var(--text-primary)]">
                    {bossEvaluation.boss.nameVi} ({bossEvaluation.boss.hitboxTiles[0]}×
                    {bossEvaluation.boss.hitboxTiles[1]})
                  </h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    bossEvaluation.killReadinessVerdict === "solo_carry" ||
                    bossEvaluation.killReadinessVerdict === "ready"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {bossEvaluation.killReadinessLabelVi}
                </span>
              </div>

              {/* Core Combat Numbers */}
              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-2xl bg-[var(--bg-muted)] p-3">
                  <div className="text-[var(--text-muted)]">DPS Thực Chiến</div>
                  <div className="mt-1 font-mono text-lg font-extrabold text-[var(--accent-primary)] tabular-nums">
                    {Math.round(bossEvaluation.effectiveDps).toLocaleString("vi-VN")}
                  </div>
                </div>
                <div className="rounded-2xl bg-[var(--bg-muted)] p-3">
                  <div className="text-[var(--text-muted)]">Chống Chịu (EHP)</div>
                  <div className="mt-1 font-mono text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                    {Math.round(bossEvaluation.survivabilityEhp).toLocaleString("vi-VN")}
                  </div>
                </div>
                <div className="rounded-2xl bg-[var(--bg-muted)] p-3">
                  <div className="text-[var(--text-muted)]">Khớp Combo ML</div>
                  <div className="mt-1 font-mono text-lg font-extrabold text-[var(--accent-gold)] tabular-nums">
                    {bossEvaluation.loadoutSynergyScore}/100
                  </div>
                </div>
              </div>

              {/* ATK vs Mastery Crossover Verdict */}
              <div className="rounded-2xl border border-[var(--accent-gold)]/45 bg-[var(--accent-gold-soft)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
                <strong>Điểm gãy ATK vs Tinh Thông:</strong>{" "}
                {bossEvaluation.atkVsMasterySummaryVi}
              </div>

              {/* Marginal Gradient Bars */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  Đạo hàm độ nhạy — Nâng chỉ số nào lời % DPS nhất?
                </div>
                {bossEvaluation.marginalGradients.map((g) => (
                  <div
                    key={g.statKey}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)]">
                        {g.labelVi} ({g.deltaUnitLabel})
                      </span>
                      <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        +{g.dpsGainPct.toFixed(2)}% DPS
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#1e4fa8] to-[#4a90e2]"
                        style={{ width: `${Math.min(100, Math.max(4, g.dpsGainPct * 12))}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      {g.recommendationVi}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* RIGHT: Fake-CP Ridge Check & Top Recommendations */}
            <section className="sxs-bento p-5 space-y-4 lg:col-span-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  <Activity className="h-4 w-4" />
                  2. Chẩn Đoán Lực Chiến Ảo &amp; Tối Ưu Cá Nhân
                </div>
                <h2 className="mt-0.5 text-lg font-extrabold text-[var(--text-primary)]">
                  Hiệu suất Lực Chiến: {Math.round(topServerEvaluation.cpEfficiencyScore)}/100
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Ước tính Lực Chiến Ảo ~{Math.round(topServerEvaluation.fakeCpRatioPct)}% so với
                  sát thương thực tế trước Boss.
                </p>
              </div>

              {/* Fake-CP Diagnoses */}
              {topServerEvaluation.fakeCpDiagnosisVi.length > 0 && (
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs space-y-1 text-[var(--text-primary)]">
                  {topServerEvaluation.fakeCpDiagnosisVi.map((d) => (
                    <div key={d} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{d}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  Gợi ý nâng cấp hiệu quả nhất cho bạn
                </div>
                {counterfactualUpgrades.slice(0, 4).map((up, idx) => (
                  <div
                    key={up.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)]">
                        #{idx + 1}. {up.titleVi}
                      </span>
                      <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
                        +{up.projectedDpsGainPct.toFixed(1)}% DPS
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">{up.concreteActionVi}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* 1-vs-1 Opponent Screenshot Comparison & Catch-Up Plan */}
          <OpponentComparePanel myInput={input} bossId={input.targetBossId} />

          {/* Collapsible Classic Rule Audit & Gacha Summary */}
          <section className="sxs-card p-5">
            <button
              type="button"
              onClick={() => setRuleDetailsOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left text-sm font-bold text-[var(--text-primary)]"
            >
              <span className="inline-flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
                Chi Tiết Kiểm Toán Tài Nguyên, Gacha &amp; Hành Động Gợi Ý ({nextBestActions.length} việc)
              </span>
              {ruleDetailsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {ruleDetailsOpen && (
              <div className="mt-4 space-y-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <TierBadge tier={ruleReport.detectedTier} />
                  <SeverityBadge severity={ruleReport.lcStatus} label={ruleReport.lcVerdictTitle} />
                  <span className="text-[var(--text-secondary)]">{ruleReport.lcVerdictSummary}</span>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  {ruleReport.gachaDecisions.map((g) => (
                    <div key={g.channel} className="rounded-xl bg-[var(--bg-muted)] p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-[var(--text-primary)]">{g.title}</strong>
                        <VerdictBadge action={g.action} label={g.actionLabel} />
                      </div>
                      <p className="text-[var(--text-secondary)]">{g.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PRIMOSTAR CALCULATOR */}
      {activeTab === "primostar" && <PrimostarCalculatorPanel />}

      {/* TAB 3: SNAPSHOT HISTORY */}
      {activeTab === "snapshots" && (
        <section className="sxs-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              Lịch Sử Mốc Tiến Độ ({snapshots.length}/{MAX_SNAPSHOTS})
            </h2>
            {snapshots.length > 0 && (
              <button
                type="button"
                onClick={() => setRawSnapshots([])}
                className="inline-flex items-center gap-1 rounded-full border border-red-500/35 px-3 py-1 text-xs font-semibold text-red-600 dark:text-red-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Xóa lịch sử
              </button>
            )}
          </div>

          {delta && (
            <div className="grid gap-2 sm:grid-cols-4 rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3.5 text-xs font-mono">
              <div>Cấp: {delta.levelDelta >= 0 ? `+${delta.levelDelta}` : delta.levelDelta}</div>
              <div>
                LC: {delta.combatPowerDelta >= 0 ? `+${delta.combatPowerDelta.toLocaleString("vi-VN")}` : delta.combatPowerDelta.toLocaleString("vi-VN")}
              </div>
              <div>Crit: {delta.critRateDelta >= 0 ? `+${delta.critRateDelta}%` : `${delta.critRateDelta}%`}</div>
              <div>SPD: {delta.spdDelta >= 0 ? `+${delta.spdDelta}` : delta.spdDelta}</div>
            </div>
          )}

          {snapshots.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Chưa có mốc nào. Nhấn &ldquo;Lưu Mốc&rdquo; ở tab Tối Ưu Sức Mạnh ML để theo dõi tăng trưởng.
            </p>
          ) : (
            <div className="space-y-2">
              {[...snapshots].reverse().map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-4 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-bold text-[var(--text-primary)]">{s.label}</span>
                    <span className="ml-2 text-[var(--text-muted)]">
                      {new Date(s.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>
                  <div className="font-mono font-bold text-[var(--accent-primary)]">
                    Lv {s.input.level} • {s.input.combatPower.toLocaleString("vi-VN")} LC ({s.lcRatioPct}%)
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: ACCOUNT THRESHOLDS, DAILY & SPD/TREASURE */}
      {activeTab === "checklists" && (
        <div className="space-y-6">
          <AccountThresholdsPanel />
          <DailyChecklistPanel />
          <SpdAndTreasurePanel />
        </div>
      )}
    </div>
  );
}
