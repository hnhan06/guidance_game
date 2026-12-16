"use client";

import {
  AVOID_PACKS_AND_VIP,
  DAILY_CHECKLIST_ITEMS,
  DAMAGE_LAYERS,
  LC_BENCHMARKS,
  ROADMAP_PHASES,
  ROI_PACKS,
  SECRET_REALM_LADDERS,
  SKIN_EVALUATIONS,
  SPD_BENCHMARKS,
  SPD_RATIO_RULES,
  T2_T3_STAGES,
} from "@/database/index";
import { TierBadge } from "@/frontend/components/ui/Badges";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Compass,
  Lightbulb,
  ShieldAlert,
} from "lucide-react";

const JUMP_LINKS = [
  { href: "#roadmap", label: "Lộ trình T1–T4" },
  { href: "#lc-benchmarks", label: "Ngưỡng LC & 3 Chặng" },
  { href: "#mechanics", label: "4 Tầng Sát Thương" },
  { href: "#spd-table", label: "Bảng SPD / CT" },
  { href: "#roi-packs", label: "ROI Gói Nạp & Skin" },
] as const;

export function GuidesPanel() {
  return (
    <div className="space-y-8">
      {/* Quick Jump Bar */}
      <div className="sxs-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
              Lộ Trình T1–T4, 4 Tầng Sát Thương &amp; ROI Gói Nạp
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tổng hợp đầy đủ cẩm nang tăng cấp, ngưỡng Lực Chiến, cơ chế sát thương thực đánh Boss và hiệu suất chi tiêu.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {JUMP_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION A: ROADMAP T1–T4 */}
      <section id="roadmap" className="scroll-mt-24 space-y-5">
        <div className="flex items-center gap-2 text-[var(--text-primary)]">
          <Compass className="h-5 w-5 text-[var(--accent-primary)]" />
          <h3 className="text-lg font-bold">1. Lộ Trình Tăng Cấp T1 → T4</h3>
        </div>

        <div className="space-y-4">
          {ROADMAP_PHASES.map((phase) => (
            <article
              key={phase.tier}
              id={phase.tier.toLowerCase()}
              className="sxs-card scroll-mt-24 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <TierBadge tier={phase.tier} />
                <h4 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                  {phase.titleVi}
                </h4>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-secondary)]">
                  {phase.levelRange} • {phase.dayRange}
                </span>
                <span className="text-xs text-[var(--text-muted)]">
                  {phase.regionVi} ({phase.regionEn})
                </span>
              </div>

              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {phase.summary}
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Ưu tiên hành động
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {phase.topPriorities.map((p) => (
                      <li key={p}>• {p}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase text-red-700 dark:text-red-300">
                      <AlertTriangle className="h-4 w-4" /> Sai lầm cần tránh
                    </div>
                    <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {phase.criticalMistakes.map((m) => (
                        <li key={m}>• {m}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-500/30 bg-[var(--accent-primary-soft)] p-3.5 text-xs text-[var(--text-primary)]">
                    <strong className="text-[var(--accent-primary)]">Điều kiện mở khóa:</strong>{" "}
                    {phase.unlockConditions.join(" • ")}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* LC Benchmarks & 3 Stages */}
      <section id="lc-benchmarks" className="scroll-mt-24 space-y-5">
        <div className="sxs-card p-5 sm:p-6">
          <h3 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
            Biểu Đồ Ngưỡng Lực Chiến Chuẩn (T2 → Aqualis T3)
          </h3>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)]">
            <Lightbulb className="h-4 w-4 shrink-0" />
            Mẹo vượt ải chênh lệch 20–25% LC: Kết hợp Tượng tăng sức mạnh + Thức ăn + thử lại 4–5 lần.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2.5 pr-4">Mốc Thời Gian</th>
                  <th className="py-2.5 pr-4">Cấp Độ</th>
                  <th className="py-2.5 pr-4">Ngưỡng LC Chuẩn</th>
                  <th className="py-2.5">Ghi Chú Chiến Thuật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {LC_BENCHMARKS.map((b) => (
                  <tr key={b.dayLabel} className="hover:bg-[var(--bg-elevated)]/60">
                    <td className="py-2.5 pr-4 font-semibold text-[var(--text-primary)]">
                      {b.dayLabel}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[var(--accent-secondary)]">
                      Lv {b.minLevel}+
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-bold text-[var(--accent-primary)]">
                      {b.targetLcLabel}
                    </td>
                    <td className="py-2.5 text-[var(--text-secondary)]">{b.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3 Stages T2 -> T3 */}
        <div className="grid gap-4 lg:grid-cols-3">
          {T2_T3_STAGES.map((stage) => (
            <div key={stage.id} className="sxs-card flex flex-col justify-between p-5">
              <div>
                <div className="font-mono text-xs font-semibold text-[var(--accent-secondary)]">
                  {stage.dayRange}
                </div>
                <h4 className="mt-1 text-base font-bold text-[var(--accent-primary)]">
                  {stage.title}
                </h4>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">{stage.goal}</p>
                <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {stage.actions.map((a) => (
                    <li key={a}>✓ {a}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-800 dark:text-red-200">
                <strong>Tránh:</strong> {stage.avoid.join(" ")}
              </div>
            </div>
          ))}
        </div>

        {/* Daily Checklist & Secret Realm Ladders */}
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="sxs-card p-5">
            <h4 className="text-base font-bold text-[var(--text-primary)]">
              6 Đầu Việc Bắt Buộc Hằng Ngày
            </h4>
            <ol className="mt-3 space-y-2.5">
              {DAILY_CHECKLIST_ITEMS.map((item, idx) => (
                <li key={item.id} className="sxs-surface-soft p-3 text-xs">
                  <div className="font-bold text-[var(--text-primary)]">
                    {idx + 1}. {item.title}
                  </div>
                  <p className="mt-0.5 text-[var(--text-secondary)]">{item.detail}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="sxs-card p-5">
            <h4 className="text-base font-bold text-[var(--text-primary)]">
              Thang Mua Lượt Bí Cảnh Hằng Ngày (Kim Cương)
            </h4>
            <div className="mt-3 space-y-3">
              {SECRET_REALM_LADDERS.map((l) => (
                <div key={l.budget} className="sxs-surface-soft p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {l.label}
                    </span>
                    <span className="rounded-md bg-[var(--accent-primary-soft)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--accent-primary)]">
                      {l.pattern}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{l.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B: MECHANICS & ROI (#mechanics / #damage-pipeline) */}
      <section id="mechanics" className="scroll-mt-24 space-y-6">
        <div id="damage-pipeline" className="flex scroll-mt-24 items-center gap-2 text-[var(--text-primary)]">
          <BarChart3 className="h-5 w-5 text-[var(--accent-primary)]" />
          <h3 className="text-lg font-bold">
            2. Bốn Tầng Sát Thương (Damage Pipeline), SPD &amp; ROI Gói Nạp
          </h3>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {DAMAGE_LAYERS.map((layer) => (
            <div key={layer.layer} className="sxs-card p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] font-mono text-xs font-bold text-[var(--accent-primary)]">
                  0{layer.layer}
                </span>
                <div>
                  <h4 className="text-sm font-bold text-[var(--text-primary)]">
                    {layer.title}
                  </h4>
                  <div className="text-[11px] font-medium text-[var(--accent-secondary)]">
                    {layer.subtitle}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {layer.mechanism}
              </p>
              <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                <strong>Quy tắc thực chiến:</strong> {layer.rule}
              </div>
            </div>
          ))}
        </div>

        {/* SPD vs CT */}
        <div id="spd-table" className="sxs-card scroll-mt-24 p-5 sm:p-6">
          <h4 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
            Thực Nghiệm Tốc Độ (SPD) &amp; Lượt Hành Động (CT / 50 Hiệp)
          </h4>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <th className="py-2 pr-3">Mốc SPD</th>
                    <th className="py-2 pr-3">Tổng Lượt CT / 50 hiệp</th>
                    <th className="py-2">Mức Tăng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {SPD_BENCHMARKS.map((row) => (
                    <tr key={row.spd}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-[var(--accent-primary)]">
                        {row.spd.toLocaleString("vi-VN")} SPD
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[var(--accent-secondary)]">
                        {row.ctPer50Turns} lượt CT
                      </td>
                      <td className="py-2.5 font-semibold text-emerald-700 dark:text-emerald-300">
                        {row.deltaLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2.5">
              {SPD_RATIO_RULES.map((r) => (
                <div key={r.range} className="sxs-surface-soft p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[var(--accent-primary)]">
                      {r.range}
                    </span>
                    <span className="font-semibold text-[var(--accent-secondary)]">
                      {r.label}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)]">
                    {r.impact} — {r.advice}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ROI Packs */}
        <div id="roi-packs" className="sxs-card scroll-mt-24 p-5 sm:p-6">
          <h4 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
            Top 5 Gói Nạp Hiệu Quả Nhất (ROI Score)
          </h4>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 pr-3">Hạng</th>
                  <th className="py-2 pr-3">Tên Gói Nạp</th>
                  <th className="py-2 pr-3">Giá Tham Chiếu</th>
                  <th className="py-2 pr-3">ROI</th>
                  <th className="py-2">Giá Trị Thực &amp; Tác Động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {ROI_PACKS.map((p) => (
                  <tr key={p.rank} className="hover:bg-[var(--bg-elevated)]/60">
                    <td className="py-3 pr-3 font-mono font-bold text-[var(--accent-primary)]">
                      #{p.rank}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {p.nameVi}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {p.nameEn}
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs text-[var(--accent-secondary)]">
                      {p.priceRef}
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {p.roiScore}/100
                    </td>
                    <td className="py-3 text-xs text-[var(--text-secondary)]">
                      {p.impact}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 rounded-xl border border-amber-500/30 bg-[var(--accent-primary-soft)] p-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
              <AlertTriangle className="h-4 w-4" /> Gói cần tránh &amp; Quy tắc VIP
            </div>
            <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
              {AVOID_PACKS_AND_VIP.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Skin Evaluations */}
        <div className="sxs-card border-red-500/30 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300">
            <ShieldAlert className="h-5 w-5" />
            <h4 className="text-base font-bold sm:text-lg">
              Kết Luận Về Ngoại Trang (Skin / Ảo Trang)
            </h4>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {SKIN_EVALUATIONS.map((skin) => (
              <div key={skin.name} className="sxs-surface-soft p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">
                    ROI {skin.roiScore}/100
                  </span>
                  <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--text-primary)]">
                    {skin.verdict}
                  </span>
                </div>
                <h5 className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                  {skin.name}
                </h5>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {skin.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
