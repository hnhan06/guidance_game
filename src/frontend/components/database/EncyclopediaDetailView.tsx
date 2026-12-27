import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import type {
  CatalogCompanionItem,
  CatalogFoodItem,
  CatalogMonsterItem,
  CatalogRelicItem,
  CatalogSkillItem,
  UnifiedEncyclopediaEntry,
} from "@/database/catalog";
import {
  FOOD_DIMINISHING_BRACKETS,
  RELIC_STAR_MULTIPLIERS,
} from "@/database/mechanics";
import { GEM_SOCKET_UNLOCK_LEVELS } from "@/database/gems";
import type {
  EncyclopediaCategory,
  EquipmentSlotGuide,
  Fantomon,
  GemGuideItem,
  GiftCodeItem,
} from "@/database/types";
import {
  ElementBadge,
  GameRarityBadge,
  RpgItemFrame,
  VerificationBadge,
} from "@/frontend/components/ui/Badges";

const CATEGORY_LABELS: Record<EncyclopediaCategory, string> = {
  skills: "Kỹ năng",
  relics: "Cổ vật",
  monsters: "Quái & Thánh Thú",
  equipment: "Trang bị",
  gems: "Ngọc",
  fantomons: "Fantomon",
  companions: "Đồng hành",
  food: "Món ăn",
  codes: "Giftcode",
};

