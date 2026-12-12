# Sword x Staff Wiki & AI Companion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a 4-layer Next.js web app (`frontend`, `backend`, `database`, `extensions`) for *Sword x Staff* covering T1–T4 progression, class builds, bilingual VI/EN search, interactive tools, and a Hybrid Rule-Engine + Gemini AI Power Audit advisor.

**Architecture:** Modular 4-layer architecture inside a single Next.js 15 App Router + TypeScript + Tailwind CSS project (`src/database/`, `src/extensions/`, `src/backend/`, `src/frontend/`, with thin routing in `src/app/`). Pure business logic lives in `src/extensions/` and `src/backend/` with Vitest unit tests; all user tool state persists in `localStorage` under `sxs_v1_*`; `/api/ai-advisor` combines deterministic rule evaluation with Gemini REST API and safe offline fallback.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, `lucide-react`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-sword-x-staff-wiki-design.md`

## Global Constraints

- TypeScript `strict: true`; no `any` in exported interfaces.
- 4 explicit layers: `src/database/`, `src/extensions/`, `src/backend/`, `src/frontend/`, plus thin `src/app/` routes.
- Dark Fantasy RPG (Prydwen-style) palette: obsidian background (`#0b0f19` – `#131a2a`), gold/amber accents, rarity colors Rare (`#38bdf8`), Epic (`#a855f7`), Legendary (`#f59e0b`), Mythic (`#ef4444`).
- `localStorage` keys prefixed with `sxs_v1_*`, SSR/hydration-safe (no `window` access during initial render).
- Bilingual VI/EN + Vietnamese accent-insensitive search (`đ/Đ → d`, NFD diacritic strip).
- Data integrity: T2→T3 numbers match `c_m_nang_t_i_u_s_t_th_ng_th_c_l_tr_nh_t2_t3_sword_x_staff.md` verbatim; T1/T4 use verified community data without fabricated numbers.
- Gemini AI route `/api/ai-advisor` reads `process.env.GEMINI_API_KEY` (with optional user header override) and MUST gracefully return the deterministic Rule Engine report with `aiMode: "fallback"` when key is missing, network fails, or Gemini errors.

## Review Focus

1. **Zero or negative numeric inputs in calculators & Power Audit** (e.g., `bossSpd = 0`, `level = 0`, `combatPower = -100`, `energy = -50`) — must never produce `NaN`, `Infinity`, or crash; clamp to safe minimums and return clear Vietnamese guidance.
2. **Vietnamese diacritics & `đ/Đ` in search** (e.g., searching `"thuat si"`, `"da uoc nguyen"`, `"nyxarchon"`, `"bi bao"`, `"dinh menh"`) — must match exact Vietnamese/English entries cleanly.
3. **Gemini API failure / missing API key / malformed JSON body on `/api/ai-advisor`** — invalid payload returns HTTP `400`; missing key or upstream timeout/500 returns HTTP `200` with `ruleReport` intact and `aiMode: "fallback"` + Vietnamese explanation.
4. **Class-specific threshold logic in Power Audit & 6-Threshold Checker** — Knight checks `blockRate > 100%` (not Elemental Mastery), Sorcerer checks `elementalMastery >= 100%`, and reaching `totalClassLevel >= 48 && t2ClassLevel >= 16` triggers a hard red alert to stop spending Stellatie.
5. **Corrupted `localStorage` JSON or SSR hydration** — `useLocalStorage` must catch `JSON.parse` errors and fall back to default state without throwing.

---

