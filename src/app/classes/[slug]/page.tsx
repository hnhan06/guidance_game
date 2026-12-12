import Link from "next/link";
import { notFound } from "next/navigation";
import { CLASS_BRANCHES } from "@/database/classes";
import { ElementBadge } from "@/frontend/components/ui/Badges";
import { ClassTierBuildExplorer } from "@/frontend/components/classes/ClassTierBuildExplorer";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";

export function generateStaticParams() {
  return CLASS_BRANCHES.map((c) => ({ slug: c.slug }));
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
      <Link
        href="/classes"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách 4 nhánh nghề
      </Link>

      <header className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-6">
        <div className="flex flex-wrap items-center gap-2">
          <ElementBadge element={branch.element} />
          <span className="rounded-md bg-[#0b0f19] px-2.5 py-0.5 text-xs text-slate-300">
            Gốc {branch.rootNameVi} ({branch.rootNameEn})
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-amber-300 sm:text-3xl">{branch.nameVi}</h1>
        <p className="font-mono text-xs text-sky-300 sm:text-sm">{branch.nameEn} — {branch.roleVi}</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">{branch.summary}</p>
      </header>

      {/* Interactive Tier Selector -> Veteran Skill Combos + 5 Gear Slots */}
      <ClassTierBuildExplorer branch={branch} />

      {/* Substats & Relics & Fantomons */}
      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-100">1. Dòng Nền &amp; Thứ Tự Ưu Tiên Chỉ Số</h2>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-100">
            <strong>Dòng phụ chính (ngay dưới chỉ số chính):</strong> {branch.primarySubstat}
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400">Thứ tự ưu tiên 4 dòng phụ:</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {branch.substatPriority.map((stat, idx) => (
                <span
                  key={stat}
                  className="rounded-lg border border-[#2b364d] bg-[#0e1422] px-2.5 py-1 text-xs font-medium text-slate-200"
                >
                  <span className="font-mono text-amber-400">#{idx + 1}</span> {stat}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3 text-xs text-sky-200">
            <strong>Ngưỡng kiểm tra thực chiến:</strong> {branch.keyStatCheckLabel} → {branch.keyStatTarget}
          </div>
        </div>

        <div className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-100">2. Cổ Vật &amp; Ảo Thú (Fantomon)</h2>
          <div className="space-y-2 text-xs text-slate-300">
            <div className="rounded-xl border border-[#25314d] bg-[#0e1422] p-3">
              <strong className="text-amber-300">Hệ Cổ Vật:</strong> {branch.relicFocus}
              <div className="mt-1 text-sky-300">Rương Mythic chọn: <strong>{branch.mythicRelicPick}</strong></div>
            </div>
            <div className="rounded-xl border border-[#25314d] bg-[#0e1422] p-3">
              <strong className="text-emerald-300">Ảo Thú đầu game (T2):</strong> {branch.fantomonEarly.join(" • ")}
            </div>
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-3">
              <strong className="text-red-300">Mục tiêu dài hạn (60–120 Tinh Thể):</strong> {branch.fantomonEndgame}
            </div>
          </div>
        </div>
      </section>

      {/* Boss Skill Swap Tips */}
      <section className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-100">3. Mẹo Đổi Kỹ Năng &amp; Thực Chiến Đánh Boss</h2>
          <Link
            href="/tools?tab=power-audit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
          >
            <Sparkles className="h-3.5 w-3.5" /> Kiểm tra tài khoản {branch.slug}
          </Link>
        </div>
        <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
          {branch.bossSkillTips.map((tip) => (
            <li key={tip} className="flex items-start gap-2 rounded-xl border border-[#25314d] bg-[#0e1422] p-3 text-xs leading-relaxed">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
