"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Bot,
  Home,
  MessageSquareText,
  Moon,
  Search,
  Shield,
  Sparkles,
  Sun,
  Swords,
} from "lucide-react";
import { useAppTheme } from "@/frontend/components/ui/ThemeProvider";
import { MAIN_NAV_ITEMS } from "./nav-items";

const GlobalSearchModal = dynamic(
  () => import("./GlobalSearchModal").then((m) => m.GlobalSearchModal),
  { ssr: false }
);

const NAV_ICONS: Record<string, typeof Home> = {
  "/": Home,
  "/classes": Swords,
  "/database": BookOpen,
  "/qa": MessageSquareText,
  "/agent": Bot,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);
  const { theme, toggleTheme } = useAppTheme();
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    const onCustomOpen = () => setSearchOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("sxs:open-search", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("sxs:open-search", onCustomOpen);
    };
  }, []);

  const isLight = theme === "light";

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Sticky Glass Top Navbar */}
      <header className="sxs-glass sticky top-0 z-40">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent-gold)]/50 bg-gradient-to-br from-[#1e4fa8] to-[#4a90e2] text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-[var(--text-primary)] sm:text-base">
                SWORD <span className="text-[var(--accent-primary)]">x</span> STAFF
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                Wiki VN &amp; ML Optimizer
              </div>
            </div>
          </Link>

          {/* 5 Always-Visible Nav Items */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden lg:flex items-center gap-1.5"
          >
            {MAIN_NAV_ITEMS.map((item) => {
              const Icon = NAV_ICONS[item.href] ?? BookOpen;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

              if (item.cta) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`ml-1 inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold text-white shadow-sm transition hover:opacity-95 ${
                      isActive
                        ? "bg-gradient-to-r from-[#173f88] to-[#1e4fa8] ring-2 ring-[var(--accent-gold)]"
                        : "bg-gradient-to-r from-[#1e4fa8] to-[#4a90e2]"
                    }`}
                  >
                    <Sparkles className="h-4 w-4 text-[#f0cf73]" />
                    <span>{item.label}</span>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition ${
                    isActive
                      ? "border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                      : "border-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Search + Theme Toggle */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Tìm kiếm nhanh (Ctrl K)"
              title="Tìm kiếm nhanh (Ctrl K)"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]"
            >
              <Search className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <span className="hidden sm:inline">Tìm 870+ mục</span>
              <kbd className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)] sm:inline">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? "Chuyển sang giao diện Tối" : "Chuyển sang giao diện Sáng"}
              title={isLight ? "Chuyển sang giao diện Tối" : "Chuyển sang giao diện Sáng"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-primary)]"
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-12">
        {children}
      </main>

      {/* Mobile 5-Tab Sticky Bottom Bar */}
      <nav
        aria-label="Điều hướng di động"
        className="sxs-glass fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border-subtle)] lg:hidden"
      >
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.href] ?? BookOpen;
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition-colors ${
                isActive
                  ? "text-[var(--accent-primary)]"
                  : item.cta
                  ? "text-[var(--accent-gold)]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[68px]">{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>

      {searchOpen && <GlobalSearchModal open={searchOpen} onClose={closeSearch} />}
    </div>
  );
}
