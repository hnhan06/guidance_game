import Link from "next/link";
import { ArrowRight, Sparkles, Swords, ShieldCheck } from "lucide-react";
import { CLASS_BRANCHES } from "@/database/classes";
import { ElementBadge, RpgItemFrame, TierBadge } from "@/frontend/components/ui/Badges";

export const metadata = {
  title: "Hệ Phái & Cây Nghề T1–T4 | Sword x Staff Wiki",
  description:
    "Tổng quan 4 nhánh nghề Sword x Staff (Kỵ Sĩ → Vệ Binh, Đấu Sĩ → Kẻ Chinh Phục, Thuật Sĩ → Kẻ Hủy Diệt, Hiền Triết → Kẻ Thống Trị): lộ trình T1–T4, gợi ý T5, combo Boss/Map/PvP & thứ tự quay vé.",
};

export default function ClassesHubPage() {
  return (
    <div className="space-y-6">
      <header className="sxs-bento p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
          <Swords className="h-3.5 w-3.5" />
          4 Nhánh Nghề Chính • Bậc 1 → Bậc 4 (Mùa 2 Lv 106)
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
          Hệ Phái &amp; Cây Chuyển Chức Sword x Staff
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
          Người chơi khởi đầu từ <strong>Chiến Binh</strong> hoặc <strong>Pháp Sư</strong>, đạt{" "}
          <strong>Lv 100</strong> mở khóa chuyển hệ ít hao hụt, và <strong>Lv 106 (Mùa 2)</strong>{" "}
          thăng tiến Bậc 4. Chọn một nhánh để xem chi tiết combo 4 Kỹ Thuật + 4 Bí Thuật theo từng
          kịch bản Đánh Boss / Dọn map / PvP 1v1.
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-2">
        {CLASS_BRANCHES.map((branch) => (
          <Link
            key={branch.slug}
            href={`/classes/${branch.slug}`}
            className="sxs-card group flex flex-col justify-between p-5 transition hover:border-[var(--accent-primary)] sm:p-6"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ElementBadge element={branch.element} />
                  <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                    Gốc {branch.rootNameVi}
                  </span>
                </div>
                <span className="text-xs font-bold text-[var(--accent-primary)]">
                  F2P {branch.f2pFriendly}/5 • Tân thủ {branch.newbieFriendly}/5
                </span>
              </div>

              <div className="flex items-start gap-3">
                <RpgItemFrame
                  rarity="UR"
                  element={branch.element}
                  slug={branch.slug}
                  size="lg"
                  label={branch.nameVi}
                />
                <div>
                  <h2 className="text-lg font-extrabold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                    {branch.nameVi}
                  </h2>
                  <p className="font-mono text-xs text-[var(--text-secondary)]">
                    {branch.nameEn} • {branch.roleVi}
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {branch.summary}
              </p>

              {/* T1 -> T4 Progression Strip */}
              <div className="grid grid-cols-4 gap-2">
                {branch.evolution.map((step) => (
                  <div
                    key={step.tier}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-2 text-center"
                  >
                    <TierBadge tier={step.tier} />
                    <div className="mt-1 truncate text-[11px] font-bold text-[var(--text-primary)]">
                      {step.nameVi}
                    </div>
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">
                      Lv {step.unlockLevel}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {branch.keyStatCheckLabel}: {branch.keyStatTarget}
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[var(--accent-primary)]">
                Xem Build <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </section>

      <section className="sxs-surface-soft flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
        <div className="flex items-center gap-2 text-[var(--text-secondary)]">
          <Sparkles className="h-4 w-4 text-[var(--accent-gold)]" />
          <span>
            <strong>Dự kiến Bậc 5 (T5):</strong> Đang cập nhật từ bản gốc (hồ sơ Đồng Hành Reina
            đã hé lộ nhánh T5 Đấu Sĩ: <strong>Kẻ Tàn Phá</strong>).
          </span>
        </div>
        <Link href="/agent" className="font-bold text-[var(--accent-primary)] hover:underline">
          Đo độ khớp Combo của bạn trên ML Optimizer →
        </Link>
      </section>
    </div>
  );
}
