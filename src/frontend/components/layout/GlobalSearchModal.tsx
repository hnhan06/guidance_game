"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { searchAll } from "@/backend/search-engine";

interface Props {
  open: boolean;
  onClose: () => void;
}

const FILTER_CHIPS = [
  { id: "all", label: "Tất cả" },
  { id: "skill", label: "Kỹ năng" },
  { id: "relic", label: "Cổ vật" },
  { id: "monster", label: "Thánh Thú & Quái" },
  { id: "food", label: "Món ăn" },
  { id: "companion", label: "Đồng hành" },
  { id: "fantomon", label: "Fantomon" },
] as const;

const QUICK_SUGGESTIONS = [
  "Sấm Sét Thần",
  "Yamata no Orochi",
  "Pandarial",
  "Sao Nguyên Thủy",
  "WELCOME04",
  "Tinh Thông vs ATK",
];

export function GlobalSearchModal({ open, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const results = useMemo(
    () =>
      searchAll(
        deferredQuery,
        12,
        categoryFilter === "all" ? undefined : categoryFilter
      ),
    [deferredQuery, categoryFilter]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/65 p-4 pt-14 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-5 w-5 text-[var(--accent-primary)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm trong 980+ mục: kỹ năng, cổ vật, Orochi, món ăn, đồng hành..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            aria-label="Đóng tìm kiếm"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-muted)] px-4 py-2">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setCategoryFilter(chip.id)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                categoryFilter === chip.id
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Quick Search Prompts */}
        <div className="flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] px-4 py-2">
          {QUICK_SUGGESTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setQuery(item)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
            >
              {item}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-[56vh] overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-muted)]">
              Không tìm thấy kết quả phù hợp. Thử từ khóa tiếng Việt không dấu hoặc tiếng Anh.
            </div>
          ) : (
            results.map((doc) => (
              <Link
                key={doc.id}
                href={doc.href}
                onClick={onClose}
                className="flex items-start justify-between gap-3 px-4 py-3 transition hover:bg-[var(--bg-elevated)]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[var(--accent-primary-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                      {doc.typeLabel}
                    </span>
                    <span className="font-semibold text-sm text-[var(--text-primary)] truncate">
                      {doc.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">
                    {doc.summary}
                  </p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
