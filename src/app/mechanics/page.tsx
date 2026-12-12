import {
  AVOID_PACKS_AND_VIP,
  DAMAGE_LAYERS,
  ROI_PACKS,
  SKIN_EVALUATIONS,
  SPD_BENCHMARKS,
  SPD_RATIO_RULES,
} from "@/database/mechanics";
import { AlertTriangle, ShieldAlert } from "lucide-react";

export default function MechanicsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
          Giải Mã <span className="text-amber-400">Lực Chiến Ảo</span>, Tốc Độ &amp; ROI Gói Nạp
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          4 tầng công thức sát thương thực đánh Boss, thực nghiệm SPD/CT trong 50 hiệp và bảng xếp hạng hiệu quả chi tiêu (ROI).
        </p>
      </div>

      {/* 4 Damage Pipeline Layers */}
      <section id="damage-pipeline" className="scroll-mt-20 space-y-3">
        <h2 className="text-lg font-bold text-slate-100">1. Bốn Tầng Công Thức Xử Lý Sát Thương (Damage Pipeline)</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {DAMAGE_LAYERS.map((layer) => (
            <div key={layer.layer} className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 font-mono text-xs font-bold text-amber-300">
                  0{layer.layer}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-100">{layer.title}</h3>
                  <div className="text-[11px] text-sky-300">{layer.subtitle}</div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-300">{layer.mechanism}</p>
              <div className="mt-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-200">
                <strong>Quy tắc thực chiến:</strong> {layer.rule}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SPD vs CT */}
      <section className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-100">2. Thực Nghiệm Tốc Độ (SPD) &amp; Lượt Hành Động (CT / 50 Hiệp)</h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#25314d] text-slate-400">
                  <th className="py-2 pr-3">Mốc SPD</th>
                  <th className="py-2 pr-3">Tổng Lượt CT / 50 hiệp</th>
                  <th className="py-2">Mức Tăng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2940]">
                {SPD_BENCHMARKS.map((row) => (
                  <tr key={row.spd}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-amber-300">
                      {row.spd.toLocaleString("vi-VN")} SPD
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-sky-300">{row.ctPer50Turns} lượt CT</td>
                    <td className="py-2.5 text-emerald-300">{row.deltaLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2.5">
            {SPD_RATIO_RULES.map((r) => (
              <div key={r.range} className="rounded-xl border border-[#25314d] bg-[#0e1422] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-amber-300">{r.range}</span>
                  <span className="font-semibold text-sky-300">{r.label}</span>
                </div>
                <p className="mt-1 text-slate-300">{r.impact} — {r.advice}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROI Packs */}
      <section id="roi-packs" className="scroll-mt-20 rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-100">3. Top 5 Gói Nạp Hiệu Quả Nhất (ROI Score)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#25314d] text-slate-400">
                <th className="py-2 pr-3">Hạng</th>
                <th className="py-2 pr-3">Tên Gói Nạp</th>
                <th className="py-2 pr-3">Giá Tham Chiếu</th>
                <th className="py-2 pr-3">ROI</th>
                <th className="py-2">Giá Trị Thực &amp; Tác Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2940]">
              {ROI_PACKS.map((p) => (
                <tr key={p.rank} className="hover:bg-[#192238]/60">
                  <td className="py-3 pr-3 font-mono font-bold text-amber-400">#{p.rank}</td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-slate-100">{p.nameVi}</div>
                    <div className="font-mono text-[11px] text-slate-400">{p.nameEn}</div>
                  </td>
                  <td className="py-3 pr-3 text-xs text-sky-300">{p.priceRef}</td>
                  <td className="py-3 pr-3 font-mono font-bold text-emerald-300">{p.roiScore}/100</td>
                  <td className="py-3 text-xs text-slate-300">{p.impact}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <AlertTriangle className="h-4 w-4" /> Gói cần tránh &amp; Quy tắc VIP
          </div>
          <ul className="space-y-1 text-xs text-slate-300">
            {AVOID_PACKS_AND_VIP.map((line) => (
              <li key={line}>• {line}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Skin Evaluations */}
      <section className="rounded-2xl border border-red-500/30 bg-[#131a2a] p-5 sm:p-6">
        <div className="flex items-center gap-2 text-red-300">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="text-lg font-bold">4. Kết Luận Về Ngoại Trang (Skin / Ảo Trang)</h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {SKIN_EVALUATIONS.map((skin) => (
            <div key={skin.name} className="rounded-xl border border-[#25314d] bg-[#0e1422] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-amber-300">ROI {skin.roiScore}/100</span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                  {skin.verdict}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-slate-100">{skin.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{skin.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
