"use client";

import { useState } from "react";
import { EQUIPMENT_SLOTS } from "@/database/index";
import { AlertTriangle, Shield, Sparkles, Swords, Wrench } from "lucide-react";

type RoleFilter = "all" | "offensive" | "defensive";

export function EquipmentPanel() {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

  const slots = EQUIPMENT_SLOTS.filter((slot) =>
    roleFilter === "all" ? true : slot.role === roleFilter
  );

  return (
    <div className="space-y-6">
      {/* Golden Rule Overview */}
      <div className="sxs-card p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
          <Wrench className="h-3.5 w-3.5" />
          Cẩm Nang 5 Ô Trang Bị &amp; Dòng Nền
        </div>
        <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
          Quy Tắc 3 Ô Công (Tinh Thông) &amp; 2 Ô Thủ (Mũ Kháng NT • Áo Kháng VL)
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
          Trong Sword x Staff, <strong className="text-[var(--text-primary)]">dòng nền</strong> (dòng ngay dưới chỉ số chính) quan trọng hơn phẩm màu trang bị.
          Ba ô <strong className="text-[var(--accent-primary)]">Vũ Khí • Vũ Khí Phụ • Giày</strong> gánh sát thương thực (Tinh Thông / Chí Mạng / Chính Xác),
          còn <strong className="text-[var(--accent-secondary)]">Mũ</strong> khóa Kháng Nguyên Tố và{" "}
          <strong className="text-[var(--accent-secondary)]">Áo Giáp</strong> khóa Kháng Vật Lý. Chuyển dòng cùng mùa tại thợ rèn{" "}
          <strong className="text-[var(--text-primary)]">Micaela</strong> là miễn phí.
        </p>

        {/* Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
          {(
            [
              ["all", "Tất cả (5 ô)"],
              ["offensive", "3 Ô Tấn Công (Tinh Thông)"],
              ["defensive", "2 Ô Phòng Thủ (Kháng)"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRoleFilter(key)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                roleFilter === key
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Slot Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {slots.map((slot) => {
          const isOffensive = slot.role === "offensive";
          return (
            <article key={slot.id} className="sxs-card flex flex-col justify-between p-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                        isOffensive
                          ? "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "border-blue-500/35 bg-blue-500/15 text-blue-700 dark:text-sky-300"
                      }`}
                    >
                      {isOffensive ? (
                        <Swords className="h-4 w-4" />
                      ) : (
                        <Shield className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        {slot.slotVi}
                      </h3>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        {slot.slotEn}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                      isOffensive
                        ? "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                        : "border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-sky-300"
                    }`}
                  >
                    {isOffensive ? "Ô Tấn Công" : "Ô Phòng Thủ"}
                  </span>
                </div>

                {/* Core Base Stat */}
                <div className="sxs-surface-soft mt-4 p-3">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                    Dòng Nền Chuẩn
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-[var(--accent-primary)]">
                    {slot.coreStat}
                  </div>
                </div>

                {/* Substat Priority */}
                <div className="mt-4">
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    Thứ tự ưu tiên chỉ số phụ:
                  </div>
                  <ol className="mt-2 space-y-1.5">
                    {slot.substatPriority.map((sub, idx) => (
                      <li
                        key={sub}
                        className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
                      >
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--bg-elevated)] font-mono text-[10px] font-bold text-[var(--accent-secondary)] border border-[var(--border-subtle)]">
                          {idx + 1}
                        </span>
                        <span>{sub}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* Resonance Tip & Fake-CP Trap */}
              <div className="mt-4 space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-800 dark:text-emerald-200">
                  <div className="mb-1 flex items-center gap-1.5 font-bold">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    Mẹo Micaela &amp; Cộng Hưởng
                  </div>
                  {slot.resonanceTip}
                </div>

                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs leading-relaxed text-red-800 dark:text-red-200">
                  <div className="mb-1 flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Bẫy Lực Chiến Ảo Cần Né
                  </div>
                  {slot.fakeCpTrap}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
