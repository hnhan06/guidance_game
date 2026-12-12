import Link from "next/link";
import { CLASS_BRANCHES } from "@/database/classes";
import { ElementBadge, TierBadge } from "@/frontend/components/ui/Badges";
import { ArrowRight } from "lucide-react";

export default function ClassesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
          Cây Chuyển Chức <span className="text-amber-400">T1 → T4</span> &amp; Build Đánh Boss
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Hai gốc Chiến Binh (Kiếm) &amp; Pháp Sư (Trượng) rẽ thành 4 nhánh chủ lực. Bấm vào từng nhánh để xem chi tiết Dòng Nền, Cổ Vật, Ảo Thú và mẹo đổi kỹ năng đánh Boss.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {CLASS_BRANCHES.map((branch) => (
          <Link
            key={branch.slug}
            href={`/classes/${branch.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 transition hover:border-amber-400/50 hover:bg-[#172035]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Gốc {branch.rootNameVi} ({branch.rootNameEn})
                </span>
                <ElementBadge element={branch.element} />
              </div>

              <h2 className="mt-2 text-lg font-bold text-slate-100 group-hover:text-amber-300">
                {branch.nameVi}
              </h2>
              <div className="font-mono text-xs text-sky-300">{branch.nameEn}</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{branch.summary}</p>

              {/* T1-T4 Evolution Strip */}
              <div className="mt-4 grid grid-cols-4 gap-1.5">
                {branch.evolution.map((step) => (
                  <div
                    key={step.tier}
                    className="rounded-lg border border-[#25314d] bg-[#0e1422] p-2 text-center"
                  >
                    <TierBadge tier={step.tier} />
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-200">
                      {step.nameVi}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">Lv {step.unlockLevel}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#25314d] pt-3 text-xs">
              <span className="text-slate-400">
                Tân thủ: <strong className="text-amber-300">{branch.newbieFriendly}/5</strong> • F2P:{" "}
                <strong className="text-emerald-300">{branch.f2pFriendly}/5</strong>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                Xem Build chi tiết <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
