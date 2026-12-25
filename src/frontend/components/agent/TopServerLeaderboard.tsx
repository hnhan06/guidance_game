"use client";

import { useMemo, useState } from "react";
import { Cloud, Database, Swords, Trophy } from "lucide-react";
import type { ClassBranchSlug, SpendTier, TopServerProfile } from "@/database/types";

interface Props {
  profiles: TopServerProfile[];
  source: "supabase_hybrid" | "seed_fallback";
  selectedCompareId?: string;
  onSelectCompare: (profileId?: string) => void;
}

const SPEND_LABELS: Record<SpendTier, string> = {
  f2p: "F2P",
  light: "Nạp nhẹ",
  mid: "Nạp vừa",
  whale: "Whale",
};

const CLASS_LABELS: Record<ClassBranchSlug, string> = {
  sorcerer: "Thuật Sĩ / Hủy Diệt",
  sage: "Hiền Triết / Thống Trị",
  duelist: "Đấu Sĩ / Chinh Phục",
  knight: "Kỵ Sĩ / Vệ Binh",
};

export function TopServerLeaderboard({
  profiles,
  source,
  selectedCompareId,
  onSelectCompare,
}: Props) {
  const [classFilter, setClassFilter] = useState<"all" | ClassBranchSlug>("all");
  const [spendFilter, setSpendFilter] = useState<"all" | SpendTier>("all");
  const [serverFilter, setServerFilter] = useState("");

  const filtered = useMemo(() => {
    const serverUpper = serverFilter.trim().toUpperCase();
    return [...profiles]
      .filter((p) => {
        if (classFilter !== "all" && p.classBranch !== classFilter) return false;
        if (spendFilter !== "all" && p.spendTier !== spendFilter) return false;
        if (serverUpper && !p.serverTag.toUpperCase().includes(serverUpper)) return false;
        return true;
      })
      .sort((a, b) => b.effectiveDpsScore - a.effectiveDpsScore)
      .slice(0, 25);
  }, [profiles, classFilter, spendFilter, serverFilter]);

  return (
    <section className="sxs-card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
            <Trophy className="h-4 w-4 text-[var(--accent-gold)]" />
            Bảng Xếp Hạng Top Server Cộng Đồng
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Bấm <strong>Đọ 1-vs-1</strong> để phủ biểu đồ Radar &amp; soi chênh lệch chỉ số, chiêu
            thức với bất kỳ cao thủ nào.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-1 text-[11px] font-bold text-[var(--text-primary)]">
          {source === "supabase_hybrid" ? (
            <>
              <Cloud className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Hybrid Supabase ({profiles.length} hồ sơ)
            </>
          ) : (
            <>
              <Database className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Seed Chuẩn ({profiles.length} hồ sơ)
            </>
          )}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Lọc bảng xếp hạng theo hệ phái"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value as "all" | ClassBranchSlug)}
          className="sxs-input px-3 py-1.5 text-xs font-semibold"
        >
          <option value="all">Tất cả hệ phái</option>
          <option value="sorcerer">Thuật Sĩ / Hủy Diệt</option>
          <option value="sage">Hiền Triết / Thống Trị</option>
          <option value="duelist">Đấu Sĩ / Chinh Phục</option>
          <option value="knight">Kỵ Sĩ / Vệ Binh</option>
        </select>

        <select
          aria-label="Lọc bảng xếp hạng theo mức nạp"
          value={spendFilter}
          onChange={(e) => setSpendFilter(e.target.value as "all" | SpendTier)}
          className="sxs-input px-3 py-1.5 text-xs font-semibold"
        >
          <option value="all">Mọi mức nạp</option>
          <option value="f2p">F2P</option>
          <option value="light">Nạp nhẹ</option>
          <option value="mid">Nạp vừa</option>
          <option value="whale">Whale</option>
        </select>

        <input
          value={serverFilter}
          onChange={(e) => setServerFilter(e.target.value)}
          placeholder="Lọc Server (vd: S1, S15)..."
          className="sxs-input w-44 px-3 py-1.5 text-xs"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-3">Nhân vật</th>
              <th className="py-2 pr-3">Hệ phái</th>
              <th className="py-2 pr-3">Cấp / Ngày</th>
              <th className="py-2 pr-3">Lực Chiến</th>
              <th className="py-2 pr-3">DPS Thực</th>
              <th className="py-2 pr-3">Hiệu suất LC</th>
              <th className="py-2 text-right">Đối chiếu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filtered.map((p, idx) => {
              const isSelected = p.id === selectedCompareId;
              return (
                <tr
                  key={p.id}
                  className={isSelected ? "bg-[var(--accent-primary-soft)]" : ""}
                >
                  <td className="py-2.5 pr-2 font-mono font-bold text-[var(--text-muted)]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-[var(--text-primary)]">{p.characterName}</div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {p.serverTag} • {SPEND_LABELS[p.spendTier]}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                    {CLASS_LABELS[p.classBranch]}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[var(--text-secondary)]">
                    Lv {p.level} • N{p.serverDay}
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                    {p.combatPower.toLocaleString("vi-VN")}
                  </td>
                  <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-[var(--accent-primary)]">
                    {Math.round(p.effectiveDpsScore).toLocaleString("vi-VN")}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        p.cpEfficiencyScore >= 75
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {Math.round(p.cpEfficiencyScore)}%
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectCompare(isSelected ? undefined : p.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        isSelected
                          ? "bg-emerald-600 text-white"
                          : "border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white"
                      }`}
                    >
                      <Swords className="h-3 w-3" />
                      {isSelected ? "Đang đọ 1-vs-1" : "Đọ 1-vs-1"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
