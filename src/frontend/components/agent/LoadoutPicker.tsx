"use client";

import { useMemo } from "react";
import { Sparkles, Swords, Wand2 } from "lucide-react";
import { CATALOG_SKILLS, getEncyclopediaEntry } from "@/database/catalog";
import { CLASS_BRANCHES } from "@/database/classes";
import { FANTOMONS } from "@/database/fantomons";
import type { ClassBranchSlug, PlayerLoadout, TierId } from "@/database/types";
import { RpgItemFrame } from "@/frontend/components/ui/Badges";

interface Props {
  classBranch: ClassBranchSlug;
  tier: TierId;
  value: PlayerLoadout;
  onChange: (next: PlayerLoadout) => void;
}

export function LoadoutPicker({ classBranch, tier, value, onChange }: Props) {
  const techniques = useMemo(
    () =>
      CATALOG_SKILLS.filter(
        (s) => s.classBranch === classBranch && s.slotType === "technique"
      ),
    [classBranch]
  );

  const arcana = useMemo(
    () =>
      CATALOG_SKILLS.filter(
        (s) => s.classBranch === classBranch && s.slotType === "arcana"
      ),
    [classBranch]
  );

  const applyMetaCombo = () => {
    const branch = CLASS_BRANCHES.find((b) => b.slug === classBranch);
    const combo =
      branch?.skillCombos.find((c) => c.tier === tier && c.mode === "boss") ??
      branch?.skillCombos.find((c) => c.tier === tier) ??
      branch?.skillCombos[0];
    if (!combo) return;

    onChange({
      techniques: combo.activeSkills
        .map((s) => (s.skillSlug ? getEncyclopediaEntry("skills", s.skillSlug)?.slug ?? s.skillSlug : ""))
        .filter(Boolean)
        .slice(0, 4),
      arcana: combo.passiveCharms
        .map((s) => (s.skillSlug ? getEncyclopediaEntry("skills", s.skillSlug)?.slug ?? s.skillSlug : ""))
        .filter(Boolean)
        .slice(0, 4),
      mainFantomonId: value.mainFantomonId || (classBranch === "knight" ? "aegiswing" : "pandarial"),
    });
  };

  const updateTech = (slotIdx: number, slug: string) => {
    const next = [...(value.techniques ?? [])];
    while (next.length < 4) next.push("");
    next[slotIdx] = slug;
    onChange({ ...value, techniques: next.filter(Boolean) });
  };

  const updateArcana = (slotIdx: number, slug: string) => {
    const next = [...(value.arcana ?? [])];
    while (next.length < 4) next.push("");
    next[slotIdx] = slug;
    onChange({ ...value, arcana: next.filter(Boolean) });
  };

  return (
    <div className="sxs-surface-soft space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--accent-primary)]">
            <Swords className="h-3.5 w-3.5" />
            Bộ Chiêu &amp; Fantomon Đang Đeo
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Chọn 4 Kỹ Thuật, 4 Bí Thuật và Fantomon chính để chấm điểm phối chiêu.
          </p>
        </div>
        <button
          type="button"
          onClick={applyMetaCombo}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-3 py-1.5 text-xs font-bold text-[var(--accent-primary)] transition hover:bg-[var(--accent-primary)] hover:text-white"
        >
          <Wand2 className="h-3.5 w-3.5" />
          Điền bộ Meta {tier}
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {/* 4 Techniques */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[var(--text-primary)]">4 Kỹ Thuật</div>
          {[0, 1, 2, 3].map((idx) => {
            const selectedSkill = techniques.find((s) => s.slug === value.techniques[idx]);
            return (
              <div key={`tech-${idx}`} className="flex items-center gap-2">
                <RpgItemFrame
                  rarity={selectedSkill?.rarity ?? "R"}
                  element={selectedSkill?.element}
                  category="skills"
                  slug={selectedSkill?.slug}
                  imageSrc={selectedSkill?.iconUrl}
                  size="sm"
                />
                <select
                  aria-label={`Kỹ Thuật ô ${idx + 1}`}
                  value={value.techniques[idx] ?? ""}
                  onChange={(e) => updateTech(idx, e.target.value)}
                  className="sxs-input w-full px-2.5 py-1.5 text-xs"
                >
                  <option value="">-- Ô {idx + 1}: Chưa chọn --</option>
                  {techniques.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      [{s.tier}] {s.nameVi} ({s.element})
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        {/* 4 Arcana */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[var(--text-primary)]">4 Bí Thuật (Bị động)</div>
          {[0, 1, 2, 3].map((idx) => {
            const selectedArcana = arcana.find((s) => s.slug === value.arcana[idx]);
            return (
              <div key={`arc-${idx}`} className="flex items-center gap-2">
                <RpgItemFrame
                  rarity={selectedArcana?.rarity ?? "R"}
                  element={selectedArcana?.element}
                  category="skills"
                  slug={selectedArcana?.slug}
                  imageSrc={selectedArcana?.iconUrl}
                  size="sm"
                />
                <select
                  aria-label={`Bí Thuật ô ${idx + 1}`}
                  value={value.arcana[idx] ?? ""}
                  onChange={(e) => updateArcana(idx, e.target.value)}
                  className="sxs-input w-full px-2.5 py-1.5 text-xs"
                >
                  <option value="">-- Bí Thuật P{idx + 1}: Chưa chọn --</option>
                  {arcana.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      [{s.tier}] {s.nameVi}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Fantomon */}
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
        <label
          htmlFor="main-fantomon-select"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]"
        >
          <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
          Fantomon Chính (Ô 1 — 100% chỉ số):
        </label>
        <select
          id="main-fantomon-select"
          value={value.mainFantomonId ?? ""}
          onChange={(e) => onChange({ ...value, mainFantomonId: e.target.value || undefined })}
          className="sxs-input sm:w-80 px-3 py-1.5 text-xs font-semibold"
        >
          <option value="">-- Chưa chọn Fantomon --</option>
          {FANTOMONS.map((f) => (
            <option key={f.id} value={f.id}>
              [{f.gameRarity} • Tier {f.tier}] {f.nameVi} — {f.roleVi}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
