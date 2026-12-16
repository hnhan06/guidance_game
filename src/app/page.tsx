import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Crown,
  Gift,
  MessageSquareText,
  Sparkles,
  Swords,
} from "lucide-react";
import { HomeStageSelector } from "@/frontend/components/home/HomeStageSelector";

const QUICK_CARDS = [
  {
    href: "/database?tab=items",
    icon: BookOpen,
    title: "Ảo Thú, Cổ Vật & Sự Kiện",
    desc: "Tra cứu nhanh Nyxarchon, Pandarial, Tượng Thần May Mắn, Đá Nguyên Thủy, mốc Đồng Hành & Bí Bảo 5 tầng.",
    badge: "Database",
  },
  {
    href: "/database?tab=tier-list",
    icon: Crown,
    title: "Tier List Tổng Hợp S / A / B",
    desc: "Xếp hạng Ảo Thú, 4 nhánh Nghề (T1–T4 / F2P) và Bảo Vật Thần Thoại đáng đầu tư xuyên mùa.",
    badge: "Meta",
  },
  {
    href: "/database?tab=codes",
    icon: Gift,
    title: "Kho Giftcode & Đánh Dấu Đã Dùng",
    desc: "Sao chép mã 1 chạm, phân loại mã còn hạn/hết hạn, tự lưu danh sách đã nhập & hướng dẫn đổi quà.",
    badge: "Quà tặng",
  },
  {
    href: "/database?tab=combos",
    icon: Swords,
    title: "Combo Skill & Cây Nghề T1–T4",
    desc: "Chọn Nghề → Chọn Bậc T1–T4 để xem bộ 4 Chiến Kỹ + 4 Bí Thuật kỳ cựu và 5 ô trang bị chuẩn.",
    badge: "Build",
  },
  {
    href: "/qa",
    icon: MessageSquareText,
    title: "Trợ Lý Q&A Tự Động (ML Offline)",
    desc: "Hỏi đáp trực tiếp mọi cơ chế, combo, trang bị và mẹo vượt ải với dẫn nguồn Wiki chuẩn xác.",
    badge: "ML Q&A",
  },
  {
    href: "/agent",
    icon: Bot,
    title: "AI Agent Chẩn Đoán Tài Khoản",
    desc: "Kiểm tra Lực Chiến thực, chỉ số Boss, theo dõi tiến độ theo ngày & gợi ý hành động ưu tiên nhất.",
    badge: "Agent",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      {/* Hero (Server-rendered, Light-first + Dark-compatible) */}
      <section className="sxs-card relative overflow-hidden p-6 sm:p-8">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
            <Sparkles className="h-3.5 w-3.5" />
            Wiki Thực Chiến T1 → T4 • Song Ngữ Việt–Anh
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Cẩm Nang <span className="text-[var(--accent-primary)]">Sword x Staff</span> &amp;{" "}
            <span className="text-[var(--accent-secondary)]">Trợ Lý Sát Thương Thực</span>
          </h1>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Tra cứu tập trung Ảo Thú, Bảo Vật, Tier List, Giftcode, Combo Kỹ Năng T1–T4 và 5 Ô Trang Bị.
            Dùng ngay <strong className="text-[var(--text-primary)]">Q&amp;A Tự Động</strong> hoặc{" "}
            <strong className="text-[var(--accent-primary)]">AI Agent Chẩn Đoán</strong> để biết chính xác
            cấp độ &amp; lực chiến hiện tại nên cày gì, giữ gì.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/agent"
              className="sxs-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm transition hover:opacity-90"
            >
              <Bot className="h-4 w-4" />
              Mở AI Agent Chẩn Đoán
            </Link>
            <Link
              href="/database?tab=items"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              Khám phá Thư Viện Wiki
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/qa"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent-secondary)] hover:text-[var(--accent-secondary)]"
            >
              <MessageSquareText className="h-4 w-4" />
              Hỏi Nhanh Q&amp;A
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Stage Selector (Client Island) */}
      <HomeStageSelector />

      {/* 6 Quick-Access Wiki Hub Cards (Server-rendered) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Truy Cập Nhanh Các Chuyên Mục
          </h2>
          <Link
            href="/database?tab=guides"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Xem Lộ Trình &amp; 4 Tầng Sát Thương <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="sxs-card group flex flex-col justify-between p-5 transition hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-elevated)]/50"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="mt-3.5 text-base font-bold text-[var(--text-primary)] transition group-hover:text-[var(--accent-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {card.desc}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-secondary)] group-hover:text-[var(--accent-primary)]">
                  Mở chuyên mục <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
