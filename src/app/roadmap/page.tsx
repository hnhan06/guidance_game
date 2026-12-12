import {
  DAILY_CHECKLIST_ITEMS,
  LC_BENCHMARKS,
  ROADMAP_PHASES,
  SECRET_REALM_LADDERS,
  T2_T3_STAGES,
} from "@/database/roadmap";
import { TierBadge } from "@/frontend/components/ui/Badges";
import { AlertTriangle, CheckCircle2, Lightbulb } from "lucide-react";

export default function RoadmapPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
          Lộ Trình Tăng Cấp <span className="text-amber-400">T1 → T4</span>
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Toàn cảnh lộ trình từ tân thủ Verdantglade đến Rặng Núi Tro Tàn (T2), Aqualis IX (T3) và Loong Haven Mùa 2 (T4).
        </p>
      </div>

      {/* 4 Tier Phases */}
      <div className="space-y-5">
        {ROADMAP_PHASES.map((phase) => (
          <section
            key={phase.tier}
            id={phase.tier.toLowerCase()}
            className="scroll-mt-20 rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <TierBadge tier={phase.tier} />
              <h2 className="text-lg font-bold text-slate-100">{phase.titleVi}</h2>
              <span className="rounded-lg bg-[#0b0f19] px-2.5 py-1 font-mono text-xs text-sky-300">
                {phase.levelRange} • {phase.dayRange}
              </span>
              <span className="text-xs text-slate-400">{phase.regionVi} ({phase.regionEn})</span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{phase.summary}</p>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Ưu tiên hành động
                </div>
                <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
                  {phase.topPriorities.map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3">
                <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-red-300">
                    <AlertTriangle className="h-4 w-4" /> Sai lầm cần tránh
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300">
                    {phase.criticalMistakes.map((m) => (
                      <li key={m}>• {m}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs text-amber-200">
                  <span className="font-bold">Điều kiện mở khóa:</span> {phase.unlockConditions.join(" • ")}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Aqualis LC Benchmark Table */}
      <section className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-100">Biểu Đồ Ngưỡng Lực Chiến Chuẩn (T2 → Aqualis T3)</h2>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-amber-300">
          <Lightbulb className="h-4 w-4 shrink-0" />
          Mẹo vượt ải chênh lệch 20–25% LC: Kết hợp Tượng tăng sức mạnh + Thức ăn + thử lại 4–5 lần.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#25314d] text-slate-400">
                <th className="py-2.5 pr-4">Mốc Thời Gian</th>
                <th className="py-2.5 pr-4">Cấp Độ</th>
                <th className="py-2.5 pr-4">Ngưỡng LC Chuẩn</th>
                <th className="py-2.5">Ghi Chú Chiến Thuật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2940]">
              {LC_BENCHMARKS.map((b) => (
                <tr key={b.dayLabel} className="hover:bg-[#192238]/60">
                  <td className="py-2.5 pr-4 font-semibold text-slate-200">{b.dayLabel}</td>
                  <td className="py-2.5 pr-4 font-mono text-sky-300">Lv {b.minLevel}+</td>
                  <td className="py-2.5 pr-4 font-mono font-bold text-amber-300">{b.targetLcLabel}</td>
                  <td className="py-2.5 text-slate-300">{b.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3 Stages T2 -> T3 */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-100">Kế Hoạch Hành Động Chi Tiết 3 Chặng (Ngày 7 → Ngày 17+)</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {T2_T3_STAGES.map((stage) => (
            <div key={stage.id} className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5">
              <div className="font-mono text-xs font-semibold text-sky-300">{stage.dayRange}</div>
              <h3 className="mt-1 text-base font-bold text-amber-300">{stage.title}</h3>
              <p className="mt-2 text-xs text-slate-300">{stage.goal}</p>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                {stage.actions.map((a) => (
                  <li key={a}>✓ {a}</li>
                ))}
              </ul>
              <div className="mt-3 rounded-lg border border-red-500/20 bg-red-500/5 p-2.5 text-xs text-red-200">
                <strong>Tránh:</strong> {stage.avoid.join(" ")}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Daily Discipline & Secret Realm Ladders */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5">
          <h2 className="text-base font-bold text-slate-100">6 Đầu Việc Bắt Buộc Hằng Ngày</h2>
          <ol className="mt-3 space-y-2.5">
            {DAILY_CHECKLIST_ITEMS.map((item, idx) => (
              <li key={item.id} className="rounded-xl border border-[#25314d] bg-[#0e1422] p-3 text-xs">
                <div className="font-semibold text-slate-100">
                  {idx + 1}. {item.title}
                </div>
                <p className="mt-0.5 text-slate-400">{item.detail}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5">
          <h2 className="text-base font-bold text-slate-100">Thang Mua Lượt Bí Cảnh Hằng Ngày (Kim Cương)</h2>
          <div className="mt-3 space-y-3">
            {SECRET_REALM_LADDERS.map((l) => (
              <div key={l.budget} className="rounded-xl border border-[#25314d] bg-[#0e1422] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-100">{l.label}</span>
                  <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                    {l.pattern}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-400">{l.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
