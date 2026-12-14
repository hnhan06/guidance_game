"use client";

import { useId, useMemo, useState } from "react";
import { analyzeCurrentPower, parseGameNumber } from "@/extensions/power-audit";
import type {
  BudgetTier,
  ClassBranchSlug,
  PowerAuditInput,
  StatBenchmarkStatus,
} from "@/database/types";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { SeverityBadge, TierBadge, VerdictBadge } from "@/frontend/components/ui/Badges";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  MessageSquare,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const POWER_AUDIT_STORAGE_KEY = "sxs_power_audit_v3";

const DEFAULT_AUDIT_INPUT: PowerAuditInput = {
  level: 55,
  combatPower: 195000,
  serverDay: 7,
  classBranch: "sorcerer",
  budget: "light",
  currentMap: "Rặng Núi Tro Tàn V",
  totalClassLevel: 44,
  t2ClassLevel: 14,
  // Khớp mẫu thực tế bảng Thuộc Tính Nhân Vật (Tổng Hợp) trong game
  atkFlat: 15400,
  defFlat: 11100,
  hpFlat: 56000,
  playerSpd: 8970,
  bossSpd: 5200,
  critRatePct: 1.6,
  critDmgPct: 50,
  critResPct: 6.39,
  blockRatePct: 6.91,
  blockDmgResPct: 100,
  accuracyPct: 10,
  buffDmgPct: 4,
  dmgResPct: 5.36,
  healBuffPct: 10.2,
  monsterDmgPct: 3.5,
  monsterDmgResPct: 3,
  effectHitFlat: 2140,
  effectResFlat: 850,
  elementalMasteryFlat: 728,
  elementalMasteryPct: 0,
  elementalResFlat: 0,
  physicalMasteryFlat: 226,
  physicalResFlat: 0,
  harmonyWind: 783,
  harmonyWater: 600,
  harmonyFire: 302,
  harmonyLight: 595,
  harmonyDark: 825,
  equipmentNote: "",
  relicNote: "",
  equippedSkillsNote: "",
  fantomonTeamNote: "",
  stellatie: 140,
  skillTickets: 30,
  dawnium: 2600,
  fateFruits: 180,
  petCrystals: 45,
  aurodrasilEnergy: 1650,
  spareGearShards: 16,
  relicRollPct: 48,
  userQuestion: "",
};

const BENCHMARK_STATUS_STYLES: Record<
  StatBenchmarkStatus,
  { pill: string; bar: string; border: string }
> = {
  critical_low: {
    pill: "border-red-500/40 bg-red-500/15 text-red-300",
    bar: "bg-red-500",
    border: "border-red-500/35",
  },
  low: {
    pill: "border-amber-500/40 bg-amber-500/15 text-amber-300",
    bar: "bg-amber-400",
    border: "border-amber-500/30",
  },
  optimal: {
    pill: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    bar: "bg-emerald-400",
    border: "border-emerald-500/30",
  },
  excess: {
    pill: "border-sky-500/40 bg-sky-500/15 text-sky-300",
    bar: "bg-sky-400",
    border: "border-sky-500/30",
  },
  wasted: {
    pill: "border-fuchsia-500/40 bg-fuchsia-500/15 text-fuchsia-400 [[data-theme='light']_&]:text-fuchsia-700",
    bar: "bg-fuchsia-500",
    border: "border-fuchsia-500/35",
  },
};

const QUICK_CHAT_PROMPTS = [
  "Phân tích hồ sơ hiện tại của tôi",
  "Cách kéo lực chiến nhanh nhất ở cấp này?",
  "So sánh 2 trang bị bằng ảnh chụp màn hình",
  "Chỉ số nào của tôi đang bị thiếu hoặc dư LC ảo?",
];

function openGlobalChat(prompt: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("sxs:open-chat", { detail: { prompt } }));
}

