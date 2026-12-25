import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarClock,
  Crown,
  Gift,
  MessageSquareText,
  Sparkles,
  Star,
  Swords,
  Trophy,
} from "lucide-react";
import { GIFT_CODES } from "@/database/codes";
import { getVnServerStatus } from "@/database/roadmap";
import { SEED_TOP_SERVER_PROFILES } from "@/database/top-server-seed";
import { HeroSearchTrigger } from "@/frontend/components/home/HeroSearchTrigger";
import { HomeStageSelector } from "@/frontend/components/home/HomeStageSelector";
import { RpgItemFrame } from "@/frontend/components/ui/Badges";

const QUICK_JUMP_CHIPS = [
  { label: "Kỹ năng (342)", href: "/database?cat=skills" },
  { label: "Cổ vật (261)", href: "/database?cat=relics" },
  { label: "Thánh Thú & Quái (108)", href: "/database?cat=monsters" },
  { label: "Món ăn (97)", href: "/database?cat=food" },
  { label: "Giftcode", href: "/database?cat=codes" },
] as const;

const ENCYCLOPEDIA_TILES = [
  {
    href: "/classes",
    category: "equipment" as const,
    rarity: "UR" as const,
    title: "Hệ phái & Cây nghề T1–T4",
    desc: "Vệ Binh, Kẻ Chinh Phục, Kẻ Hủy Diệt, Kẻ Thống Trị + combo Boss/Map/PvP.",
  },
  {
    href: "/database?cat=skills",
    category: "skills" as const,
    rarity: "SSR" as const,
    title: "342 Kỹ Thuật & Bí Thuật",
    desc: "Hồi chiêu, số hit, tầm đánh và thứ tự ưu tiên vé quay Ước Nguyện / Khế Ước Sao.",
  },
  {
    href: "/database?cat=relics",
    category: "relics" as const,
    rarity: "MR" as const,
    title: "261 Cổ Vật & 20 Ô Trưng Bày",
    desc: "Quy tắc +20% ô trưng bày, 100% cộng ngầm và hệ số sao 0★→6★.",
  },
  {
    href: "/database?cat=monsters",
    category: "monsters" as const,
    rarity: "LR" as const,
    title: "3 Thánh Thú & 105 Quái",
    desc: "Griffin, Flamoenix, Yamata no Orochi — hitbox, vòng khắc hệ & BaseMastery.",
  },
] as const;

