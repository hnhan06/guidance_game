import Link from "next/link";
import { CalendarClock, Gift, User } from "lucide-react";
import { GIFT_CODES } from "@/database/codes";
import { getVnServerStatus } from "@/database/roadmap";
import { AssistantDashboard } from "@/frontend/components/home/AssistantDashboard";
import { HeroSearchTrigger } from "@/frontend/components/home/HeroSearchTrigger";

export default function HomePage() {
  const vnStatus = getVnServerStatus();
  const activeCodes = GIFT_CODES.filter((c) => c.status === "active").slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Compact Assistant Header */}
      <header className="sxs-bento p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-gold)]/45 bg-[var(--accent-gold-soft)] px-3 py-0.5 font-mono text-xs font-bold text-[var(--accent-primary)]">
                <CalendarClock className="h-3.5 w-3.5" />
                Ngày {vnStatus.serverDay} • {vnStatus.seasonLabelVi}
              </span>
              <Link
                href="/agent"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)] px-3 py-0.5 text-xs font-bold text-[var(--accent-primary)] hover:underline"
              >
                <User className="h-3 w-3" />
                Cá Nhân
              </Link>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Trợ Lý Sword <span className="text-[var(--accent-primary)]">x</span> Staff
            </h1>
            <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
              Theo dõi nhắc việc hằng ngày, ưu tiên nâng lực chiến và tra cứu nhanh.
            </p>
          </div>

          <div className="w-full max-w-md">
            <HeroSearchTrigger />
          </div>
        </div>

        {/* Compact Active Giftcodes */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
          <Link
            href="/database?cat=codes"
            className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:underline dark:text-emerald-300"
          >
            <Gift className="h-3.5 w-3.5" />
            Giftcode đang hoạt động:
          </Link>
          {activeCodes.map((c) => (
            <Link
              key={c.id}
              href="/database?cat=codes"
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
            >
              {c.code}
            </Link>
          ))}
        </div>
      </header>

      <AssistantDashboard />
    </div>
  );
}