function GameNumberField({
  label,
  hint,
  value,
  onChange,
  suffix,
  accent,
  step = 1,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (num: number) => void;
  suffix?: string;
  accent?: "boss" | "def";
  step?: number;
}) {
  const inputId = useId();
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  const displayValue = focused ? text : String(value);

  const adjust = (delta: number) => {
    const next = Math.max(0, Number((value + delta).toFixed(2)));
    onChange(next);
    setText(String(next));
  };

  return (
    <div className="space-y-1 text-xs">
      <label
        htmlFor={inputId}
        className="flex items-center justify-between gap-1 text-slate-300"
      >
        <span className="truncate font-semibold">{label}</span>
        {suffix && <span className="shrink-0 font-mono text-[10px] text-slate-400">{suffix}</span>}
      </label>
      <div
        className={`flex items-center overflow-hidden rounded-xl border bg-[#0b0f19] ${
          accent === "boss"
            ? "border-amber-500/40 focus-within:border-amber-400"
            : "border-[#2b364d] focus-within:border-sky-400"
        }`}
      >
        <button
          type="button"
          onClick={() => adjust(-step)}
          className="px-2.5 py-2 font-mono text-sm font-bold text-slate-400 transition hover:bg-[#192238] hover:text-amber-300"
          aria-label={`Giảm ${label}`}
        >
          −
        </button>
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          value={displayValue}
          onFocus={() => {
            setText(String(value));
            setFocused(true);
          }}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parseGameNumber(e.target.value));
          }}
          onBlur={() => setFocused(false)}
          placeholder="VD: 15.4K"
          className="w-full min-w-0 bg-transparent px-1.5 py-2 text-center font-mono text-slate-100 outline-none"
        />
        <button
          type="button"
          onClick={() => adjust(step)}
          className="px-2.5 py-2 font-mono text-sm font-bold text-slate-400 transition hover:bg-[#192238] hover:text-amber-300"
          aria-label={`Tăng ${label}`}
        >
          +
        </button>
      </div>
      {hint && <span className="block text-[10px] leading-snug text-slate-400">{hint}</span>}
    </div>
  );
}

