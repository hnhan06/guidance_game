import Link from "next/link";
import { notFound } from "next/navigation";
import { CLASS_BRANCHES } from "@/database/classes";
import { ElementBadge, TierBadge } from "@/frontend/components/ui/Badges";
import { ClassTierBuildExplorer } from "@/frontend/components/classes/ClassTierBuildExplorer";
import { ArrowLeft, CheckCircle2, Flame, Sparkles } from "lucide-react";

export function generateStaticParams() {
  return CLASS_BRANCHES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const branch = CLASS_BRANCHES.find((c) => c.slug === slug);
  if (!branch) return { title: "Không tìm thấy hệ phái" };
  return {
    title: `${branch.nameVi} — Build T1–T4 | Sword x Staff Wiki`,
    description: branch.summary,
  };
}

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const branch = CLASS_BRANCHES.find((c) => c.slug === slug);
  if (!branch) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link
          href="/classes"
          className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại 4 nhánh nghề
        </Link>
        <div className="text-[var(--text-muted)]">
          Hệ phái / <strong className="text-[var(--text-primary)]">{branch.nameVi}</strong>
        </div>
      </div>

      <header className="sxs-bento p-6">
        <div className="flex flex-wrap items-center gap-2">
          <ElementBadge element={branch.element} />
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
            Gốc {branch.rootNameVi} ({branch.rootNameEn})
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          {branch.nameVi}
        </h1>
        <p className="font-mono text-xs font-semibold text-[var(--accent-primary)] sm:text-sm">
          {branch.nameEn} — {branch.roleVi}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          {branch.summary}
        </p>
      </header>

      {/* 2-Column Main + Sticky Quick-Ref Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-8">
          <ClassTierBuildExplorer branch={branch} />

          {/* Boss Skill Swap Tips */}
          <section className="sxs-card p-5">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Mẹo Đổi Chiêu &amp; Thực Chiến Đánh Boss / PvP
            </h2>
            <ul className="mt-3 space-y-2.5">
              {branch.bossSkillTips.map((tip) => (
                <li
                  key={tip}
                  className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Sticky Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <div className="sxs-card space-y-3 p-5">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
              Cây Nghề ({branch.rootNameVi})
            </h2>
            <div className="space-y-2">
              {branch.evolution.map((step) => (
                <div
                  key={step.tier}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <TierBadge tier={step.tier} />
                    <span className="font-bold text-[var(--text-primary)]">{step.nameVi}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    Lv {step.unlockLevel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="sxs-card space-y-3 p-5 text-xs">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
              Chỉ Số &amp; Đổi Đồ Thánh Thú
            </h2>
            <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] p-3 text-[var(--text-primary)]">
              <strong>Dòng phụ chính:</strong> {branch.primarySubstat}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {branch.substatPriority.map((stat, idx) => (
                <span
                  key={stat}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-1 font-medium text-[var(--text-primary)]"
                >
                  <span className="font-mono font-bold text-[var(--accent-primary)]">
                    #{idx + 1}
                  </span>{" "}
                  {stat}
                </span>
              ))}
            </div>
            <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3 text-[var(--text-primary)]">
              <strong>Ngưỡng chuẩn:</strong> {branch.keyStatCheckLabel} → {branch.keyStatTarget}
            </div>
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-[var(--text-secondary)]">
              <div className="mb-1 flex items-center gap-1 font-bold text-amber-700 dark:text-amber-300">
                <Flame className="h-3.5 w-3.5" /> Lưu ý Thánh Thú Bậc Cao
              </div>
              Khi đánh <strong>Flamoenix Anh Hùng III (Base 34K)</strong> hoặc{" "}
              <strong>Orochi Anh Hùng III (51K) / Siêu Phàm (110K)</strong>, hãy chuyển từ Tinh
              Thông sang <strong>ATK %</strong>.
            </div>
          </div>

          <div className="sxs-card space-y-2.5 p-5 text-xs text-[var(--text-secondary)]">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
              Cổ Vật &amp; Fantomon
            </h2>
            <div>
              <strong className="text-[var(--text-primary)]">Cổ Vật:</strong> {branch.relicFocus}
            </div>
            <div>
              <strong className="text-[var(--text-primary)]">Rương UR:</strong>{" "}
              {branch.mythicRelicPick}
            </div>
            <div>
              <strong className="text-[var(--text-primary)]">Đầu game:</strong>{" "}
              {branch.fantomonEarly.join(" • ")}
            </div>
            <div>
              <strong className="text-[var(--text-primary)]">Endgame:</strong>{" "}
              {branch.fantomonEndgame}
            </div>
            <Link
              href="/agent"
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#1e4fa8] to-[#4a90e2] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f0cf73]" />
              Tối Ưu Build {branch.slug} bằng ML
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
