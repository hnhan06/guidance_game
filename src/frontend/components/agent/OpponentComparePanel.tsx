"use client";

import { useMemo } from "react";
import { ArrowUpRight, RotateCcw, Swords, TrendingUp } from "lucide-react";
import type { ClassBranchSlug, PowerAuditInput } from "@/database/types";
import { compareWithOpponent } from "@/extensions/opponent-compare";
import { parseGameNumber } from "@/extensions/power-audit";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { RadarChart6Axis } from "./RadarChart6Axis";
import { ScreenshotStatUploader } from "./ScreenshotStatUploader";

const OPPONENT_STORAGE_KEY = "sxs_v1_opponent_profile";

const DEFAULT_OPPONENT: PowerAuditInput = {
  level: 100,
  combatPower: 2_100_000,
  serverDay: 45,
  classBranch: "sorcerer",
  budget: "mid",
  currentMap: "Aqualis XII",
  totalClassLevel: 76,
  t2ClassLevel: 26,
  atkFlat: 64_000,
  defFlat: 29_000,
  hpFlat: 650_000,
  playerSpd: 17_800,
  bossSpd: 12_500,
  critRatePct: 48,
  critDmgPct: 142,
  blockRatePct: 12,
  accuracyPct: 26,
  elementalMasteryFlat: 4_400,
  elementalMasteryPct: 0,
  harmonyLight: 2_200,
  characterName: "Đối Thủ Mẫu",
  stellatie: 0,
  skillTickets: 0,
  dawnium: 0,
  fateFruits: 0,
  petCrystals: 0,
  aurodrasilEnergy: 0,
  spareGearShards: 0,
  relicRollPct: 75,
};

interface Props {
  myInput: PowerAuditInput;
  bossId?: string;
}