export default function HomePage() {
  const vnStatus = getVnServerStatus();
  const activeCodes = GIFT_CODES.filter((c) => c.status === "active").slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Royal Cobalt Fantasy Hero */}
      <section className="sxs-hero relative overflow-hidden p-6 sm:p-9">
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3.5 py-1 text-xs font-bold tracking-wide text-[#f0cf73]">
            <Sparkles className="h-3.5 w-3.5" />
            GAME WIKI &amp; ML OPTIMIZER • FUNTAP VN
          </div>

          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Sword <span className="text-[#f0cf73]">x</span> Staff Wiki
          </h1>

          <p className="text-sm leading-relaxed text-white/90 sm:text-base">
            Bách khoa toàn thư <strong>870+ mục</strong> chuẩn thuật ngữ Funtap VN kết hợp{" "}
            <strong className="text-[#f0cf73]">Tối Ưu Sức Mạnh ML</strong> — đo độ nhạy{" "}
            <code className="rounded bg-white/15 px-1.5 py-0.5 text-xs">ATK vs Tinh Thông</code>{" "}
            trước từng Thánh Thú và định vị bản thân với Top Server qua Radar 6 trục.
          </p>

          <HeroSearchTrigger />

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-white/75">Tìm nhanh:</span>
            {QUICK_JUMP_CHIPS.map((chip) => (
              <Link
                key={chip.href}
                href={chip.href}
                className="rounded-full border border-white/25 bg-white/12 px-3 py-1 font-semibold text-white transition hover:bg-white/22"
              >
                {chip.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Asymmetric Bento Grid */}
      <section className="grid gap-5 lg:grid-cols-12">
        {/* Left Spotlight CTA: ML Power Optimizer */}
        <div className="sxs-bento-cta flex flex-col justify-between p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#f0cf73]">
              <Bot className="h-3.5 w-3.5" />
              Vũ Khí Độc Quyền • Tabular ML
            </div>
            <h2 className="text-2xl font-extrabold leading-snug text-white">
              Tối Ưu Sức Mạnh ML
            </h2>
            <p className="text-sm leading-relaxed text-white/90">
              Tính đạo hàm sát thương thực trước Griffin, Flamoenix, Orochi; phát hiện{" "}
              <strong>Lực Chiến Ảo</strong> bằng hồi quy Ridge và đọ <strong>1-vs-1</strong> trực
              tiếp với {SEED_TOP_SERVER_PROFILES.length}+ hồ sơ Top Server.
            </p>
            <ul className="space-y-1.5 text-xs text-white/90">
              <li>• Đánh giá điểm gãy ATK vs Tinh Thông theo từng Boss</li>
              <li>• Radar 6 trục &amp; phân vị Top 1% / 5% / 15% cùng hệ phái</li>
              <li>• Chọn 4 Kỹ Thuật + 4 Bí Thuật + Fantomon &amp; Chia sẻ Link</li>
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/agent"
              className="inline-flex items-center gap-2 rounded-full bg-[#f0cf73] px-5 py-2.5 text-sm font-extrabold text-[#10213f] shadow-md transition hover:brightness-105"
            >
              <Trophy className="h-4 w-4" />
              Chạy Tối Ưu ML Ngay
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/qa"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/12 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <MessageSquareText className="h-4 w-4" />
              Hỏi Đáp AI
            </Link>
          </div>
        </div>

        {/* Right Bento Column */}
        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
          {/* Live VN Server Status Card */}
          <div className="sxs-bento p-5 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                <CalendarClock className="h-4 w-4" />
                Trạng thái Server VN Hôm Nay
              </div>
              <span className="rounded-full border border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] px-3 py-0.5 font-mono text-xs font-bold text-[var(--accent-primary)] tabular-nums">
                Ngày {vnStatus.serverDay} • {vnStatus.seasonLabelVi}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {vnStatus.currentPhaseSummaryVi}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {vnStatus.milestones.slice(0, 2).map((m) => (
                <div
                  key={m.level}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs"
                >
                  <div className="font-bold text-[var(--text-primary)]">{m.titleVi}</div>
                  <div className="mt-0.5 text-[var(--text-secondary)] line-clamp-2">
                    {m.detailVi}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Primostar Quick Card */}
          <Link
            href="/agent?tab=primostar"
            className="sxs-card group flex flex-col justify-between p-5 transition hover:border-[var(--accent-primary)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                  <Star className="h-4 w-4 text-[var(--accent-gold)]" />
                  Mùa 1 → Mùa 2
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
              </div>
              <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                Tính Sao Nguyên Thủy
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Mốc 88 / 104 / 128 / 176 / 200 sao, cảnh báo tỷ giá S1 (100đ) vs S2 (27đ) &amp;
                chia Thể Lực đào Cát / Sắt.
              </p>
            </div>
          </Link>

          {/* Active Giftcodes Strip Card */}
          <Link
            href="/database?cat=codes"
            className="sxs-card group flex flex-col justify-between p-5 transition hover:border-[var(--accent-primary)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <Gift className="h-4 w-4" />
                  {activeCodes.length}+ Giftcode Đang Sống
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]" />
              </div>
              <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                Kho Giftcode Funtap VN
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeCodes.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--accent-primary)]"
                  >
                    {c.code}
                  </span>
                ))}
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* 4-Column RPG Encyclopedia Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Bách Khoa Toàn Thư 870+ Mục
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Chuẩn hóa dữ liệu Funtap VN, phân loại phẩm chất N → LR &amp; vòng khắc hệ.
            </p>
          </div>
          <Link
            href="/database"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-primary)] hover:underline"
          >
            Mở toàn bộ Bách khoa <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ENCYCLOPEDIA_TILES.map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className="sxs-card group flex items-start gap-3.5 p-4 transition hover:border-[var(--accent-primary)]"
            >
              <RpgItemFrame rarity={tile.rarity} category={tile.category} size="md" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                  {tile.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {tile.desc}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Interactive T1-T4 Roadmap Selector */}
      <HomeStageSelector />

      {/* Compact Secondary Quick Links */}
      <section className="grid gap-4 sm:grid-cols-3">
        <Link
          href="/database?cat=fantomons"
          className="sxs-card flex items-center gap-3 p-4 transition hover:border-[var(--accent-primary)]"
        >
          <Crown className="h-5 w-5 shrink-0 text-[var(--accent-gold)]" />
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">18 Fantomon (4 UR)</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Nyxarchon, Pandarial, Thực Thể Hóa Lv 108
            </div>
          </div>
        </Link>
        <Link
          href="/database?cat=gems"
          className="sxs-card flex items-center gap-3 p-4 transition hover:border-[var(--accent-primary)]"
        >
          <BookOpen className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">8 Ngọc R1–R15 &amp; Trang Bị</div>
            <div className="text-xs text-[var(--text-secondary)]">
              2 Đỏ Đền + 3 Vàng Gác, mốc lỗ +1/+130/+160/+190
            </div>
          </div>
        </Link>
        <Link
          href="/database?cat=food"
          className="sxs-card flex items-center gap-3 p-4 transition hover:border-[var(--accent-primary)]"
        >
          <Swords className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">97 Món Ăn &amp; 32 Đồng Hành</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Quy tắc ăn 10 lần đầu 100% &amp; mốc +21% Tốc Độ
            </div>
          </div>
        </Link>
      </section>
    </div>
  );
}