export function EncyclopediaDetailView({
  entry,
  related,
}: {
  entry: UnifiedEncyclopediaEntry;
  related: UnifiedEncyclopediaEntry[];
}) {
  const categoryLabel = CATEGORY_LABELS[entry.category];

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs">
        <Link
          href={`/database?cat=${entry.category}`}
          className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Bách khoa
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        <Link
          href={`/database?cat=${entry.category}`}
          className="font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
        >
          {categoryLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        <span className="font-bold text-[var(--text-primary)]">{entry.nameVi}</span>
      </nav>

      {/* Header Card */}
      <header className="sxs-bento p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <RpgItemFrame
            rarity={entry.rarity ?? "R"}
            element={entry.element}
            category={entry.category}
            slug={entry.slug}
            size="lg"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <GameRarityBadge rarity={entry.rarity ?? "R"} />
              {entry.element && <ElementBadge element={entry.element} />}
              {entry.category === "skills" && (
                <VerificationBadge tag={(entry.data as CatalogSkillItem).verificationTag} />
              )}
              {entry.category === "gems" && (
                <VerificationBadge tag={(entry.data as GemGuideItem).verificationTag} />
              )}
            </div>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              {entry.nameVi}
            </h1>
            <p className="font-mono text-xs font-semibold text-[var(--accent-primary)] sm:text-sm">
              {entry.nameEn} • {categoryLabel}
            </p>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {entry.summaryVi}
            </p>
          </div>
        </div>
      </header>

      {/* 2-Column Content + Sticky Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-8">
          {entry.category === "skills" && (
            <SkillDetailSection skill={entry.data as CatalogSkillItem} />
          )}
          {entry.category === "relics" && (
            <RelicDetailSection relic={entry.data as CatalogRelicItem} />
          )}
          {entry.category === "monsters" && (
            <MonsterDetailSection monster={entry.data as CatalogMonsterItem} />
          )}
          {entry.category === "food" && (
            <FoodDetailSection food={entry.data as CatalogFoodItem} />
          )}
          {entry.category === "companions" && (
            <CompanionDetailSection comp={entry.data as CatalogCompanionItem} />
          )}
          {entry.category === "gems" && (
            <GemDetailSection gem={entry.data as GemGuideItem} />
          )}
          {entry.category === "fantomons" && (
            <FantomonDetailSection fantomon={entry.data as Fantomon} />
          )}
          {entry.category === "equipment" && (
            <EquipmentDetailSection equip={entry.data as EquipmentSlotGuide} />
          )}
          {entry.category === "codes" && (
            <CodeDetailSection code={entry.data as GiftCodeItem} />
          )}
        </div>

        {/* Sticky Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
          <div className="sxs-card space-y-3 p-5">
            <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
              Công Cụ Liên Quan
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Kiểm tra mục này giúp tăng bao nhiêu % DPS thực chiến hoặc khoảng cách tới Top Server.
            </p>
            <Link
              href="/agent"
              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#1e4fa8] to-[#4a90e2] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f0cf73]" />
              Mở Tối Ưu Sức Mạnh ML
            </Link>
          </div>

          {related.length > 0 && (
            <div className="sxs-card space-y-3 p-5">
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
                Cùng Chuyên Mục ({categoryLabel})
              </h2>
              <div className="space-y-2">
                {related.map((item) => (
                  <Link
                    key={item.slug}
                    href={item.href}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-3 py-2 text-xs transition hover:border-[var(--accent-primary)]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-[var(--text-primary)]">
                        {item.nameVi}
                      </div>
                      <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                        {item.nameEn}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function SkillDetailSection({ skill }: { skill: CatalogSkillItem }) {
  return (
    <div className="space-y-4">
      <section className="sxs-card p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--text-primary)]">Thông Số Kỹ Năng</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Loại ô</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              {skill.slotType === "technique" ? "Kỹ Thuật (Chủ động)" : "Bí Thuật (Bị động)"}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Hồi chiêu</div>
            <div className="mt-1 font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {skill.cooldownTurns} lượt
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Số hit ước tính</div>
            <div className="mt-1 font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {skill.hitCountEst} hit
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Phạm vi</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">{skill.rangeLabelVi}</div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
          <strong>Hiệu ứng thực chiến:</strong> {skill.effectSummaryVi}
        </div>
        <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
          <strong>Vị trí trong Meta:</strong> {skill.metaUsageVi}
        </div>
      </section>
      <details className="sxs-card p-5 text-xs" open>
        <summary className="cursor-pointer font-bold text-[var(--text-primary)]">
          Tag phân loại &amp; Hệ phái đề xuất
        </summary>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={`/classes/${skill.classBranch}`}
            className="rounded-full bg-[var(--accent-primary)] px-3 py-1 font-bold text-white"
          >
            Xem Build {skill.classBranch} ({skill.tier})
          </Link>
          {skill.tags.map((t) => (
            <span
              key={t}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] px-2.5 py-1 font-semibold text-[var(--text-secondary)]"
            >
              {t}
            </span>
          ))}
        </div>
      </details>
    </div>
  );
}

function RelicDetailSection({ relic }: { relic: CatalogRelicItem }) {
  return (
    <div className="space-y-4">
      <section className="sxs-card p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Thông Số &amp; Quy Tắc Thức Tỉnh Cổ Vật
        </h2>
        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Khu vực / Nguồn</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">{relic.regionVi}</div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Chỉ số chính (0★ → 6★)</div>
            <div className="mt-1 font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {relic.mainStatLabel}: {relic.baseMainStat} → {relic.maxMainStat6Star}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Hòa Hợp nguyên tố</div>
            <div className="mt-1 font-mono font-bold text-[var(--text-primary)] tabular-nums">
              +{relic.harmonyStat}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3.5 text-xs text-[var(--text-primary)]">
          <strong>Nguồn mở khóa:</strong> {relic.obtainSourceVi} • <strong>20 ô Trưng bày:</strong>{" "}
          Cộng thêm +{RELIC_STAR_MULTIPLIERS.displaySlotBonusPct}% chỉ số chính &amp; Hòa Hợp (đồ
          không trưng bày vẫn cộng 100% chỉ số ngầm).
        </div>
      </section>

      <details className="sxs-card p-5 text-xs" open>
        <summary className="cursor-pointer font-bold text-[var(--text-primary)]">
          Hệ số nhân thức tỉnh 0★ → 6★ (6★ gấp đôi 5★)
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left font-mono">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2 pr-3">Sao</th>
                <th className="py-2 pr-3">Hệ số chỉ số chính</th>
                <th className="py-2">Hệ số nguyên tố</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {RELIC_STAR_MULTIPLIERS.main.map((mult, idx) => (
                <tr key={idx}>
                  <td className="py-1.5 pr-3 font-bold text-[var(--accent-primary)]">{idx}★</td>
                  <td className="py-1.5 pr-3">×{mult.toFixed(1)}</td>
                  <td className="py-1.5">×{RELIC_STAR_MULTIPLIERS.elemental[idx].toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function MonsterDetailSection({ monster }: { monster: CatalogMonsterItem }) {
  return (
    <div className="space-y-4">
      <section className="sxs-card p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Chỉ Số Thực Chiến &amp; Khắc Chế
        </h2>
        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Cấp / Lực Chiến</div>
            <div className="mt-1 font-mono font-bold text-[var(--text-primary)] tabular-nums">
              Lv {monster.level} • {monster.combatPower.toLocaleString("vi-VN")} LC
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Kích thước Hitbox</div>
            <div className="mt-1 font-mono font-bold text-[var(--text-primary)]">
              {monster.hitboxTiles[0]}×{monster.hitboxTiles[1]} ô
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">BaseMastery tham chiếu</div>
            <div className="mt-1 font-mono font-bold text-[var(--accent-primary)] tabular-nums">
              {monster.stats.baseMastery.toLocaleString("vi-VN")}
            </div>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-5 font-mono text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] p-2.5">
            HP: <strong>{monster.stats.hp.toLocaleString("vi-VN")}</strong>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] p-2.5">
            ATK: <strong>{monster.stats.atk.toLocaleString("vi-VN")}</strong>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] p-2.5">
            DEF: <strong>{monster.stats.def.toLocaleString("vi-VN")}</strong>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] p-2.5">
            SPD: <strong>{monster.stats.spd.toLocaleString("vi-VN")}</strong>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] p-2.5">
            Chặn: <strong>{monster.stats.blockPct}%</strong>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3.5 text-xs text-[var(--text-primary)]">
          <strong>Hướng dẫn khắc chế:</strong> {monster.counterGuideVi}
        </div>
        {monster.skinDropVi && (
          <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] p-3 text-xs font-semibold text-[var(--text-primary)]">
            Vật phẩm ngoại hình rơi (1%): {monster.skinDropVi}
          </div>
        )}
      </section>
      <details className="sxs-card p-5 text-xs" open>
        <summary className="cursor-pointer font-bold text-[var(--text-primary)]">
          Vật phẩm rơi &amp; Phần thưởng
        </summary>
        <ul className="mt-2.5 list-disc pl-5 space-y-1 text-[var(--text-secondary)]">
          {monster.dropsVi.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function FoodDetailSection({ food }: { food: CatalogFoodItem }) {
  return (
    <div className="space-y-4">
      <section className="sxs-card p-5 space-y-3 text-xs">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Hiệu Quả Món Ăn &amp; Quy Tắc Giảm Dần
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Chỉ số tăng</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              {food.statType} ({food.basePctOrFlat})
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Tổng 10 lần đầu (100%)</div>
            <div className="mt-1 font-bold text-[var(--accent-primary)]">{food.tenEatBonusVi}</div>
          </div>
          <div className="rounded-xl bg-[var(--bg-muted)] p-3">
            <div className="text-[var(--text-muted)]">Ưu tiên F2P</div>
            <div className="mt-1 font-mono font-bold text-[var(--text-primary)]">
              Tier {food.priorityTier}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)] p-3">
          <strong>Nguyên liệu:</strong>{" "}
          {food.ingredientsVi.length > 0
            ? food.ingredientsVi.map((i) => `${i.nameVi} (${i.sourceVi})`).join(" • ")
            : "Mua / Công thức sự kiện"}
        </div>
      </section>
      <details className="sxs-card p-5 text-xs" open>
        <summary className="cursor-pointer font-bold text-[var(--text-primary)]">
          Bảng suy giảm chỉ số vĩnh viễn theo số lần ăn
        </summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-4 font-mono">
          {FOOD_DIMINISHING_BRACKETS.map((b) => (
            <div key={b.minEat} className="rounded-xl bg-[var(--bg-muted)] p-2.5">
              <div className="font-bold text-[var(--accent-primary)]">
                Lần {b.minEat}{b.maxEat ? `–${b.maxEat}` : "+"}
              </div>
              <div className="text-[var(--text-secondary)]">
                Hiệu suất {Math.round(b.multiplier * 100)}%
              </div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

function CompanionDetailSection({ comp }: { comp: CatalogCompanionItem }) {
  return (
    <section className="sxs-card p-5 space-y-3 text-xs">
      <h2 className="text-base font-bold text-[var(--text-primary)]">
        Thông Tin Đồng Hành &amp; Thân Mật
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-[var(--bg-muted)] p-3">
          <div className="text-[var(--text-muted)]">Khu vực / Nhóm</div>
          <div className="mt-1 font-bold text-[var(--text-primary)]">{comp.groupVi}</div>
        </div>
        <div className="rounded-xl bg-[var(--bg-muted)] p-3">
          <div className="text-[var(--text-muted)]">Chỉ số tối đa</div>
          <div className="mt-1 font-mono font-bold text-[var(--accent-primary)]">
            {comp.statType} +{comp.maxBonusPct}%
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-muted)] p-3">
          <div className="text-[var(--text-muted)]">Yêu cầu mở khóa</div>
          <div className="mt-1 font-bold text-[var(--text-primary)]">{comp.unlockRankVi}</div>
        </div>
      </div>
      <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] p-3.5 text-[var(--text-primary)]">
        <strong>Quà yêu thích (×1.25):</strong> {comp.favoriteGiftVi} •{" "}
        <strong>Sổ tay riêng (×2):</strong> {comp.notebookVi}
      </div>
    </section>
  );
}

function GemDetailSection({ gem }: { gem: GemGuideItem }) {
  return (
    <section className="sxs-card p-5 space-y-3 text-xs">
      <h2 className="text-base font-bold text-[var(--text-primary)]">
        Bảng Chỉ Số Ngọc R1 – R15 (Mốc lỗ: +{GEM_SOCKET_UNLOCK_LEVELS.join(" / +")})
      </h2>
      <p className="text-[var(--text-secondary)]">
        Tỷ lệ mở rương: <strong>{gem.dropWeightPct}%</strong> • {gem.pityTipVi}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
              <th className="py-2 pr-3">Bậc</th>
              <th className="py-2 pr-3">{gem.primaryStatLabel}</th>
              {gem.secondaryStatLabel && <th className="py-2">{gem.secondaryStatLabel}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {gem.ranks.filter((r) => [1, 5, 8, 10, 12, 13, 14, 15].includes(r.rank)).map((r) => (
              <tr key={r.rank}>
                <td className="py-1.5 pr-3 font-bold text-[var(--accent-primary)]">R{r.rank}</td>
                <td className="py-1.5 pr-3">+{r.primaryValuePct}%</td>
                {gem.secondaryStatLabel && (
                  <td className="py-1.5">+{r.secondaryValuePct ?? 0}%</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function FantomonDetailSection({ fantomon }: { fantomon: Fantomon }) {
  return (
    <section className="sxs-card p-5 space-y-3 text-xs">
      <h2 className="text-base font-bold text-[var(--text-primary)]">
        Kỹ Năng Hỗ Trợ &amp; Thực Thể Hóa (Lv 108)
      </h2>
      <div className="rounded-xl bg-[var(--bg-muted)] p-3">
        <strong>Mảnh ghép &amp; Chi phí:</strong> {fantomon.synthesisShards} mảnh •{" "}
        {fantomon.costNote}
      </div>
      <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3.5 text-[var(--text-primary)]">
        <strong>Kỹ năng Thực Thể Hóa (Lv 108):</strong> {fantomon.materializeSkillVi}
      </div>
      <ul className="list-disc pl-5 space-y-1 text-[var(--text-secondary)]">
        {fantomon.skills.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </section>
  );
}

function EquipmentDetailSection({ equip }: { equip: EquipmentSlotGuide }) {
  return (
    <section className="sxs-card p-5 space-y-3 text-xs">
      <h2 className="text-base font-bold text-[var(--text-primary)]">
        Chuẩn Dòng Nền &amp; Bẫy Lực Chiến Ảo
      </h2>
      <div className="rounded-xl bg-[var(--bg-muted)] p-3">
        <strong>Chỉ số cốt lõi:</strong> {equip.coreStat}
      </div>
      <div className="rounded-xl bg-[var(--bg-muted)] p-3">
        <strong>Thứ tự dòng phụ:</strong> {equip.substatPriority.join(" → ")}
      </div>
      <div className="rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] p-3">
        <strong>Cộng hưởng &amp; Mẹo Micaela:</strong> {equip.resonanceTip}
      </div>
      <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-red-700 dark:text-red-300">
        <strong>Bẫy Lực Chiến Ảo:</strong> {equip.fakeCpTrap}
      </div>
    </section>
  );
}

function CodeDetailSection({ code }: { code: GiftCodeItem }) {
  return (
    <section className="sxs-card p-5 space-y-3 text-xs">
      <h2 className="text-base font-bold text-[var(--text-primary)]">
        Chi Tiết Giftcode {code.code}
      </h2>
      <div className="rounded-xl bg-[var(--bg-muted)] p-3 font-mono text-base font-extrabold text-[var(--accent-primary)]">
        {code.code}
      </div>
      <div className="text-[var(--text-secondary)]">
        <strong>Phần thưởng:</strong> {code.rewards} •{" "}
        <strong>Trạng thái:</strong> {code.status === "active" ? "Còn hạn" : "Hết hạn"}
      </div>
      {code.note && <div className="text-[var(--text-muted)]">{code.note}</div>}
    </section>
  );
}
