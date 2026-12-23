import type { AuditSeverity, ElementType, Rarity, TierId, VerdictAction } from "@/database/types";

const RARITY_STYLES: Record<Rarity, { label: string; className: string }> = {
  rare: { label: "Lam • Rare", className: "bg-sky-500/15 text-sky-300 border-sky-500/40" },
  epic: { label: "Tím • Epic", className: "bg-purple-500/15 text-purple-300 border-purple-500/40" },
  legendary: { label: "Vàng • Legendary", className: "bg-amber-500/15 text-amber-300 border-amber-500/40" },
  mythic: { label: "Đỏ • Mythic", className: "bg-red-500/15 text-red-300 border-red-500/40" },
};

const ELEMENT_STYLES: Record<ElementType, { label: string; className: string }> = {
  light: { label: "Ánh Sáng", className: "bg-amber-500/15 text-amber-200 border-amber-400/30" },
  dark: { label: "Bóng Tối", className: "bg-purple-500/15 text-purple-200 border-purple-400/30" },
  fire: { label: "Lửa / Vật Lý", className: "bg-orange-500/15 text-orange-200 border-orange-400/30" },
  water: { label: "Nước / Hỗ Trợ", className: "bg-cyan-500/15 text-cyan-200 border-cyan-400/30" },
  wind: { label: "Gió", className: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30" },
  physical: { label: "Vật Lý / Chặn", className: "bg-slate-500/20 text-slate-200 border-slate-400/30" },
  true: { label: "ST Chuẩn", className: "bg-rose-500/15 text-rose-200 border-rose-400/30" },
};

const SEVERITY_STYLES: Record<AuditSeverity, string> = {
  good: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  warn: "bg-amber-500/15 text-amber-300 border-amber-500/40",
  critical: "bg-red-500/15 text-red-300 border-red-500/40",
};

const VERDICT_STYLES: Record<VerdictAction, string> = {
  use_now: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  hoard: "bg-red-500/15 text-red-300 border-red-500/40",
  conditional: "bg-amber-500/15 text-amber-300 border-amber-500/40",
};

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  const s = RARITY_STYLES[rarity];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${s.className}`}>
      {s.label}
    </span>
  );
}

export function ElementBadge({ element }: { element: ElementType }) {
  const s = ELEMENT_STYLES[element];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${s.className}`}>
      {s.label}
    </span>
  );
}

export function TierBadge({ tier }: { tier: TierId }) {
  return (
    <span className="inline-flex items-center rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-amber-300">
      {tier}
    </span>
  );
}

export function SeverityBadge({ severity, label }: { severity: AuditSeverity; label: string }) {
  return (
    <span className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${SEVERITY_STYLES[severity]}`}>
      {label}
    </span>
  );
}

export function VerdictBadge({ action, label }: { action: VerdictAction; label: string }) {
  return (
    <span className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${VERDICT_STYLES[action]}`}>
      {label}
    </span>
  );
}
