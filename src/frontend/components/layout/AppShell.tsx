"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Compass,
  HelpCircle,
  Home,
  Search,
  Shield,
  Sparkles,
  Swords,
  Wrench,
  BarChart3,
  Moon,
  Palette,
  Sun,
} from "lucide-react";
import { useAppTheme, type AppTheme } from "@/frontend/components/ui/ThemeProvider";

const GlobalSearchModal = dynamic(
  () => import("./GlobalSearchModal").then((m) => m.GlobalSearchModal),
  { ssr: false }
);

const FloatingGameChat = dynamic(() => import("../chat/FloatingGameChat"), {
  ssr: false,
});

const THEME_OPTIONS: Array<{ key: AppTheme; label: string; icon: typeof Sun }> = [
  { key: "default", label: "Mặc định", icon: Palette },
  { key: "dark", label: "Tối", icon: Moon },
  { key: "light", label: "Sáng", icon: Sun },
];

const NAV_ITEMS = [
  { href: "/", label: "Tân Thủ", icon: Home },
  { href: "/roadmap", label: "Lộ Trình T1–T4", icon: Compass },
  { href: "/classes", label: "Nghề & Build", icon: Swords },
  { href: "/database", label: "Database", icon: BookOpen },
  { href: "/mechanics", label: "Cơ Chế & ROI", icon: BarChart3 },
  { href: "/tools", label: "Công Cụ & AI", icon: Wrench, highlight: true },
  { href: "/faq", label: "Hỏi–Đáp & Từ Điển", icon: HelpCircle },
];

const MOBILE_NAV = NAV_ITEMS.filter((i) =>
  ["/", "/roadmap", "/classes", "/database", "/tools"].includes(i.href)
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const { theme, setTheme } = useAppTheme();
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#25314d] bg-[#0b0f19]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-amber-500/20 to-sky-500/20 text-amber-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                SWORD <span className="text-amber-400">x</span> STAFF
              </div>
              <div className="text-[11px] text-slate-400">Cẩm Nang & Cố Vấn AI (T1–T4)</div>
            </div>
          </Link>

          <button
            onClick={() => setSearchOpen(true)}
            className="flex flex-1 max-w-md items-center justify-between gap-2 rounded-xl border border-[#25314d] bg-[#131a2a] px-3 py-2 text-left text-xs text-slate-400 transition hover:border-amber-400/50 hover:text-slate-200 sm:text-sm"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-4 w-4 shrink-0 text-amber-400" />
              <span className="truncate">Tìm nghề, Ảo Thú, câu hỏi...</span>
            </span>
            <kbd className="hidden rounded border border-[#2b364d] bg-[#0b0f19] px-1.5 py-0.5 font-mono text-[11px] text-slate-400 sm:inline">
              Ctrl K
            </kbd>
          </button>

          <div className="flex items-center gap-2">
            {/* 3-Theme Switcher */}
            <div
              className="flex items-center rounded-full border border-[#25314d] bg-[#131a2a] p-1"
              role="group"
              aria-label="Chọn giao diện màu"
            >
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = theme === opt.key;
                return (
                  <button
                    key={opt.key}
                    onClick={() => setTheme(opt.key)}
                    title={`Chế độ ${opt.label}`}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/50"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <Link
              href="/tools?tab=power-audit"
              className="hidden items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 sm:inline-flex"
            >
              <Sparkles className="h-4 w-4" />
              Sức Mạnh AI
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl">
        {/* Desktop Sidebar */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col justify-between border-r border-[#25314d] bg-[#0e1422] p-4 lg:flex">
          <nav className="space-y-1">
            <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Danh mục tra cứu
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "border border-amber-400/40 bg-amber-500/15 text-amber-300"
                      : item.highlight
                        ? "text-sky-300 hover:bg-[#192238]"
                        : "text-slate-300 hover:bg-[#192238] hover:text-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="rounded-xl border border-[#25314d] bg-[#131a2a] p-3 text-xs text-slate-400">
            <div className="font-semibold text-amber-300">Truy cập nhanh Giai đoạn</div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {(["T1", "T2", "T3", "T4"] as const).map((t) => (
                <Link
                  key={t}
                  href={`/roadmap#${t.toLowerCase()}`}
                  className="rounded-lg border border-[#2b364d] bg-[#0b0f19] py-1.5 text-center font-mono font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-amber-300"
                >
                  {t}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#25314d] bg-[#0e1422]/95 backdrop-blur-md lg:hidden">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium ${
                isActive ? "text-amber-400" : "text-slate-400"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>

      {searchOpen && <GlobalSearchModal open={searchOpen} onClose={closeSearch} />}
      <FloatingGameChat />
    </div>
  );
}
