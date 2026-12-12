import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  HelpCircle,
  Sparkles,
  Swords,
} from "lucide-react";
import { HomeStageSelector } from "@/frontend/components/home/HomeStageSelector";

const QUICK_CARDS = [
  {
    href: "/tools?tab=power-audit",
    icon: Sparkles,
    title: "Kiểm Tra Sức Mạnh & AI",
    desc: "Điền Cấp, LC, thuộc tính & ảnh đồ thừa → biết ngay cách tăng ST Boss thực, lịch Gacha & đồ nào Dùng / Để dành.",
    accent: "text-amber-400",
  },
  {
    href: "/roadmap",
    icon: Compass,
    title: "Lộ Trình Tăng Cấp T1–T4",
    desc: "Biểu đồ ngưỡng LC Aqualis, 3 chặng T2→T3, 6 đầu việc hằng ngày & thang mua Bí Cảnh.",
    accent: "text-sky-400",
  },
  {
    href: "/classes",
    icon: Swords,
    title: "Cây Nghề & Combo Kỳ Cựu",
    desc: "Chọn Nghề → Chọn Tier T1–T4 để xem bộ combo 4 Chiến Kỹ + 4 Bí Thuật thực chiến & 5 ô trang bị chuẩn.",
    accent: "text-purple-400",
  },
  {
    href: "/database",
    icon: BookOpen,
    title: "Database Ảo Thú & Cổ Vật",
    desc: "Lọc nhanh Nyxarchon, Pandarial, Tượng Thần May Mắn, Đá Nguyên Thủy, Bí Bảo 5 tầng & Kèo Molly.",
    accent: "text-emerald-400",
  },
  {
    href: "/mechanics",
    icon: BarChart3,
    title: "4 Tầng Sát Thương & ROI",
    desc: "Giải mã Lực Chiến ảo, bảng SPD/CT 50 hiệp, Top 5 gói nạp đáng tiền nhất & đánh giá Skin.",
    accent: "text-orange-400",
  },
  {
    href: "/faq",
    icon: HelpCircle,
    title: "Trung Tâm Hỏi–Đáp & Từ Điển",
    desc: "Giải đáp tức thì mọi thắc mắc phổ biến + bảng đối chiếu thuật ngữ Việt (Funtap) ↔ Anh.",
    accent: "text-cyan-400",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      {/* Hero (Server-rendered) */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-[#161f36] via-[#131a2a] to-[#0e1422] p-6 sm:p-8">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Cẩm Nang Thực Chiến T1 → T4 • Song Ngữ Việt–Anh
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-4xl">
            Tối Ưu <span className="text-amber-400">Sát Thương Thực</span> &amp; Lộ Trình{" "}
            <span className="text-sky-400">Sword x Staff</span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            Tra cứu nhanh lộ trình tăng cấp, cây chuyển chức, Ảo Thú, Cổ Vật và dùng ngay{" "}
            <strong className="text-amber-300">Cố Vấn Sức Mạnh AI</strong> để biết chính xác cấp độ &amp; lực chiến
            hiện tại của bạn nên đi map, cày đồ, gacha hay để dành những gì.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/tools?tab=power-audit"
              className="sxs-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm transition hover:opacity-90"
            >
              <Sparkles className="h-4 w-4" />
              Kiểm Tra Sức Mạnh &amp; Đồ Thừa (AI)
            </Link>
            <Link
              href="/roadmap"
              className="inline-flex items-center gap-2 rounded-full border border-[#2b364d] bg-[#192238] px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-sky-400/50 hover:text-sky-300"
            >
              Xem Lộ Trình T1 → T4
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Stage Selector (Client Island) */}
      <HomeStageSelector />

      {/* 6 Quick-Access Cards (Server-rendered) */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {QUICK_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-3xl border border-[#25314d] bg-[#131a2a] p-5 transition hover:border-amber-400/50 hover:bg-[#172035]"
            >
              <Icon className={`h-6 w-6 ${card.accent}`} />
              <h3 className="mt-3 text-base font-bold text-slate-100 group-hover:text-amber-300">
                {card.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{card.desc}</p>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
