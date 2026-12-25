"use client";

import { Search } from "lucide-react";

export function HeroSearchTrigger() {
  const openModal = () => {
    window.dispatchEvent(new CustomEvent("sxs:open-search"));
  };

  return (
    <button
      type="button"
      onClick={openModal}
      className="flex w-full max-w-xl items-center justify-between gap-3 rounded-2xl border border-white/25 bg-white/95 px-4 py-3 text-left text-sm text-[#10213f] shadow-lg transition hover:bg-white"
    >
      <span className="flex items-center gap-2.5 truncate">
        <Search className="h-4 w-4 shrink-0 text-[#1e4fa8]" />
        <span className="truncate font-medium text-[#50607a]">
          Tìm nhanh 342 Kỹ năng, 261 Cổ vật, Orochi, Món ăn...
        </span>
      </span>
      <kbd className="shrink-0 rounded-lg border border-[#d5e2f4] bg-[#eaf1fc] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1e4fa8]">
        Ctrl K
      </kbd>
    </button>
  );
}