export function PowerAuditPanel() {
  const [input, setInput, resetInput] = useLocalStorage<PowerAuditInput>(
    POWER_AUDIT_STORAGE_KEY,
    DEFAULT_AUDIT_INPUT
  );
  const [showAdvanced, setShowAdvanced] = useState(false);

  const report = useMemo(() => analyzeCurrentPower(input), [input]);

  const setNum = (field: keyof PowerAuditInput, val: number) => {
    setInput((prev) => ({ ...prev, [field]: Number.isFinite(val) ? val : 0 }));
  };

  const isMagicBranch = input.classBranch === "sorcerer" || input.classBranch === "sage";
  const isDuelist = input.classBranch === "duelist";
  const isKnight = input.classBranch === "knight";
  const lcDeficitPct = Math.max(0, 100 - report.lcRatioPct);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-3xl border border-amber-500/30 bg-gradient-to-r from-[#17213a] to-[#131a2a] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-amber-300">
            <Sparkles className="h-5 w-5 shrink-0" />
            <h2 className="text-lg font-bold">
              Kiểm Tra Sức Mạnh &amp; Thang Đo Chỉ Số Boss
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Nhập nhanh 10 chỉ số cốt lõi từ bảng <strong>Thuộc Tính Nhân Vật → Tổng Hợp</strong> (hỗ trợ gõ trực tiếp{" "}
            <code className="text-amber-300">15.4K</code>, <code className="text-amber-300">8.97K</code>,{" "}
            <code className="text-amber-300">195K</code>). Dữ liệu tự động lưu trên trình duyệt để Chatbot SxS đọc trực tiếp.
          </p>
        </div>
        <button
          type="button"
          onClick={resetInput}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2b364d] bg-[#0e1422] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:border-amber-400/50 hover:text-amber-300"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Nạp mẫu thực tế
        </button>
      </div>

      {/* 2-Tier Input Form */}
      <div className="space-y-4 rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
        {/* Tier 1: Core Stats (Always Visible) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
            <Flame className="h-4 w-4 shrink-0" />
            Tầng 1 — Chỉ Số Cốt Lõi (Chẩn Đoán Ngay)
          </div>
          <span className="rounded-full border border-[#2b364d] bg-[#0e1422] px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
            Bấm − / + hoặc gõ 15.4K
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <GameNumberField
            label="Cấp hiện tại"
            step={1}
            value={input.level}
            onChange={(v) => setNum("level", v)}
          />
          <GameNumberField
            label="Lực chiến (LC)"
            step={5000}
            hint="VD: 195K hoặc 195000"
            value={input.combatPower}
            onChange={(v) => setNum("combatPower", v)}
          />
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-300">Nhánh nghề</span>
            <select
              value={input.classBranch}
              onChange={(e) =>
                setInput((p) => ({ ...p, classBranch: e.target.value as ClassBranchSlug }))
              }
              className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-2.5 py-2 text-slate-100 outline-none focus:border-amber-400"
            >
              <option value="sorcerer">Thuật Sĩ / Đại Pháp Sư</option>
              <option value="sage">Hiền Triết / Bí Thuật Sư</option>
              <option value="duelist">Đấu Sĩ / Cuồng Chiến</option>
              <option value="knight">Kỵ Sĩ / Thánh Kỵ Sĩ</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-slate-300">Ngân sách</span>
            <select
              value={input.budget}
              onChange={(e) => setInput((p) => ({ ...p, budget: e.target.value as BudgetTier }))}
              className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-2.5 py-2 text-slate-100 outline-none focus:border-amber-400"
            >
              <option value="f2p">F2P (Cày chay)</option>
              <option value="light">Nạp nhẹ</option>
              <option value="mid">Nạp vừa</option>
            </select>
          </label>
          <GameNumberField
            label="Công"
            step={500}
            suffix="15.4K"
            value={input.atkFlat ?? 0}
            onChange={(v) => setNum("atkFlat", v)}
            accent="boss"
          />
          <GameNumberField
            label="Tốc Độ (Bạn)"
            step={200}
            suffix="8.97K"
            value={input.playerSpd}
            onChange={(v) => setNum("playerSpd", v)}
            accent="boss"
          />
          <GameNumberField
            label="Tốc Độ Boss"
            step={200}
            suffix="0 = bỏ qua"
            value={input.bossSpd}
            onChange={(v) => setNum("bossSpd", v)}
          />
          <GameNumberField
            label="Tỷ Lệ Chí Mạng"
            step={1}
            suffix="%"
            value={input.critRatePct}
            onChange={(v) => setNum("critRatePct", v)}
            accent="boss"
          />
          <GameNumberField
            label="Chính Xác"
            step={1}
            suffix="%"
            value={input.accuracyPct}
            onChange={(v) => setNum("accuracyPct", v)}
            accent="boss"
          />
          {isMagicBranch && (
            <GameNumberField
              label="Tinh Thông Nguyên Tố"
              step={50}
              suffix="Số"
              hint="Lõi ST Thuật Sĩ / Hiền Triết"
              value={input.elementalMasteryFlat ?? 0}
              onChange={(v) => setNum("elementalMasteryFlat", v)}
              accent="boss"
            />
          )}
          {isDuelist && (
            <GameNumberField
              label="Tinh Thông Vật Lý"
              step={50}
              suffix="Số"
              hint="Lõi ST Đấu Sĩ / Cuồng Chiến"
              value={input.physicalMasteryFlat ?? 0}
              onChange={(v) => setNum("physicalMasteryFlat", v)}
              accent="boss"
            />
          )}
          {isKnight && (
            <GameNumberField
              label="Tỷ Lệ Chặn"
              step={5}
              suffix="%"
              hint="Kỵ Sĩ cần đẩy mốc Chặn cao"
              value={input.blockRatePct}
              onChange={(v) => setNum("blockRatePct", v)}
              accent="boss"
            />
          )}
        </div>

        {/* Tier 2 Toggle Button */}
        <div className="border-t border-[#25314d] pt-3">
          <button
            type="button"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#2b364d] bg-[#0e1422] px-4 py-3 text-left text-xs font-bold text-sky-300 transition hover:border-sky-400/50"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              Mở rộng chỉ số phụ, Kháng NT/VL, 5 hệ Hòa Hợp &amp; Túi đồ Gacha
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-slate-400">
              {showAdvanced ? "Thu gọn" : "Mở rộng"}
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </span>
          </button>

          {/* Tier 2 Collapsible Content */}
          {showAdvanced && (
            <div className="mt-4 space-y-5">
              {/* 2A: Secondary Stats, Progress & Resistances */}
              <div className="space-y-3 rounded-2xl border border-[#25314d] bg-[#0e1422] p-4">
                <h3 className="text-xs font-bold text-slate-100">
                  Tiến Độ, Chỉ Số Phụ &amp; Kháng Nguyên Tố / Vật Lý
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  <GameNumberField
                    label="Ngày server"
                    step={1}
                    value={input.serverDay}
                    onChange={(v) => setNum("serverDay", v)}
                  />
                  <label className="space-y-1 text-xs">
                    <span className="font-semibold text-slate-300">Map hiện tại</span>
                    <input
                      type="text"
                      value={input.currentMap}
                      onChange={(e) => setInput((p) => ({ ...p, currentMap: e.target.value }))}
                      className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-slate-100 outline-none focus:border-sky-400"
                    />
                  </label>
                  <GameNumberField
                    label="Tổng cấp nghề"
                    step={1}
                    suffix="/48"
                    value={input.totalClassLevel}
                    onChange={(v) => setNum("totalClassLevel", v)}
                  />
                  <GameNumberField
                    label="Cấp T2"
                    step={1}
                    suffix="/16"
                    value={input.t2ClassLevel}
                    onChange={(v) => setNum("t2ClassLevel", v)}
                  />
                  <GameNumberField
                    label="Thủ"
                    step={500}
                    suffix="11.1K"
                    value={input.defFlat ?? 0}
                    onChange={(v) => setNum("defFlat", v)}
                  />
                  <GameNumberField
                    label="HP"
                    step={1000}
                    suffix="56K"
                    value={input.hpFlat ?? 0}
                    onChange={(v) => setNum("hpFlat", v)}
                  />
                  <GameNumberField
                    label="ST Chí Mạng"
                    step={5}
                    suffix="%"
                    value={input.critDmgPct ?? 50}
                    onChange={(v) => setNum("critDmgPct", v)}
                  />
                  <GameNumberField
                    label="BUFF ST"
                    step={1}
                    suffix="%"
                    value={input.buffDmgPct ?? 0}
                    onChange={(v) => setNum("buffDmgPct", v)}
                  />
                  <GameNumberField
                    label="Tăng ST Với Quái Vật"
                    step={1}
                    suffix="%"
                    value={input.monsterDmgPct ?? 0}
                    onChange={(v) => setNum("monsterDmgPct", v)}
                  />
                  <GameNumberField
                    label="BUFF Trị Liệu"
                    step={1}
                    suffix="%"
                    hint="Dòng LC ảo nếu bạn chơi DPS"
                    value={input.healBuffPct ?? 0}
                    onChange={(v) => setNum("healBuffPct", v)}
                  />
                  <GameNumberField
                    label="Trúng Hiệu Quả"
                    step={100}
                    suffix="Số"
                    value={input.effectHitFlat ?? 0}
                    onChange={(v) => setNum("effectHitFlat", v)}
                  />
                  <GameNumberField
                    label="Kháng Hiệu Quả"
                    step={100}
                    suffix="Số"
                    value={input.effectResFlat ?? 0}
                    onChange={(v) => setNum("effectResFlat", v)}
                  />
                  <GameNumberField
                    label="Kháng Nguyên Tố"
                    step={50}
                    suffix="Mũ"
                    value={input.elementalResFlat ?? 0}
                    onChange={(v) => setNum("elementalResFlat", v)}
                  />
                  <GameNumberField
                    label="Kháng Vật Lý"
                    step={50}
                    suffix="Áo"
                    value={input.physicalResFlat ?? 0}
                    onChange={(v) => setNum("physicalResFlat", v)}
                  />
                  {!isMagicBranch && (
                    <GameNumberField
                      label="Tinh Thông Nguyên Tố"
                      step={50}
                      suffix="Số"
                      value={input.elementalMasteryFlat ?? 0}
                      onChange={(v) => setNum("elementalMasteryFlat", v)}
                    />
                  )}
                  {!isDuelist && (
                    <GameNumberField
                      label="Tinh Thông Vật Lý"
                      step={50}
                      suffix="Số"
                      value={input.physicalMasteryFlat ?? 0}
                      onChange={(v) => setNum("physicalMasteryFlat", v)}
                    />
                  )}
                  {!isKnight && (
                    <GameNumberField
                      label="Tỷ Lệ Chặn"
                      step={5}
                      suffix="%"
                      value={input.blockRatePct}
                      onChange={(v) => setNum("blockRatePct", v)}
                    />
                  )}
                  <GameNumberField
                    label="Kháng Chặn ST"
                    step={5}
                    suffix="%"
                    value={input.blockDmgResPct ?? 100}
                    onChange={(v) => setNum("blockDmgResPct", v)}
                  />
                  <GameNumberField
                    label="Kháng Chí Mạng"
                    step={1}
                    suffix="%"
                    value={input.critResPct ?? 0}
                    onChange={(v) => setNum("critResPct", v)}
                  />
                  <GameNumberField
                    label="Kháng ST"
                    step={1}
                    suffix="%"
                    value={input.dmgResPct ?? 0}
                    onChange={(v) => setNum("dmgResPct", v)}
                  />
                  <GameNumberField
                    label="Kháng ST Từ Quái"
                    step={1}
                    suffix="%"
                    value={input.monsterDmgResPct ?? 0}
                    onChange={(v) => setNum("monsterDmgResPct", v)}
                  />
                </div>
              </div>

              {/* 2B: 5 Elemental Harmonies */}
              <div className="space-y-3 rounded-2xl border border-[#25314d] bg-[#0e1422] p-4">
                <h3 className="text-xs font-bold text-sky-300">
                  Hòa Hợp 5 Nguyên Tố (Từ Cổ Vật — Số phẳng)
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <GameNumberField
                    label="Gió"
                    step={50}
                    value={input.harmonyWind ?? 0}
                    onChange={(v) => setNum("harmonyWind", v)}
                  />
                  <GameNumberField
                    label="Nước"
                    step={50}
                    value={input.harmonyWater ?? 0}
                    onChange={(v) => setNum("harmonyWater", v)}
                  />
                  <GameNumberField
                    label="Lửa"
                    step={50}
                    value={input.harmonyFire ?? 0}
                    onChange={(v) => setNum("harmonyFire", v)}
                  />
                  <GameNumberField
                    label="Sáng"
                    step={50}
                    value={input.harmonyLight ?? 0}
                    onChange={(v) => setNum("harmonyLight", v)}
                  />
                  <GameNumberField
                    label="Tối"
                    step={50}
                    value={input.harmonyDark ?? 0}
                    onChange={(v) => setNum("harmonyDark", v)}
                  />
                </div>
              </div>

              {/* 2C: Build Notes */}
              <div className="space-y-3 rounded-2xl border border-[#25314d] bg-[#0e1422] p-4">
                <h3 className="text-xs font-bold text-slate-100">
                  Ghi Chú Trang Bị / Cổ Vật / Skill / Ảo Thú
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={input.equipmentNote ?? ""}
                    onChange={(e) => setInput((p) => ({ ...p, equipmentNote: e.target.value }))}
                    placeholder="Trang bị 5 ô (VD: VK Vàng Tinh Thông, Mũ Tím Kháng NT...)"
                    className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={input.relicNote ?? ""}
                    onChange={(e) => setInput((p) => ({ ...p, relicNote: e.target.value }))}
                    placeholder="Cổ Vật & Cộng Hưởng (VD: 4 ô Ánh Sáng, có Lucky Statue...)"
                    className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={input.equippedSkillsNote ?? ""}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, equippedSkillsNote: e.target.value }))
                    }
                    placeholder="Bộ Skill đang lắp (4 Chiến Kỹ + 4 Bí Thuật)"
                    className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={input.fantomonTeamNote ?? ""}
                    onChange={(e) => setInput((p) => ({ ...p, fantomonTeamNote: e.target.value }))}
                    placeholder="Đội hình 4 Ảo Thú (VD: Ô 1 Zeioletus, Ô 2-4...)"
                    className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              {/* 2D: Gacha & Inventory */}
              <div className="space-y-3 rounded-2xl border border-[#25314d] bg-[#0e1422] p-4">
                <h3 className="text-xs font-bold text-amber-300">
                  Túi Đồ Gacha &amp; Tài Nguyên Đang Thừa
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <GameNumberField
                    label="Stellatie"
                    step={10}
                    value={input.stellatie}
                    onChange={(v) => setNum("stellatie", v)}
                  />
                  <GameNumberField
                    label="Vé Kỹ Năng"
                    step={5}
                    value={input.skillTickets}
                    onChange={(v) => setNum("skillTickets", v)}
                  />
                  <GameNumberField
                    label="Dawnium"
                    step={100}
                    value={input.dawnium}
                    onChange={(v) => setNum("dawnium", v)}
                  />
                  <GameNumberField
                    label="Trái Định Mệnh"
                    step={10}
                    value={input.fateFruits}
                    onChange={(v) => setNum("fateFruits", v)}
                  />
                  <GameNumberField
                    label="Tinh Thể Pet"
                    step={5}
                    value={input.petCrystals}
                    onChange={(v) => setNum("petCrystals", v)}
                  />
                  <GameNumberField
                    label="NL Bí Bảo"
                    step={100}
                    value={input.aurodrasilEnergy}
                    onChange={(v) => setNum("aurodrasilEnergy", v)}
                  />
                  <GameNumberField
                    label="Mảnh Đồ Dư"
                    step={1}
                    value={input.spareGearShards}
                    onChange={(v) => setNum("spareGearShards", v)}
                  />
                  <GameNumberField
                    label="% Cổ Vật Vùng"
                    step={5}
                    suffix="%"
                    value={input.relicRollPct}
                    onChange={(v) => setNum("relicRollPct", v)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* LC Verdict Banner + Warnings */}
      <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TierBadge tier={report.detectedTier} />
            <h3 className="text-base font-bold text-slate-100">{report.lcVerdictTitle}</h3>
          </div>
          <SeverityBadge severity={report.lcStatus} label={`${report.lcRatioPct}% mốc chuẩn`} />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
          {report.lcVerdictSummary}
        </p>

        {report.warnings.length > 0 && (
          <div className="mt-3 space-y-1.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5">
            {report.warnings.map((w) => (
              <div key={w} className="flex items-start gap-2 text-xs font-medium text-red-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Visual Stat Benchmarks (Đủ / Dư / Thiếu / LC Ảo) */}
      <section className="space-y-4 rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-base font-bold text-slate-100">
            <BarChart3 className="h-5 w-5 shrink-0 text-amber-300" />
            Bảng Thang Đo Chỉ Số (Đủ / Dư / Thiếu / LC Ảo)
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            <span className="rounded-full border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-red-300">
              Thiếu nặng
            </span>
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-amber-300">
              Hơi thấp
            </span>
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
              Đạt chuẩn
            </span>
            <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-sky-300">
              Vượt nhịp
            </span>
            <span className="rounded-full border border-fuchsia-500/40 bg-fuchsia-500/15 px-2 py-0.5 text-fuchsia-400 [[data-theme='light']_&]:text-fuchsia-700">
              LC Ảo / Dư
            </span>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {report.statBenchmarks.map((item) => {
            const style = BENCHMARK_STATUS_STYLES[item.status];
            const barWidth = Math.min(100, Math.max(4, item.fillPct));
            return (
              <div
                key={item.id}
                className={`space-y-2.5 rounded-2xl border bg-[#0e1422] p-4 ${style.border}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-100">{item.label}</h4>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.pill}`}
                  >
                    {item.statusLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-mono text-sm font-bold text-slate-100">
                    {item.currentDisplay}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Mốc chuẩn: {item.targetDisplay}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label={item.label}
                  aria-valuenow={item.fillPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <p className="text-xs leading-relaxed text-slate-200">{item.actionTip}</p>
                <p className="text-[11px] text-slate-400">Nguồn: {item.sourceNote}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Stage CP Recovery Plan */}
      <section
        className={`space-y-4 rounded-3xl border p-5 ${
          report.lcRatioPct < 95
            ? "border-amber-500/40 bg-gradient-to-br from-[#1b2238] to-[#131a2a]"
            : "border-emerald-500/35 bg-gradient-to-br from-[#152534] to-[#131a2a]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp
              className={`h-5 w-5 shrink-0 ${
                report.lcRatioPct < 95 ? "text-amber-300" : "text-emerald-300"
              }`}
            />
            <h3 className="text-base font-bold text-slate-100">
              {report.lcRatioPct < 95
                ? `Lộ Trình Kéo Lực Chiến Thực (Đang hụt ${lcDeficitPct}% so với mốc chuẩn)`
                : "Lộ Trình Tối Ưu Sát Thương Thực (Đạt chuẩn nhịp LC)"}
            </h3>
          </div>
          <span
            className={`rounded-full border px-3 py-0.5 font-mono text-xs font-semibold ${
              report.lcRatioPct < 95
                ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
            }`}
          >
            {report.lcRatioPct}% mốc Lv {input.level}
          </span>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {report.cpRecoveryPlan.map((stage) => (
            <div
              key={stage.stage}
              className="flex flex-col space-y-3 rounded-2xl border border-[#25314d] bg-[#0e1422] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                  Giai đoạn {stage.stage}
                </span>
                <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  {stage.badge}
                </span>
              </div>
              <h4 className="text-sm font-bold text-slate-100">{stage.title}</h4>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-300">
                {stage.actions.map((action) => (
                  <li key={action} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Global Chatbot SxS Integration CTA */}
      <section className="rounded-3xl border border-sky-400/40 bg-gradient-to-r from-[#16223b] to-[#131a2a] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sky-300">
              <Bot className="h-5 w-5 shrink-0" />
              <h3 className="text-base font-bold">Cố Vấn Chatbot SxS (Đọc Trực Tiếp Hồ Sơ Của Bạn)</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              Hỏi đáp liên tục nhiều lượt, trích dẫn wiki đã kiểm chứng hoặc gửi ảnh chụp bảng thuộc tính / 2 món đồ để AI so sánh ngay theo đúng hồ sơ Lv {input.level} của bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openGlobalChat(QUICK_CHAT_PROMPTS[0])}
            className="sxs-btn-primary inline-flex shrink-0 items-center justify-center gap-2 px-5 py-2.5 text-xs transition hover:opacity-90 sm:text-sm"
          >
            <MessageSquare className="h-4 w-4" />
            Mở Chatbot Cố Vấn SxS
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_CHAT_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => openGlobalChat(prompt)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2b364d] bg-[#0e1422] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/60 hover:text-amber-300"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>{prompt}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Deterministic Gacha Decisions */}
      <div className="grid gap-4 md:grid-cols-3">
        {report.gachaDecisions.map((g) => (
          <div key={g.channel} className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-4">
            <h4 className="text-xs font-bold text-slate-100">{g.title}</h4>
            <div className="mt-2">
              <VerdictBadge action={g.action} label={g.actionLabel} />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{g.reason}</p>
          </div>
        ))}
      </div>

      {/* Deterministic Real Power Actions & Map Plan */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
          <h3 className="text-sm font-bold text-emerald-300">
            Chẩn Đoán Sát Thương Boss Thực (Khớp Thuộc Tính Game)
          </h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
            {report.realPowerActions.map((a) => (
              <li key={a} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
          <h3 className="text-sm font-bold text-sky-300">
            Kế Hoạch Đi Map &amp; Cày Đồ / Giữ Lượt
          </h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
            {report.mapAndGearPlan.map((m) => (
              <li key={m} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Deterministic Inventory Verdicts */}
      <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
        <h3 className="text-base font-bold text-amber-300">
          Bảng Phán Quyết Đồ Đang Thừa: Dùng Ngay Hay Để Dành?
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#25314d] text-slate-400">
                <th className="py-2 pr-3">Vật Phẩm / Tài Nguyên</th>
                <th className="py-2 pr-3">Đang Có</th>
                <th className="py-2 pr-3">Phán Quyết</th>
                <th className="py-2">Hướng Dẫn Chi Tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2940]">
              {report.inventoryVerdicts.map((v) => (
                <tr key={v.item}>
                  <td className="py-2.5 pr-3 font-semibold text-slate-100">{v.item}</td>
                  <td className="py-2.5 pr-3 font-mono text-sky-300">{v.amountLabel}</td>
                  <td className="py-2.5 pr-3">
                    <VerdictBadge action={v.action} label={v.actionLabel} />
                  </td>
                  <td className="py-2.5 text-slate-300">{v.advice}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
