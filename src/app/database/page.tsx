"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  COMPANION_MILESTONES,
  FANTOMONS,
  FANTOMON_SLOT_RULES,
  GRAND_TREASURE_FLOORS,
  RELICS_AND_TREASURES,
  SHOP_RULES,
} from "@/database/index";
import { normalizeText } from "@/backend/search-engine";
import { ElementBadge, RarityBadge } from "@/frontend/components/ui/Badges";
import { AlertTriangle, Search } from "lucide-react";

type DbTab = "fantomons" | "relics" | "companions" | "events";

function DatabaseContent() {
  const params = useSearchParams();
  const initialTab = (params.get("tab") as DbTab) || "fantomons";
  const highlightId = params.get("item") || "";

  const [tab, setTab] = useState<DbTab>(
    ["fantomons", "relics", "companions", "events"].includes(initialTab) ? initialTab : "fantomons"
  );
  const [filterQuery, setFilterQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"ALL" | "S" | "A" | "B">("ALL");

  const normQ = normalizeText(filterQuery);

  const filteredFantomons = useMemo(() => {
    return FANTOMONS.filter((f) => {
      if (tierFilter !== "ALL" && f.tier !== tierFilter) return false;
      if (!normQ) return true;
      const hay = normalizeText(`${f.nameVi} ${f.nameEn} ${f.roleVi} ${f.summary} ${f.aliases.join(" ")}`);
      return hay.includes(normQ);
    });
  }, [normQ, tierFilter]);

  const filteredRelics = useMemo(() => {
    return RELICS_AND_TREASURES.filter((r) => {
      if (!normQ) return true;
      const hay = normalizeText(`${r.nameVi} ${r.nameEn} ${r.effect} ${r.regionOrPhase} ${r.aliases.join(" ")}`);
      return hay.includes(normQ);
    });
  }, [normQ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
          Cơ Sở Dữ Liệu <span className="text-amber-400">Sword x Staff</span>
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Tra cứu nhanh Ảo Thú (Fantomon), Bảo Vật xuyên mùa, Cổ Vật khu vực, mốc Đồng Hành và sự kiện Bí Bảo Đại Tác Chiến.
        </p>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["fantomons", "Ảo Thú (Fantomon)"],
              ["relics", "Bảo Vật & Cổ Vật"],
              ["companions", "Đồng Hành"],
              ["events", "Sự Kiện & Cửa Hàng"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                tab === key
                  ? "border-amber-400 bg-amber-500/20 text-amber-300"
                  : "border-[#25314d] bg-[#131a2a] text-slate-300 hover:border-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {(tab === "fantomons" || tab === "relics") && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Lọc nhanh tên Việt / Anh..."
              className="w-full rounded-xl border border-[#25314d] bg-[#131a2a] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400/60"
            />
          </div>
        )}
      </div>

      {/* TAB 1: FANTOMONS */}
      {tab === "fantomons" && (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Lọc Tier:</span>
            {(["ALL", "S", "A", "B"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTierFilter(t)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-bold ${
                  tierFilter === t
                    ? "border-amber-400 bg-amber-500/20 text-amber-300"
                    : "border-[#25314d] bg-[#0e1422] text-slate-400"
                }`}
              >
                {t === "ALL" ? "Tất cả" : `Tier ${t}`}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredFantomons.map((f) => (
              <div
                key={f.id}
                className={`rounded-2xl border bg-[#131a2a] p-5 transition ${
                  highlightId === f.id
                    ? "border-amber-400 ring-1 ring-amber-400/40"
                    : "border-[#25314d]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">
                      Tier {f.tier}
                    </span>
                    <h3 className="text-base font-bold text-slate-100">{f.nameVi}</h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RarityBadge rarity={f.rarity} />
                    <ElementBadge element={f.element} />
                  </div>
                </div>
                <div className="mt-1 text-xs font-semibold text-sky-300">{f.roleVi}</div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{f.summary}</p>
                <ul className="mt-2.5 space-y-1 text-xs text-slate-400">
                  {f.skills.map((s) => (
                    <li key={s}>• {s}</li>
                  ))}
                </ul>
                <div className="mt-3 rounded-lg bg-[#0e1422] px-3 py-2 text-[11px] text-amber-200">
                  <strong>Chi phí / Mục tiêu:</strong> {f.costNote}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-5">
            <h3 className="text-sm font-bold text-sky-300">Quy Tắc Vàng Hệ Thống 4 Ô Ảo Thú</h3>
            <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-300">
              {FANTOMON_SLOT_RULES.map((rule) => (
                <li key={rule}>• {rule}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 2: RELICS & TREASURES */}
      {tab === "relics" && (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredRelics.map((r) => (
            <div
              key={r.id}
              className={`rounded-2xl border bg-[#131a2a] p-5 ${
                highlightId === r.id
                  ? "border-amber-400 ring-1 ring-amber-400/40"
                  : "border-[#25314d]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-100">{r.nameVi}</h3>
                <RarityBadge rarity={r.rarity} />
              </div>
              <div className="mt-0.5 font-mono text-xs text-sky-300">
                {r.nameEn} • {r.regionOrPhase}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-200">{r.effect}</p>
              <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200">
                <strong>Chiến thuật:</strong> {r.priorityNote}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: COMPANIONS */}
      {tab === "companions" && (
        <div className="space-y-3">
          {COMPANION_MILESTONES.map((m) => (
            <div
              key={m.level}
              className={`rounded-2xl border p-5 ${
                m.level === 60
                  ? "border-red-500/35 bg-red-500/5"
                  : "border-[#25314d] bg-[#131a2a]"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-[#0b0f19] px-3 py-1 font-mono text-sm font-bold text-amber-300">
                  Lv {m.level}
                </span>
                <h3 className="text-base font-bold text-slate-100">{m.scope}</h3>
              </div>
              <p className="mt-2 text-xs font-semibold text-sky-300">{m.unlockBenefit}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{m.rule}</p>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: EVENTS & SHOPS */}
      {tab === "events" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5">
            <h2 className="text-base font-bold text-amber-300">
              Bí Bảo Đại Tác Chiến (Grand Treasure Hunt) — Mốc 3.240 Năng Lượng
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Mở từ Ngày 8 (chu kỳ 2–3 tuần). Năng lượng Aurodrasil được bảo lưu xuyên chu kỳ (~2.250/tuần) — tuyệt đối không xả lẻ khi chưa đủ ~3.240.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#25314d] text-slate-400">
                    <th className="py-2 pr-3">Tầng</th>
                    <th className="py-2 pr-3">Phần Thưởng Tối Ưu</th>
                    <th className="py-2">Lý Do &amp; Cảnh Báo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2940]">
                  {GRAND_TREASURE_FLOORS.map((fl) => (
                    <tr key={fl.floor}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-amber-300">Tầng {fl.floor}</td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-100">{fl.bestPick}</td>
                      <td className="py-2.5 text-slate-300">
                        {fl.reason}
                        {fl.warning && (
                          <div className="mt-1 flex items-center gap-1 font-semibold text-red-300">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            {fl.warning}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {SHOP_RULES.map((shop) => (
              <div key={shop.id} className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 space-y-2">
                <h3 className="text-sm font-bold text-slate-100">{shop.nameVi}</h3>
                <div className="font-mono text-[11px] text-sky-300">{shop.nameEn}</div>
                <p className="text-xs text-emerald-300"><strong>Nên mua:</strong> {shop.mustBuy}</p>
                <p className="text-xs text-red-300"><strong>Tránh:</strong> {shop.avoid}</p>
                <p className="text-xs text-slate-400">{shop.budgetRule}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DatabasePage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-400">Đang tải cơ sở dữ liệu...</div>}>
      <DatabaseContent />
    </Suspense>
  );
}