### Task 1: Project Scaffold, Config & 4-Layer Directory Skeleton

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`
- Create: `src/app/globals.css`, `src/app/layout.tsx`
- Create: `.gitignore`

**Interfaces:**
- Produces: Path aliases `@/database/*`, `@/extensions/*`, `@/backend/*`, `@/frontend/*`, `@/app/*` in `tsconfig.json` and `vitest.config.ts`.

- [ ] **Step 1:** Initialize `package.json` with `next`, `react`, `react-dom`, `lucide-react`, `tailwindcss`, `@tailwindcss/postcss`, `typescript`, `vitest`, `@types/react`, `@types/node` and scripts (`dev`, `build`, `start`, `test`, `typecheck`).
- [ ] **Step 2:** Create `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.gitignore`, `src/app/globals.css` (Dark Fantasy RPG theme tokens), and `src/app/layout.tsx` (`Be Vietnam Pro` + `JetBrains Mono` fonts).
- [ ] **Step 3:** Install dependencies using `npm.cmd install` and verify `npx.cmd tsc --noEmit` and `npx.cmd vitest run` work cleanly.

---

### Task 2: Database Layer (`src/database/`)

**Files:**
- Create: `src/database/types.ts`
- Create: `src/database/classes.ts`
- Create: `src/database/roadmap.ts`
- Create: `src/database/fantomons.ts`
- Create: `src/database/relics.ts`
- Create: `src/database/mechanics.ts`
- Create: `src/database/faq.ts`
- Create: `src/database/index.ts`

**Interfaces:**
- Produces: All exported domain types and typed datasets (`CLASS_BRANCHES`, `ROADMAP_PHASES`, `LC_BENCHMARKS`, `T2_T3_STAGES`, `DAILY_CHECKLIST_ITEMS`, `SECRET_REALM_LADDERS`, `FANTOMONS`, `RELICS_AND_TREASURES`, `COMPANION_MILESTONES`, `GRAND_TREASURE_FLOORS`, `SHOP_RULES`, `DAMAGE_LAYERS`, `SPD_BENCHMARKS`, `ROI_PACKS`, `SKIN_EVALUATIONS`, `FAQ_ITEMS`, `GLOSSARY_TERMS`).

- [ ] **Step 1:** Define strict TypeScript interfaces in `src/database/types.ts` covering all 7 sections, `imageUrl?: string`, `PowerAuditInput`, `PowerAuditReport`, `InventoryVerdict`, `GachaDecision`, and `SearchDocument`.
- [ ] **Step 2:** Populate `classes.ts` (4 full T1→T4 branches: Sorcerer→Archmage→Destroyer, Sage→Arcanist→Controller, Duelist→Berserker→Conqueror, Knight→Paladin→Guardian), `roadmap.ts` (T1–T4 phases, LC benchmarks Lv 53→92+, 3 T2→T3 stages, 6 daily items, 3 diamond ladders), `fantomons.ts` (Pandarial, Nyxarchon, Aegiswing, Zeioletus, Sylvaerie, Armopi + 4-slot rules), `relics.ts` (Lucky Statue, Primal Gem, Golden Divine Tree, Philosopher's Stone, Luminous Edict, Crown of Unbinding, Hero's Codex, Companion milestones, Grand Treasure Hunt Floors 1–5, Molly/Chaos Shop).
- [ ] **Step 3:** Populate `mechanics.ts` (4 Damage Pipeline layers, SPD/CT 50-turn table, Top 5 ROI packs + avoid list + VIP/Skin rules) and `faq.ts` (35+ categorized Smart FAQ items + 25+ VI↔EN Glossary terms). Export everything from `src/database/index.ts`.
- [ ] **Step 4:** Run `npx.cmd tsc --noEmit` — Expected: PASS with 0 errors.

---

### Task 3: Extensions Layer (`src/extensions/`) with TDD

**Files:**
- Create: `src/extensions/power-audit.ts`
- Create: `src/extensions/account-checker.ts`
- Create: `src/extensions/spd-calculator.ts`
- Create: `src/extensions/treasure-tracker.ts`
- Create: `src/extensions/registry.ts`
- Test: `tests/extensions.test.ts`

**Interfaces:**
- Consumes: `src/database/types.ts`, `LC_BENCHMARKS`, `SPD_BENCHMARKS`, `CLASS_BRANCHES`.
- Produces:
  - `analyzeCurrentPower(input: PowerAuditInput): PowerAuditReport`
  - `evaluateSixThresholds(input: SixThresholdInput): SixThresholdResult`
  - `calculateSpdAnalysis(playerSpd: number, bossSpd: number): SpdAnalysis`
  - `calculateTreasureProgress(currentEnergy: number): TreasureProgress`
  - `calculateBedExpStatus(lastClaimTimestamp: number, nowTimestamp?: number): BedExpStatus`
  - `EXTENSION_REGISTRY`

- [ ] **Step 1:** Write failing unit tests in `tests/extensions.test.ts` covering:
  - `analyzeCurrentPower` for Lv 55 / 195k LC (benchmark comparison, real vs fake power tips, map pushing & gear farming vs saving, Gacha verdicts for Pet/Skill/Relic, surplus inventory USE vs HOARD table).
  - Review Focus #1: `bossSpd = 0`, `level = 0`, `combatPower = -100`, `energy = -50` return safe clamped values without `NaN`/`Infinity`.
  - Review Focus #4: Knight checks `blockRate > 100%`, Sorcerer checks `elementalMastery >= 100%`, `48/16` triggers hard red Stellatie stop alert.
  - `calculateSpdAnalysis` ratios (`< 1.1x`, `1.1x–1.9x`, `2.0x`, `7.4x`) and CT interpolation.
  - `calculateTreasureProgress` (`0`, `1800`, `3240`, `4000` energy) and `calculateBedExpStatus` (`10h`, `32h` warning, `38h` capped).
- [ ] **Step 2:** Run `npx.cmd vitest run tests/extensions.test.ts` — Expected: FAIL (modules not created yet).
- [ ] **Step 3:** Implement `power-audit.ts`, `account-checker.ts`, `spd-calculator.ts`, `treasure-tracker.ts`, and `registry.ts`.
- [ ] **Step 4:** Run `npx.cmd vitest run tests/extensions.test.ts` — Expected: PASS (all tests green).

---

### Task 4: Backend Layer (`src/backend/` & `/api/ai-advisor`) with TDD

**Files:**
- Create: `src/backend/search-engine.ts`
- Create: `src/backend/gemini-advisor.ts`
- Create: `src/backend/audit-service.ts`
- Create: `src/app/api/ai-advisor/route.ts`
- Test: `tests/backend.test.ts`

**Interfaces:**
- Consumes: `src/database/index.ts`, `src/extensions/power-audit.ts`.
- Produces:
  - `normalizeText(text: string): string`
  - `buildSearchIndex(): SearchDocument[]`
  - `searchAll(query: string, limit?: number): SearchDocument[]`
  - `runPowerAuditWithAI(input: PowerAuditInput, options?: { apiKey?: string; fetchFn?: typeof fetch }): Promise<AiAuditResponse>`
  - `POST /api/ai-advisor` Next.js Route Handler.

- [ ] **Step 1:** Write failing unit tests in `tests/backend.test.ts` covering:
  - Review Focus #2: `normalizeText("Đá Ước Nguyện")` === `"da uoc nguyen"`; `searchAll("thuat si")`, `searchAll("Nyxarchon")`, `searchAll("stellatie")`, `searchAll("bi bao")` return relevant top results.
  - Review Focus #3: `runPowerAuditWithAI` without API key returns `aiMode: "fallback"` with complete `ruleReport`; upstream fetch error returns `aiMode: "fallback"` safely; mocked Gemini success returns `aiMode: "gemini"` with `aiAdvice`.
- [ ] **Step 2:** Run `npx.cmd vitest run tests/backend.test.ts` — Expected: FAIL.
- [ ] **Step 3:** Implement `search-engine.ts`, `gemini-advisor.ts`, `audit-service.ts`, and `src/app/api/ai-advisor/route.ts` (validates request body, returns 400 on invalid payload).
- [ ] **Step 4:** Run `npx.cmd vitest run tests/backend.test.ts` — Expected: PASS.

---

### Task 5: Frontend Shell, Shared UI & Hooks (`src/frontend/`)

**Files:**
- Create: `src/frontend/hooks/useLocalStorage.ts`
- Create: `src/frontend/components/ui/Badges.tsx`
- Create: `src/frontend/components/layout/GlobalSearchModal.tsx`
- Create: `src/frontend/components/layout/AppShell.tsx`

**Interfaces:**
- Consumes: `src/database/types.ts`, `src/backend/search-engine.ts`.
- Produces: `useLocalStorage<T>(key, initialValue)`, `RarityBadge`, `ElementBadge`, `TierBadge`, `AppShell` (Header + Desktop Sidebar + Mobile Bottom Nav + `Ctrl+K` Global Search Modal).

- [ ] **Step 1:** Implement `useLocalStorage.ts` with SSR-safe initialization and `try/catch` around `JSON.parse` (Review Focus #5).
- [ ] **Step 2:** Implement `Badges.tsx` (rarity colors `#38bdf8`/`#a855f7`/`#f59e0b`/`#ef4444`, elements, tiers) and `GlobalSearchModal.tsx` (keyboard shortcut `Ctrl+K` / `Cmd+K`, arrow navigation, grouped bilingual results, deep-links into `/classes/[slug]` and `/database?tab=...&item=...`).
- [ ] **Step 3:** Implement `AppShell.tsx` and wire it into `src/app/layout.tsx`.

---

### Task 6: Content Pages (Home, Roadmap, Classes, Database, Mechanics, FAQ)

**Files:**
- Create: `src/app/page.tsx` (Home & Newbie Hub with T1–T4 quick stage selector + quick search)
- Create: `src/app/roadmap/page.tsx` (T1–T4 Roadmap, LC chart, 3 T2→T3 stages, daily discipline, Secret Realm ladders)
- Create: `src/app/classes/page.tsx` & `src/app/classes/[slug]/page.tsx` (Interactive T1–T4 class tree + SSG detail pages)
- Create: `src/app/database/page.tsx` (Tabbed filterable DB for Fantomons, Relics/Treasures, Companions, Events/Shops + deep-link detail panel)
- Create: `src/app/mechanics/page.tsx` (4-layer Damage Pipeline, SPD/CT table, Top 5 ROI packs & Skin verdict)
- Create: `src/app/faq/page.tsx` (Smart FAQ filterable by topic + VI↔EN Glossary)

- [ ] **Step 1:** Build Home (`/`), Roadmap (`/roadmap`), and Classes (`/classes` + `/classes/[slug]` with `generateStaticParams`).
- [ ] **Step 2:** Build Database (`/database` with `Suspense`-wrapped `useSearchParams` for `?tab=&item=` deep-link drawer), Mechanics (`/mechanics`), and Smart FAQ + Glossary (`/faq`).

---

### Task 7: Interactive Tools & AI Power Audit Page (`/tools`)

**Files:**
- Create: `src/frontend/components/tools/PowerAuditPanel.tsx`
- Create: `src/frontend/components/tools/AccountThresholdsPanel.tsx`
- Create: `src/frontend/components/tools/DailyChecklistPanel.tsx`
- Create: `src/frontend/components/tools/SpdAndTreasurePanel.tsx`
- Create: `src/app/tools/page.tsx`

**Interfaces:**
- Consumes: `src/extensions/*`, `POST /api/ai-advisor`, `useLocalStorage`.

- [ ] **Step 1:** Build `PowerAuditPanel.tsx`: interactive form pre-filled with sample values (e.g., Lv 55, 195,000 LC, Day 7, Sorcerer, Map Cinder Ridge, Stellatie, Dawnium, Fate Fruits, Pet Crystals, Aurodrasil Energy, Gear Shards, Question/Note) → instant Rule Engine breakdown (LC benchmark, Real vs Fake power, Map/Gear actions, Gacha Pet/Skill/Relic decisions, Surplus Inventory USE vs HOARD table) + "Phân tích chuyên sâu bằng Gemini AI" button calling `/api/ai-advisor` with loading state and graceful fallback badge.
- [ ] **Step 2:** Build `AccountThresholdsPanel.tsx` (6-threshold T2→T3 checker adapting item #6 to class), `DailyChecklistPanel.tsx` (6 daily checkboxes auto-resetting by local date + 36h Bed EXP timer), and `SpdAndTreasurePanel.tsx` (SPD/CT calculator + 3,240 Aurodrasil Energy tracker).
- [ ] **Step 3:** Wire all 4 panels into tabbed `/tools` page (`src/app/tools/page.tsx`) with `PowerAuditPanel` featured first as the default tab.

---

### Task 8: Full Verification & Local Server Launch

- [ ] **Step 1:** Run full test suite: `npx.cmd vitest run` — Expected: 100% PASS.
- [ ] **Step 2:** Run TypeScript check: `npx.cmd tsc --noEmit` — Expected: 0 errors.
- [ ] **Step 3:** Run production build: `npm.cmd run build` — Expected: PASS, all static routes & `/api/ai-advisor` built cleanly.
- [ ] **Step 4:** Launch local dev server outside sandbox (`BypassSandbox: true`, `IsDaemon: true`) so the user can immediately open `http://localhost:3000` in their browser!