export function OpponentComparePanel({ myInput, bossId }: Props) {
  const [opponent, setOpponent, resetOpponent] = useLocalStorage<PowerAuditInput>(
    OPPONENT_STORAGE_KEY,
    DEFAULT_OPPONENT
  );

  const report = useMemo(
    () => compareWithOpponent(myInput, opponent, bossId),
    [myInput, opponent, bossId]
  );

  const setOppNum = (key: keyof PowerAuditInput, raw: string) => {
    setOpponent((prev) => ({ ...prev, [key]: parseGameNumber(raw) }));
  };

  return (
    <section className="sxs-card p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <Swords className="h-4 w-4 text-[var(--accent-gold)]" />
            So Sánh 1-vs-1 Với Người Chơi Khác
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Chụp hoặc tải ảnh bảng thông số của bất kỳ người chơi nào để đối chiếu trực tiếp và
            nhận lộ trình cải thiện đuổi kịp sức mạnh của họ.
          </p>
        </div>

        <button
          type="button"
          onClick={resetOpponent}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Đặt lại đối thủ
        </button>
      </div>

      {/* Opponent Screenshot Uploader */}
      <ScreenshotStatUploader
        title="Quét ảnh thông số của người chơi khác (Đối thủ 1-vs-1)"
        subtitle="Tải ảnh chụp bảng chỉ số của người chơi bạn muốn so sánh"
        onStatsExtracted={(extracted) =>
          setOpponent((prev) => ({
            ...prev,
            ...extracted,
          }))
        }
      />

      {/* Editable Opponent Key Fields */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 text-xs">
        <label className="space-y-1 lg:col-span-2">
          <span className="font-bold text-[var(--text-secondary)]">Tên người chơi đối chiếu</span>
          <input
            value={opponent.characterName ?? ""}
            onChange={(e) => setOpponent((p) => ({ ...p, characterName: e.target.value }))}
            placeholder="Tên đối thủ..."
            className="sxs-input w-full px-3 py-2 font-semibold"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Hệ phái</span>
          <select
            value={opponent.classBranch}
            onChange={(e) =>
              setOpponent((p) => ({ ...p, classBranch: e.target.value as ClassBranchSlug }))
            }
            className="sxs-input w-full px-2.5 py-2 font-semibold"
          >
            <option value="sorcerer">Thuật Sĩ / Hủy Diệt</option>
            <option value="sage">Hiền Triết / Thống Trị</option>
            <option value="duelist">Đấu Sĩ / Chinh Phục</option>
            <option value="knight">Kỵ Sĩ / Vệ Binh</option>
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Lực Chiến (LC)</span>
          <input
            type="number"
            min={0}
            value={opponent.combatPower}
            onChange={(e) => setOppNum("combatPower", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono font-bold"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Tấn Công (ATK)</span>
          <input
            type="number"
            min={0}
            value={opponent.atkFlat ?? 0}
            onChange={(e) => setOppNum("atkFlat", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Tinh Thông (Số phẳng)</span>
          <input
            type="number"
            min={0}
            value={
              opponent.classBranch === "duelist" || opponent.classBranch === "knight"
                ? opponent.physicalMasteryFlat ?? 0
                : opponent.elementalMasteryFlat ?? 0
            }
            onChange={(e) =>
              setOppNum(
                opponent.classBranch === "duelist" || opponent.classBranch === "knight"
                  ? "physicalMasteryFlat"
                  : "elementalMasteryFlat",
                e.target.value
              )
            }
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Chí Mạng %</span>
          <input
            type="number"
            min={0}
            value={opponent.critRatePct}
            onChange={(e) => setOppNum("critRatePct", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">ST Chí Mạng %</span>
          <input
            type="number"
            min={50}
            value={opponent.critDmgPct ?? 100}
            onChange={(e) => setOppNum("critDmgPct", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Chính Xác %</span>
          <input
            type="number"
            min={0}
            value={opponent.accuracyPct}
            onChange={(e) => setOppNum("accuracyPct", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Tốc Độ (SPD)</span>
          <input
            type="number"
            min={0}
            value={opponent.playerSpd}
            onChange={(e) => setOppNum("playerSpd", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Phòng Thủ (DEF)</span>
          <input
            type="number"
            min={0}
            value={opponent.defFlat ?? 0}
            onChange={(e) => setOppNum("defFlat", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-bold text-[var(--text-secondary)]">Sinh Lực (HP)</span>
          <input
            type="number"
            min={0}
            value={opponent.hpFlat ?? 0}
            onChange={(e) => setOppNum("hpFlat", e.target.value)}
            className="sxs-input w-full px-2.5 py-2 font-mono"
          />
        </label>
      </div>

      {/* KPI Summary + Radar + Stat Table */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 lg:col-span-5">
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-2xl bg-[var(--bg-muted)] p-3">
              <div className="text-[var(--text-muted)]">DPS Bạn</div>
              <div className="mt-1 font-mono text-base font-extrabold text-[var(--accent-primary)] tabular-nums">
                {Math.round(report.myDps).toLocaleString("vi-VN")}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-muted)] p-3">
              <div className="text-[var(--text-muted)]">DPS Đối Thủ</div>
              <div className="mt-1 font-mono text-base font-extrabold text-emerald-600 dark:text-emerald-300 tabular-nums">
                {Math.round(report.opponentDps).toLocaleString("vi-VN")}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-muted)] p-3">
              <div className="text-[var(--text-muted)]">Tỷ Lệ Sức Mạnh</div>
              <div className="mt-1 font-mono text-base font-extrabold text-[var(--accent-gold)] tabular-nums">
                {report.dpsRatioPct.toFixed(1)}%
              </div>
            </div>
          </div>

          <RadarChart6Axis
            axes={report.radarAxes}
            targetLabel={opponent.characterName || "Đối thủ"}
          />
        </div>

        <div className="overflow-x-auto lg:col-span-7">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2 pr-3">Chỉ số</th>
                <th className="py-2 pr-3">Bạn</th>
                <th className="py-2 pr-3">Đối thủ</th>
                <th className="py-2 text-right">Chênh lệch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {report.statDeltas.map((d) => {
                const suffix = d.unit === "%" ? "%" : "";
                const fmt = (n: number) =>
                  d.unit === "%"
                    ? `${Math.round(n * 100) / 100}%`
                    : Math.round(n).toLocaleString("vi-VN");
                return (
                  <tr key={d.key}>
                    <td className="py-2 pr-3 font-semibold text-[var(--text-primary)]">
                      {d.labelVi}
                    </td>
                    <td className="py-2 pr-3 font-mono tabular-nums text-[var(--text-secondary)]">
                      {fmt(d.mine)}
                    </td>
                    <td className="py-2 pr-3 font-mono tabular-nums text-[var(--text-primary)]">
                      {fmt(d.opponent)}
                    </td>
                    <td className="py-2 text-right font-mono font-bold tabular-nums">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          d.status === "ahead"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : d.status === "behind"
                              ? "bg-red-500/15 text-red-700 dark:text-red-300"
                              : "bg-[var(--bg-muted)] text-[var(--text-muted)]"
                        }`}
                      >
                        {d.gap > 0 ? `Thiếu ${fmt(d.gap)}` : d.gap < 0 ? `Hơn ${fmt(Math.abs(d.gap))}` : `Bằng (${suffix || "phẳng"})`}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Catch-up Action Plan */}
      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
          <TrendingUp className="h-4 w-4" />
          Phương Án Cải Thiện Để Đạt Sức Mạnh Như {opponent.characterName || "Đối Thủ"}
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {report.catchUpPlan.map((step, idx) => (
            <div
              key={step.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-4 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-extrabold text-[var(--accent-primary)]">
                  Bước #{idx + 1}
                </span>
                {step.estimatedGainPct > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    <ArrowUpRight className="h-3 w-3" />+{step.estimatedGainPct.toFixed(1)}% DPS
                  </span>
                )}
              </div>
              <div className="font-bold text-[var(--text-primary)]">{step.titleVi}</div>
              <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                {step.gapSummaryVi}
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed">{step.actionVi}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
