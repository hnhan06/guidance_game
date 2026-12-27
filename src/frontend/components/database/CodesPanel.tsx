"use client";

import { useEffect, useRef, useState } from "react";
import { CODE_REDEEM_STEPS, GIFT_CODES } from "@/database/index";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { Check, CheckCircle2, Copy, Gift, Info, Sparkles } from "lucide-react";

type CodeFilter = "all" | "active" | "unused";

export function CodesPanel() {
  const [rawUsedCodes, setUsedCodes] = useLocalStorage<string[]>(
    "sxs_v2_used_codes",
    []
  );
  const [filter, setFilter] = useState<CodeFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Safely guard against corrupted or non-array localStorage values
  const usedCodes = Array.isArray(rawUsedCodes)
    ? rawUsedCodes.filter((item): item is string => typeof item === "string")
    : [];

  const activeCount = GIFT_CODES.filter((c) => c.status === "active").length;
  const usedActiveCount = GIFT_CODES.filter(
    (c) => c.status === "active" && usedCodes.includes(c.code)
  ).length;

  const filteredCodes = GIFT_CODES.filter((item) => {
    if (filter === "active") return item.status === "active";
    if (filter === "unused") {
      return item.status === "active" && !usedCodes.includes(item.code);
    }
    return true;
  });

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback for restricted clipboard environments
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
      } catch {
        // Ignore fallback failure
      }
      document.body.removeChild(textarea);
    }

    setCopiedId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  const toggleUsed = (code: string) => {
    setUsedCodes((prev) => {
      const current = Array.isArray(prev)
        ? prev.filter((item): item is string => typeof item === "string")
        : [];
      if (current.includes(code)) {
        return current.filter((c) => c !== code);
      }
      return [...current, code];
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="sxs-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
              <Gift className="h-3.5 w-3.5" />
              Kho Giftcode Sword x Staff SEA
            </div>
            <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              Mã Quà Tặng Bản SEA (Facebook / Google)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
              Tổng hợp code dành riêng cho <strong className="text-[var(--text-primary)]">bản SEA</strong> (không dùng code Global/CN). Bấm sao chép rồi tích{" "}
              <strong className="text-[var(--text-primary)]">Đã dùng</strong> để lưu trên trình duyệt.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="sxs-surface-soft px-3.5 py-2 text-center">
              <div className="font-mono text-base font-bold text-[var(--accent-primary)]">
                {activeCount}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">Còn hạn</div>
            </div>
            <div className="sxs-surface-soft px-3.5 py-2 text-center">
              <div className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                {usedActiveCount}/{activeCount}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">Đã dùng</div>
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
          {(
            [
              ["all", `Tất cả (${GIFT_CODES.length})`],
              ["active", `Còn hạn (${activeCount})`],
              ["unused", `Chưa dùng (${Math.max(0, activeCount - usedActiveCount)})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Codes Grid */}
      {filteredCodes.length === 0 ? (
        <div className="sxs-card p-8 text-center">
          <Sparkles className="mx-auto h-7 w-7 text-[var(--accent-primary)]" />
          <p className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
            Bạn đã nhập hết tất cả Giftcode đang hoạt động!
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Chuyển sang bộ lọc &ldquo;Tất cả&rdquo; để xem lại danh sách đầy đủ.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredCodes.map((item) => {
            const isUsed = usedCodes.includes(item.code);
            const isCopied = copiedId === item.id;
            const isActive = item.status === "active";

            return (
              <div
                key={item.id}
                className={`sxs-card flex flex-col justify-between p-5 transition ${
                  isUsed ? "opacity-75" : ""
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <code
                        className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-mono text-sm font-bold tracking-wider ${
                          isUsed
                            ? "text-[var(--text-muted)] line-through"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {item.code}
                      </code>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          isActive
                            ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300"
                        }`}
                      >
                        {isActive ? "Đang hoạt động" : "Đã hết hạn"}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      Cập nhật: {item.updatedAt}
                    </span>
                  </div>

                  <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                    {item.rewards}
                  </p>
                  {item.note && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {item.note}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.code)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                      isCopied
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] hover:opacity-90"
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Đã sao chép
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Sao chép mã
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleUsed(item.code)}
                    aria-pressed={isUsed}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      isUsed
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {isUsed ? "Đã dùng" : "Đánh dấu đã dùng"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* How to Redeem Steps */}
      <div className="sxs-card p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[var(--text-primary)]">
          <Info className="h-5 w-5 text-[var(--accent-secondary)]" />
          <h3 className="text-base font-bold">Hướng Dẫn Nhập Giftcode Trong Game</h3>
        </div>
        <ol className="mt-4 space-y-2.5">
          {CODE_REDEEM_STEPS.map((step, idx) => (
            <li
              key={step}
              className="sxs-surface-soft flex items-start gap-3 p-3.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary-soft)] font-mono text-xs font-bold text-[var(--accent-primary)]">
                {idx + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
