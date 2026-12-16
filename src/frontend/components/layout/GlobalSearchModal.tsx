"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight } from "lucide-react";
import { searchAll } from "@/backend/search-engine";

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_CHIPS = ["Nyxarchon", "Thuật Sĩ", "3.240 Bí Bảo", "Stellatie", "Lực chiến ảo", "Kiểm tra sức mạnh"];

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [activeIndex, setActiveIndex] = useState(0);

  const results = useMemo(() => searchAll(deferredQuery, 10), [deferredQuery]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && results[activeIndex]) {
        e.preventDefault();
        router.push(results[activeIndex].href);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, activeIndex, router, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#2b364d] bg-[#131a2a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#25314d] px-4 py-3.5">
          <Search className="h-5 w-5 text-amber-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nghề, Ảo Thú, Cổ Vật, câu hỏi... (gõ tiếng Việt không dấu hoặc tiếng Anh)"
            className="w-full bg-transparent text-sm text-slate-100 placeholder-slate-400 outline-none sm:text-base"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Đóng tìm kiếm"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-[#25314d] bg-[#0f1523] px-4 py-2.5">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              onClick={() => setQuery(chip)}
              className="rounded-full border border-[#2b364d] bg-[#161f33] px-2.5 py-1 text-xs text-slate-300 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Không tìm thấy kết quả cho &ldquo;{query}&rdquo;. Hãy thử từ khóa ngắn hơn (ví dụ: Nyxarchon, Stellatie, T3, SPD).
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((doc, idx) => (
                <li key={doc.id}>
                  <button
                    onClick={() => {
                      router.push(doc.href);
                      onClose();
                    }}
                    className={`flex w-full items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                      idx === activeIndex
                        ? "bg-amber-500/15 ring-1 ring-amber-400/40"
                        : "hover:bg-[var(--bg-elevated)]"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                          {doc.typeLabel}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-100">{doc.title}</span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-400">{doc.summary}</p>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
