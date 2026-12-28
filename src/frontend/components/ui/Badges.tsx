"use client";

import { useEffect, useState } from "react";
import {
  Flame,
  Droplets,
  Wind,
  Sun,
  Moon,
  Shield,
  Sparkles,
  BookOpen,
  Gem,
  Skull,
  Utensils,
  Users,
  Gift,
  Swords,
  CheckCircle2,
  Database,
} from "lucide-react";
import {
  normalizeToGameRarity,
  type AuditSeverity,
  type ElementType,
  type EncyclopediaCategory,
  type GameRarity,
  type Rarity,
  type TierId,
  type VerdictAction,
  type VerificationTag,
} from "@/database/types";
import { resolveGameAssetImage } from "@/database/game-assets";

const RARITY_STYLES: Record<Rarity, { label: string; className: string }> = {
  rare: { label: "Lam • R", className: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  epic: { label: "Tím • SR", className: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/40" },
  legendary: { label: "Cam • SSR", className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40" },
  mythic: { label: "Đỏ • UR", className: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40" },
};

const GAME_RARITY_LABELS: Record<GameRarity, string> = {
  N: "Thường • N",
  R: "Lam • R",
  SR: "Tím • SR",
  SSR: "Cam • SSR",
  UR: "Vàng • UR",
  MR: "Đỏ • MR",
  LR: "Huyền • LR",
};

const ELEMENT_STYLES: Record<ElementType, { label: string; className: string }> = {
  light: { label: "Ánh Sáng", className: "bg-amber-500/12 text-amber-700 dark:text-amber-200 border-amber-500/35" },
  dark: { label: "Bóng Tối", className: "bg-purple-500/12 text-purple-700 dark:text-purple-200 border-purple-500/35" },
  fire: { label: "Lửa", className: "bg-orange-500/12 text-orange-700 dark:text-orange-200 border-orange-500/35" },
  water: { label: "Nước", className: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-200 border-cyan-500/35" },
  wind: { label: "Gió", className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-200 border-emerald-500/35" },
  physical: { label: "Vật Lý", className: "bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-400/35" },
  true: { label: "ST Chuẩn", className: "bg-rose-500/12 text-rose-700 dark:text-rose-200 border-rose-500/35" },
};

const SEVERITY_STYLES: Record<AuditSeverity, string> = {
  good: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40",
  warn: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40",
  critical: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40",
};

const VERDICT_STYLES: Record<VerdictAction, string> = {
  use_now: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40",
  hoard: "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/40",
  conditional: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40",
};

export function RarityBadge({ rarity }: { rarity: Rarity }) {
  const s = RARITY_STYLES[rarity];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${s.className}`}>
      {s.label}
    </span>
  );
}

export function GameRarityBadge({ rarity }: { rarity: GameRarity | Rarity }) {
  const normalized = normalizeToGameRarity(rarity);
  return (
    <span className="sxs-rarity-pill" data-rarity={normalized}>
      {GAME_RARITY_LABELS[normalized]}
    </span>
  );
}

function getEmblemIcon(category?: EncyclopediaCategory, element?: ElementType) {
  if (category === "gems") return Gem;
  if (category === "monsters") return Skull;
  if (category === "food") return Utensils;
  if (category === "companions") return Users;
  if (category === "codes") return Gift;
  if (category === "equipment") return Shield;
  if (category === "relics") return Sparkles;
  if (category === "fantomons") return Sun;
  switch (element) {
    case "fire":
      return Flame;
    case "water":
      return Droplets;
    case "wind":
      return Wind;
    case "light":
      return Sun;
    case "dark":
      return Moon;
    case "physical":
      return Swords;
    case "true":
      return Sparkles;
    default:
      return BookOpen;
  }
}

export function RpgItemFrame({
  rarity,
  element,
  category,
  slug,
  imageSrc,
  size = "md",
  label,
}: {
  rarity: GameRarity | Rarity;
  element?: ElementType;
  category?: EncyclopediaCategory;
  slug?: string;
  imageSrc?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const normalized = normalizeToGameRarity(rarity);
  const Icon = getEmblemIcon(category, element);
  const resolvedImage = resolveGameAssetImage({ slug, category, element, imageSrc });
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [resolvedImage]);

  const boxSize =
    size === "sm" ? "h-9 w-9" : size === "lg" ? "h-14 w-14" : "h-11 w-11";
  const iconSize =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  return (
    <div
      className={`sxs-rarity-box relative shrink-0 overflow-hidden ${boxSize}`}
      data-rarity={normalized}
      title={label ?? GAME_RARITY_LABELS[normalized]}
      aria-label={label ?? GAME_RARITY_LABELS[normalized]}
    >
      {resolvedImage && !imgError ? (
        <img
          src={resolvedImage}
          alt={label ?? GAME_RARITY_LABELS[normalized]}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      ) : (
        <Icon className={iconSize} strokeWidth={2.2} />
      )}
    </div>
  );
}

export function ElementBadge({ element }: { element: ElementType }) {
  const s = ELEMENT_STYLES[element];
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${s.className}`}>
      {s.label}
    </span>
  );
}

export function TierBadge({ tier }: { tier: TierId }) {
  return (
    <span className="inline-flex items-center rounded-md border border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-primary)]">
      {tier}
    </span>
  );
}

export function VerificationBadge({ tag }: { tag: VerificationTag }) {
  if (tag === "tested") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Đã test
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
      <Database className="h-3 w-3" />
      Khớp dữ liệu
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
