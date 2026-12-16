# Sword x Staff Wiki — On-Device ML & Wiki Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace external Gemini API calls with an on-device ONNX/WASM Semantic ML + Hybrid BM25 Q&A engine, redesign the app into a Light-first 2-theme Game Wiki with a 4-icon hover-expand Top Navbar (`Trang chủ`, `Dữ liệu`, `Q&A`, `Agent`), add Codes/Tier List/Equipment database modules, and upgrade Agent with Snapshot tracking and Impact-scored Next Best Actions.

**Architecture:** Strictly preserves the 4-layer architecture (`src/database/` pure data → `src/extensions/` pure deterministic calculators & snapshot tracker → `src/backend/` Node-safe BM25/RRF/Intent/Composer ML logic → `src/frontend/` React UI + ONNX Web Worker → `src/app/` thin routes & redirects). The ONNX embedding model (`Xenova/multilingual-e5-small`, `q8`) runs exclusively inside a browser Web Worker with IndexedDB vector caching, while instant BM25 answers immediately during first-time model download or if WebAssembly is unavailable.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript 5.8, Tailwind CSS v4, Vitest 3, Lucide React, `@huggingface/transformers` (browser Web Worker only).

**Spec:** `docs/superpowers/specs/2026-12-16-wiki-ml-redesign-design.md`

## Global Constraints

- **4-Layer Modularity:** Never import React, browser APIs, or `@huggingface/transformers` inside `src/database/`, `src/extensions/`, or `src/backend/`.
- **Zero External LLM APIs:** No calls to `generativelanguage.googleapis.com` and no `GEMINI_API_KEY` requirement anywhere in runtime code.
- **No Image Upload / OCR:** Remove screenshot upload inputs from Q&A and Agent UIs.
- **Themes:** Exactly `"light" | "dark"`, default `"light"`, stored in `localStorage` under `sxs_v2_theme` (migrating legacy `"default"` → `"light"`).
- **Navbar:** Sticky top navbar only (no left desktop sidebar, no `FloatingGameChat`); 4 icon items (`Trang chủ`, `Dữ liệu`, `Q&A`, `Agent`) that show icon only at rest and smoothly expand the text label beside the icon on hover/focus.
- **Legacy Route Safety:** `/roadmap`, `/classes`, `/mechanics`, `/faq`, and `/tools` must redirect to their corresponding `/database`, `/qa`, or `/agent` tabs.
- **Verification Gate:** `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, and `npm.cmd run build` must all pass before completion.

## Review Focus

1. **Corrupted or legacy `localStorage` state** (e.g. `sxs_v1_theme="default"`, malformed JSON in `sxs_v2_agent_snapshots` or `sxs_v2_used_codes`) must fall back cleanly to `"light"` or empty arrays without throwing during hydration.
2. **ONNX Worker failure or offline first visit** (WebAssembly blocked, network offline before first download, or worker crash) must seamlessly degrade to `mode: "bm25_instant"` with zero UI crash and still return grounded answers in `<50ms`.
3. **Empty, whitespace-only, or diacritic-free Vietnamese queries** (e.g. `"code moi nhat"`, `"build thuat si t3"`, `""`) must never throw, must normalize diacritics consistently, and must return helpful fallback suggestions when no document matches.
4. **Snapshot history edge cases** (first snapshot with no previous baseline, negative LC/stat regression when swapping gear, or >30 snapshots saved) must compute signed deltas accurately, cap history at 30 newest entries, and avoid `NaN`/`Infinity`.
5. **Next.js SSR / Build isolation for `@huggingface/transformers`** (`next.config.ts` must alias server-only native bindings like `sharp` and `onnxruntime-node` to `false` so `npm.cmd run build` succeeds cleanly on Windows & Vercel).

---

## File Structure

### New Files
- `src/database/codes.ts` — `GIFT_CODES` list and `CODE_REDEEM_STEPS`
- `src/database/equipment.ts` — `EQUIPMENT_SLOTS` (5 gear slots + substat/resonance rules)
- `src/extensions/agent-tracker.ts` — `AgentSnapshot`, `computeSnapshotDelta`, `rankNextBestActions`, `appendSnapshot`
- `src/backend/ml-qa-engine.ts` — `classifyIntent`, `cosineSimilarity`, `fuseRankingsRRF`, `composeMlAnswer`
- `src/frontend/workers/ml-embedding.worker.ts` — Browser ONNX embedding worker (`Xenova/multilingual-e5-small`, `q8`) + IndexedDB vector cache
- `src/frontend/hooks/useLocalMlEngine.ts` — React hook bridging UI, ONNX worker, and `composeMlAnswer`
- `src/frontend/components/database/CodesPanel.tsx` — Giftcodes tab with Copy + `localStorage` "Đã dùng" toggle
- `src/frontend/components/database/TierListPanel.tsx` — Unified S/A/B Tier List (Fantomons, Classes, Mythic Relics)
- `src/frontend/components/database/EquipmentPanel.tsx` — 5-slot equipment & substat rules guide
- `src/frontend/components/database/GuidesPanel.tsx` — Roadmap T1–T4 + 4 Damage Layers & ROI (consolidated from legacy pages)
- `src/frontend/components/qa/QaWorkspace.tsx` — On-device ML Q&A workspace + integrated FAQ & Glossary tabs
- `src/frontend/components/agent/AgentWorkspace.tsx` — Profile quick-input + Presets + Snapshots delta + Next Best Actions + Tool tabs
- `src/app/qa/page.tsx` — Thin page rendering `QaWorkspace`
- `src/app/agent/page.tsx` — Thin page rendering `AgentWorkspace`
- `tests/ml-qa-engine.test.ts` — Unit tests for intent classification, cosine similarity, RRF fusion, and grounded answer composition
- `tests/agent-tracker.test.ts` — Unit tests for snapshot deltas, 30-item cap, and Impact Score Next Best Actions

### Modified Files
- `package.json` — add `@huggingface/transformers`
- `next.config.ts` — disable Node native bindings (`sharp`, `onnxruntime-node`) for browser-only ONNX worker builds
- `src/database/types.ts` — add `GiftCodeItem`, `EquipmentSlotGuide`, `QaIntent`, `MlQaResponse`, `AgentSnapshot`, `SnapshotDelta`, `NextBestAction`
- `src/database/index.ts` — export `codes` and `equipment`
- `src/backend/knowledge-rag.ts` — upgrade to BM25 scoring, include `GIFT_CODES` & `EQUIPMENT_SLOTS`, export `getKnowledgeCorpus()` and `KB_VERSION`
- `src/backend/search-engine.ts` — include `GIFT_CODES` and `EQUIPMENT_SLOTS` in global Ctrl+K search
- `src/backend/audit-service.ts` — replace external Gemini call with deterministic `analyzeCurrentPower` + `rankNextBestActions`
- `src/app/api/chat/route.ts` & `src/app/api/ai-advisor/route.ts` — switch to local-only ML/Rule Engine responses (zero external fetch)
- `src/frontend/components/ui/ThemeProvider.tsx` — 2-theme system (`"light" | "dark"`, default `"light"`, `sxs_v2_theme` with legacy migration)
- `src/app/globals.css` — Light-first 2-theme CSS variables & clean surface tokens
- `src/frontend/components/layout/AppShell.tsx` — Top Navbar only with 4 hover-expand icon items, Ctrl+K search, 2-state Light/Dark toggle; remove sidebar & `FloatingGameChat`
- `src/app/page.tsx` — Refresh Home Wiki Hub links to `/database`, `/qa`, `/agent`
- `src/app/database/page.tsx` — Unified 6-tab Wiki (`items`, `tier-list`, `codes`, `combos`, `equipment`, `guides`)
- `src/app/roadmap/page.tsx`, `src/app/classes/page.tsx`, `src/app/mechanics/page.tsx`, `src/app/faq/page.tsx`, `src/app/tools/page.tsx` — Clean `redirect(...)` to corresponding new hub tabs
- `tests/api-route.test.ts`, `tests/chat-api.test.ts`, `tests/backend.test.ts`, `tests/knowledge-rag.test.ts` — Update expectations to reflect zero-API local ML architecture

---

### Task 1: Expand Database Layer (`codes.ts`, `equipment.ts`, & Shared Types)

**Files:**
- Modify: `src/database/types.ts`
- Create: `src/database/codes.ts`
- Create: `src/database/equipment.ts`
- Modify: `src/database/index.ts`
- Test: `tests/knowledge-rag.test.ts`

**Interfaces:**
- Produces in `src/database/types.ts`:
  - `GiftCodeItem`: `{ id: string; code: string; rewards: string; status: "active" | "expired"; updatedAt: string; note?: string }`
  - `EquipmentSlotGuide`: `{ id: string; slotVi: string; slotEn: string; role: "offensive" | "defensive"; coreStat: string; substatPriority: string[]; resonanceTip: string; fakeCpTrap: string }`
  - `QaIntent = "build_combo" | "tier_list" | "codes" | "equipment_stats" | "gacha_resource" | "profile_advice" | "general"`
  - `AgentSnapshot`, `SnapshotDelta`, `NextBestAction`
- Produces in `src/database/index.ts`: exports `GIFT_CODES`, `CODE_REDEEM_STEPS`, `EQUIPMENT_SLOTS`.

- [ ] **Step 1: Write failing database tests**

Add assertions in `tests/knowledge-rag.test.ts` verifying:
- `GIFT_CODES.length >= 3` and every item has non-empty `code`, `rewards`, and valid `status`.
- `EQUIPMENT_SLOTS.length === 5` covering Vũ khí, Vũ khí phụ, Giày, Mũ, Áo.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx.cmd vitest run tests/knowledge-rag.test.ts`  
Expected: FAIL (missing exports `GIFT_CODES`, `EQUIPMENT_SLOTS`).

- [ ] **Step 3: Implement types, `src/database/codes.ts`, `src/database/equipment.ts`, and re-export in `src/database/index.ts`**

Populate `GIFT_CODES` with clearly dated Sword x Staff Funtap starter/community codes and `CODE_REDEEM_STEPS` (4 clear steps in Vietnamese). Populate `EQUIPMENT_SLOTS` with the exact 5-slot game rules (Vũ khí/Vũ khí phụ/Giày → Tinh Thông; Mũ → Kháng Nguyên Tố; Áo → Kháng Vật Lý).

- [ ] **Step 4: Run tests to verify pass**

Run: `npx.cmd vitest run tests/knowledge-rag.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/database/types.ts src/database/codes.ts src/database/equipment.ts src/database/index.ts tests/knowledge-rag.test.ts
git commit -m "feat(database): add giftcodes, 5-slot equipment guides, and ML/agent types"
```

---

### Task 2: Upgrade Knowledge Corpus & BM25 Retrieval + Global Search

**Files:**
- Modify: `src/backend/knowledge-rag.ts`
- Modify: `src/backend/search-engine.ts`
- Test: `tests/knowledge-rag.test.ts`
- Test: `tests/backend.test.ts`

**Interfaces:**
- Consumes: `GIFT_CODES`, `EQUIPMENT_SLOTS` from `@/database/index`.
- Produces in `src/backend/knowledge-rag.ts`:
  - `KnowledgeCorpusDoc`: `{ id: string; origin: string; title: string; source: string; content: string; passageText: string; href: string }`
  - `getKnowledgeCorpus(): KnowledgeCorpusDoc[]`
  - `KB_VERSION: string` (deterministic hash of corpus IDs & length)
  - `retrieveKnowledge(query: string, topK?: number): RetrievedKnowledge[]` (BM25 + bilingual synonym expansion + phrase boost)

- [ ] **Step 1: Write failing tests for BM25 corpus expansion & global search**

Add tests in `tests/knowledge-rag.test.ts` and `tests/backend.test.ts`:
- `getKnowledgeCorpus()` includes docs with `id` prefixes `code-` and `equip-` and `KB_VERSION` is a non-empty stable string.
- `retrieveKnowledge("code moi nhat nhap o dau")` ranks giftcode doc in top 2.
- `retrieveKnowledge("mu nen chon khang nguyen to hay vat ly")` ranks Mũ equipment doc in top 2.
- `retrieveKnowledge("")` returns `[]` without throwing.
- `searchWiki("giftcode")` returns matching code entries linking to `/database?tab=codes`.

- [ ] **Step 2: Run tests to verify failure**

Run: `npx.cmd vitest run tests/knowledge-rag.test.ts tests/backend.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Upgrade `src/backend/knowledge-rag.ts` and `src/backend/search-engine.ts`**

Add `GIFT_CODES`, `EQUIPMENT_SLOTS`, and `CLASS_BRANCHES` skill combo summaries into `buildKnowledgeIndex()`. Replace ad-hoc token addition with BM25 (`k1 = 1.5, b = 0.75`) combined with bilingual synonym expansion and phrase boost. Update `search-engine.ts` to index codes and equipment and point search result URLs to the new `/database?tab=...`, `/qa`, and `/agent` routes.

- [ ] **Step 4: Run tests to verify pass**

Run: `npx.cmd vitest run tests/knowledge-rag.test.ts tests/backend.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/backend/knowledge-rag.ts src/backend/search-engine.ts tests/knowledge-rag.test.ts tests/backend.test.ts
git commit -m "feat(backend): upgrade knowledge-rag to BM25 and index codes/equipment"
```

---

### Task 3: Pure Hybrid ML Engine (`ml-qa-engine.ts`: Intent Classifier, Cosine Similarity, RRF Fusion, Answer Composer)

**Files:**
- Create: `src/backend/ml-qa-engine.ts`
- Test: `tests/ml-qa-engine.test.ts`

**Interfaces:**
- Consumes: `getKnowledgeCorpus`, `retrieveKnowledge`, `normalizeQuestionKey` from `./knowledge-rag`; `analyzeCurrentPower` from `@/extensions/power-audit`.
- Produces in `src/backend/ml-qa-engine.ts`:
  - `classifyIntent(query: string): QaIntent`
  - `cosineSimilarity(a: ArrayLike<number>, b: ArrayLike<number>): number`
  - `fuseRankingsRRF(lexicalIds: string[], semanticScores: Array<{ id: string; score: number }>, k?: number): Array<{ id: string; rrfScore: number; semanticScore: number }>`
  - `composeMlAnswer(input: { question: string; semanticScores?: Array<{ id: string; score: number }>; profile?: Partial<PowerAuditInput>; latencyMs?: number }): MlQaResponse`

- [ ] **Step 1: Write failing unit tests in `tests/ml-qa-engine.test.ts`**

Pin these exact behaviors:
- `classifyIntent("combo skill thuat si t3")` → `"build_combo"`
- `classifyIntent("code moi nhat hom nay")` → `"codes"`
- `classifyIntent("ao thu nao manh nhat tier s")` → `"tier_list"`
- `classifyIntent("acc minh cap 75 lc 1.2m nen lam gi")` → `"profile_advice"`
- `cosineSimilarity([1, 0], [1, 0])` === `1`, `cosineSimilarity([1, 0], [0, 1])` === `0`, zero-vector returns `0` (no `NaN`).
- `fuseRankingsRRF` boosts documents ranked high by both lexical BM25 and semantic vectors above single-source hits.
- `composeMlAnswer` with `semanticScores` provided returns `mode: "onnx_hybrid"`, non-empty `answerMarkdown`, `citations`, and `relatedQuestions`.
- `composeMlAnswer` without `semanticScores` (fallback mode) returns `mode: "bm25_instant"` cleanly; empty query returns helpful guidance without throwing.
- `composeMlAnswer` with `profile` + personal query injects Rule Engine `lcVerdictSummary` and top action into `answerMarkdown`.

- [ ] **Step 2: Run test to verify failure**

Run: `npx.cmd vitest run tests/ml-qa-engine.test.ts`  
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `src/backend/ml-qa-engine.ts`**

Keep the module 100% pure TypeScript with zero browser/ONNX imports. Implement weighted keyword/pattern intent scoring, safe cosine similarity, RRF (`1 / (k + rank)` with `k = 60`), and structured Markdown composition tailored per `QaIntent` with clickable Wiki citations and 3 contextual follow-up suggestions.

- [ ] **Step 4: Run test to verify pass**

Run: `npx.cmd vitest run tests/ml-qa-engine.test.ts`  
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/backend/ml-qa-engine.ts tests/ml-qa-engine.test.ts
git commit -m "feat(backend): add pure Hybrid ML Q&A ranker, intent classifier, and composer"
```

---

### Task 4: Agent Progress Tracker (`agent-tracker.ts`) & Retire External Gemini API

**Files:**
- Create: `src/extensions/agent-tracker.ts`
- Modify: `src/backend/audit-service.ts`
- Modify: `src/app/api/chat/route.ts`
- Modify: `src/app/api/ai-advisor/route.ts`
- Delete or slim: `src/backend/gemini-advisor.ts` (remove all `generativelanguage.googleapis.com` fetch code)
- Test: `tests/agent-tracker.test.ts`
- Modify: `tests/api-route.test.ts`, `tests/chat-api.test.ts`

**Interfaces:**
- Consumes: `analyzeCurrentPower` from `./power-audit`; `composeMlAnswer` from `@/backend/ml-qa-engine`.
- Produces in `src/extensions/agent-tracker.ts`:
  - `createSnapshot(input: PowerAuditInput, label?: string): AgentSnapshot`
  - `appendSnapshot(history: AgentSnapshot[], next: AgentSnapshot, maxItems?: number): AgentSnapshot[]` (default `maxItems = 30`)
  - `computeSnapshotDelta(previous: AgentSnapshot | null, current: AgentSnapshot): SnapshotDelta | null`
  - `rankNextBestActions(input: PowerAuditInput, report: PowerAuditReport): NextBestAction[]` (returns top 3–5 sorted descending by `impactScore` 0–100)
  - `parseSnapshotsSafe(rawJson: string | null): AgentSnapshot[]` (handles corrupted JSON safely)

- [ ] **Step 1: Write failing tests in `tests/agent-tracker.test.ts`**

Pin these behaviors:
- `appendSnapshot` caps history at 30 newest items.
- `computeSnapshotDelta(null, current)` returns `null`.
- `computeSnapshotDelta(prev, curr)` computes exact signed deltas (including negative LC delta when gear swapped, no `NaN`).
- `rankNextBestActions` returns 3–5 sorted actions (`impactScore` strictly descending, within `0..100`) and prioritizes critical warnings (e.g. low Crit / low Accuracy / T2 hoarding) above minor optimizations.
- `parseSnapshotsSafe("{broken json")` returns `[]` without throwing.

- [ ] **Step 2: Run test to verify failure**

Run: `npx.cmd vitest run tests/agent-tracker.test.ts`  
Expected: FAIL.

- [ ] **Step 3: Implement `src/extensions/agent-tracker.ts` and refactor `audit-service.ts`, `/api/chat`, `/api/ai-advisor`**

Remove all Gemini REST API calls and `GEMINI_API_KEY` dependencies. Update `audit-service.ts` to run `analyzeCurrentPower` + `rankNextBestActions` deterministically. Update `/api/chat` and `/api/ai-advisor` to use `composeMlAnswer` and `runPowerAuditLocal` (0 external network calls) and update `tests/api-route.test.ts` and `tests/chat-api.test.ts` accordingly.

- [ ] **Step 4: Run full test suite**

Run: `npx.cmd vitest run`  
Expected: PASS (all test files green).

- [ ] **Step 5: Commit**

```powershell
git add src/extensions/agent-tracker.ts src/backend/ src/app/api/ tests/
git commit -m "feat(agent): add snapshot tracker, Next Best Actions, and remove Gemini API"
```

---

### Task 5: Browser ONNX/WASM Semantic Embedding Worker & `useLocalMlEngine` Hook

**Files:**
- Modify: `package.json` (install `@huggingface/transformers`)
- Modify: `next.config.ts` (exclude `sharp` and `onnxruntime-node` from client/webpack bundles)
- Create: `src/frontend/workers/ml-embedding.worker.ts`
- Create: `src/frontend/hooks/useLocalMlEngine.ts`

**Interfaces:**
- Consumes: `getKnowledgeCorpus`, `KB_VERSION` from `@/backend/knowledge-rag`; `composeMlAnswer`, `cosineSimilarity` from `@/backend/ml-qa-engine`.
- Produces in `src/frontend/hooks/useLocalMlEngine.ts`:
  - `useLocalMlEngine()` returning `{ status: "idle" | "loading" | "ready" | "fallback", progressPct: number, statusMessage: string, preload: () => void, ask: (question: string, profile?: Partial<PowerAuditInput>) => Promise<MlQaResponse> }`.

- [ ] **Step 1: Install `@huggingface/transformers` and configure `next.config.ts`**

Run: `npm.cmd install @huggingface/transformers`  
Configure `next.config.ts` webpack aliases (`sharp$: false`, `onnxruntime-node$: false`) so Next.js 15 builds cleanly without pulling native Node binaries.

- [ ] **Step 2: Implement `src/frontend/workers/ml-embedding.worker.ts`**

Implement Web Worker message protocol (`init`, `embed_query`):
- Lazy-load `pipeline("feature-extraction", "Xenova/multilingual-e5-small", { dtype: "q8", progress_callback })`.
- Check IndexedDB (`sxs_ml_vectors_v1`) for cached vectors matching `KB_VERSION`; if missing/stale, embed all `passage: ${doc.passageText}` entries with `{ pooling: "mean", normalize: true }` and persist to IndexedDB.
- On `embed_query`, embed `query: ${text}`, score against all cached vectors via `cosineSimilarity`, and return top-12 `{ id, score }[]`.
- Wrap all init/inference in `try/catch` and post `{ type: "error" }` on failure so the hook degrades cleanly to `"fallback"`.

- [ ] **Step 3: Implement `src/frontend/hooks/useLocalMlEngine.ts`**

Instantiate the worker via `new Worker(new URL("../workers/ml-embedding.worker.ts", import.meta.url), { type: "module" })` inside a client-only guard. If `status !== "ready"` (still loading or `"fallback"`), `ask()` returns `composeMlAnswer({ question, profile })` immediately (`mode: "bm25_instant"`). When `status === "ready"`, `ask()` awaits worker `embed_query` (with a 2500ms safety timeout) and calls `composeMlAnswer({ question, semanticScores, profile })` (`mode: "onnx_hybrid"`).

- [ ] **Step 4: Verify TypeScript & Next.js build**

Run: `npx.cmd tsc --noEmit` and `npm.cmd run build`  
Expected: Both exit 0 with zero errors.

- [ ] **Step 5: Commit**

```powershell
git add package.json package-lock.json next.config.ts src/frontend/workers/ml-embedding.worker.ts src/frontend/hooks/useLocalMlEngine.ts
git commit -m "feat(ml): add browser ONNX/WASM semantic embedding worker and React hook"
```

---

### Task 6: Light-First 2-Theme System & Icon-Only Hover-Expand Top Navbar

**Files:**
- Modify: `src/frontend/components/ui/ThemeProvider.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/frontend/components/layout/AppShell.tsx`
- Modify: `src/app/layout.tsx` (set initial `data-theme="light"` to prevent dark flash)
- Remove unused: `src/frontend/components/chat/FloatingGameChat.tsx` (only after removing its import from `AppShell.tsx`)

**Interfaces:**
- Produces in `ThemeProvider.tsx`: `AppTheme = "light" | "dark"`, `useAppTheme(): { theme: AppTheme; setTheme: (t: AppTheme) => void; toggleTheme: () => void }`.

- [ ] **Step 1: Update `ThemeProvider.tsx`, `src/app/layout.tsx`, and `src/app/globals.css`**

- Simplify `AppTheme` to `"light" | "dark"`, default `"light"`, key `sxs_v2_theme` (if `sxs_v1_theme` is `"dark"`, migrate to `"dark"`; otherwise `"light"`).
- Rewrite `globals.css` around Light-first `:root` / `[data-theme="light"]` tokens (alabaster `#f8fafc` background, `#ffffff` surfaces, `#0f172a` ink, `#b45309` amber & `#1d4ed8` blue accents) and clean `[data-theme="dark"]` charcoal tokens. Keep backward-compatible utility overrides minimal so existing sub-components remain readable in both modes.

- [ ] **Step 2: Redesign `AppShell.tsx` to Icon-Only Hover-Expand Top Navbar**

- Remove the desktop `<aside>` sidebar and `<FloatingGameChat />`.
- Top sticky header (`h-16`) with:
  - Left: `SWORD x STAFF` brand link.
  - Center: 4 nav items (`Trang chủ` `/`, `Dữ liệu` `/database`, `Q&A` `/qa`, `Agent` `/agent`) rendered as compact icon pills (`group relative flex items-center`). At rest: icon only. On `group-hover` / `group-focus-visible`: label smoothly slides open beside the icon (`max-w-0 opacity-0 group-hover:max-w-[110px] group-hover:opacity-100 group-hover:ml-2 transition-all duration-200 overflow-hidden whitespace-nowrap`). Active item shows subtle accent border/dot.
  - Right: Compact `Ctrl K` search trigger + single 2-state Light/Dark toggle button (`Sun` / `Moon`).
  - Mobile (`< md`): 4-column bottom nav bar for touch devices.

- [ ] **Step 3: Verify typecheck & build**

Run: `npx.cmd tsc --noEmit` and `npm.cmd run build`  
Expected: PASS.

- [ ] **Step 4: Commit**

```powershell
git add src/frontend/components/ui/ThemeProvider.tsx src/app/globals.css src/app/layout.tsx src/frontend/components/layout/AppShell.tsx
git rm src/frontend/components/chat/FloatingGameChat.tsx
git commit -m "feat(ui): switch to light-first 2-theme system and hover-expand top navbar"
```

---

### Task 7: Unified Wiki Database Hub (`/database`) & Home Wiki Hub (`/`)

**Files:**
- Create: `src/frontend/components/database/CodesPanel.tsx`
- Create: `src/frontend/components/database/TierListPanel.tsx`
- Create: `src/frontend/components/database/EquipmentPanel.tsx`
- Create: `src/frontend/components/database/GuidesPanel.tsx`
- Modify: `src/app/database/page.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/roadmap/page.tsx`, `src/app/classes/page.tsx`, `src/app/mechanics/page.tsx` (redirect to `/database?tab=...`)

**Interfaces:**
- Consumes: `GIFT_CODES`, `CODE_REDEEM_STEPS`, `EQUIPMENT_SLOTS`, `FANTOMONS`, `CLASS_BRANCHES`, `RELICS_AND_TREASURES`, `ROADMAP_PHASES`, `DAMAGE_LAYERS`, `useLocalStorage`.
- Produces: 6 tabbed views in `/database`: `items`, `tier-list`, `codes`, `combos`, `equipment`, `guides`.

- [ ] **Step 1: Build `CodesPanel.tsx`, `TierListPanel.tsx`, `EquipmentPanel.tsx`, and `GuidesPanel.tsx`**

- `CodesPanel`: displays `GIFT_CODES` with Active/Expired badge, 1-click Copy button (with copied feedback), "Đã dùng" toggle saved to `localStorage` (`sxs_v2_used_codes`), and `CODE_REDEEM_STEPS`.
- `TierListPanel`: filterable S/A/B tier matrix across Ảo Thú, Nghề (T1–T4 / F2P), and Cổ Vật Thần Thoại.
- `EquipmentPanel`: 5-slot table/cards from `EQUIPMENT_SLOTS` highlighting Tinh Thông vs Kháng Nguyên Tố / Kháng Vật Lý and fake-CP traps.
- `GuidesPanel`: consolidates Lộ trình T1–T4 and 4 Tầng Sát Thương & ROI cleanly inside `/database?tab=guides`.

- [ ] **Step 2: Wire `/database`, update `/` Home Wiki Hub, and add legacy redirects**

- Update `src/app/database/page.tsx` to render all 6 tabs driven by `?tab=...` query param (reusing `ClassTierBuildExplorer` inside `combos`).
- Update `src/app/page.tsx` quick-access cards to point cleanly to `/database?tab=...`, `/qa`, and `/agent`, styled for Light-first theme.
- Replace `/roadmap`, `/classes`, `/mechanics` page bodies with `redirect("/database?tab=guides")` / `redirect("/database?tab=combos")`.

- [ ] **Step 3: Verify typecheck & build**

Run: `npx.cmd tsc --noEmit` and `npm.cmd run build`  
Expected: PASS.

- [ ] **Step 4: Commit**

```powershell
git add src/frontend/components/database/ src/app/database/ src/app/page.tsx src/app/roadmap/ src/app/classes/ src/app/mechanics/
git commit -m "feat(wiki): unify Database hub with Codes, Tier List, Equipment, Combos, and Guides"
```

---

### Task 8: Dedicated Q&A ML Page (`/qa`) & Agent Progress Tracker Page (`/agent`)

**Files:**
- Create: `src/frontend/components/qa/QaWorkspace.tsx`
- Create: `src/app/qa/page.tsx`
- Create: `src/frontend/components/agent/AgentWorkspace.tsx`
- Create: `src/app/agent/page.tsx`
- Modify: `src/app/faq/page.tsx` (redirect to `/qa?tab=faq`)
- Modify: `src/app/tools/page.tsx` (redirect to `/agent`)
- Clean up unused image-upload state in `src/frontend/components/tools/PowerAuditPanel.tsx` if still referenced, or supersede it cleanly in `AgentWorkspace.tsx`.

**Interfaces:**
- `QaWorkspace.tsx` consumes `useLocalMlEngine`, `FAQ_ITEMS`, `GLOSSARY_TERMS`, and reads saved Agent profile from `localStorage` (`sxs_v1_power_audit`) so users can toggle "Dùng hồ sơ Agent của tôi" in Q&A.
- `AgentWorkspace.tsx` consumes `analyzeCurrentPower`, `createSnapshot`, `appendSnapshot`, `computeSnapshotDelta`, `rankNextBestActions`, `parseSnapshotsSafe`, plus existing `AccountThresholdsPanel`, `DailyChecklistPanel`, `SpdAndTreasurePanel`.

- [ ] **Step 1: Build `QaWorkspace.tsx` and `/qa/page.tsx`**

- Top sub-tabs: `Hỏi đáp ML`, `FAQ phổ biến`, `Từ điển Việt–Anh`.
- ML Status bar showing ONNX model state (`Sẵn sàng: ONNX Semantic + BM25`, `Đang tải mô hình ML lần đầu: XX% — đang dùng BM25 tức thì`, or `Chế độ nhanh BM25`), with 0 blocking.
- Clean chat thread rendering structured Markdown answers, clickable Wiki source citations, latency badge (`ms`), and 3 clickable follow-up chips. Zero image upload controls.

- [ ] **Step 2: Build `AgentWorkspace.tsx` and `/agent/page.tsx`**

- Top sub-tabs: `Trợ Lý Tiến Độ (Agent)`, `Mốc Tài Khoản`, `Checklist Ngày`, `Tính SPD & Bí Bảo`.
- In `Trợ Lý Tiến Độ`:
  - Quick-fill presets (Tân thủ T1, Trung cấp T2, Cuối game T3/T4) + structured form for Level, LC, Class, 5-slot Equipment notes, and Inventory/Gacha resources (no image upload).
  - **"Lưu mốc & Phân tích"** button appends a snapshot to `sxs_v2_agent_snapshots` (max 30), displays **So sánh với mốc trước** (delta Level, LC, Crit%, Accuracy%, SPD, warnings resolved), and renders the top 3–5 **Next Best Actions** sorted by Impact Score with clear reasoning and concrete next step.
  - Collapsible snapshot history list with delete/clear controls.

- [ ] **Step 3: Add redirects on `/faq` and `/tools` and run full verification gate**

Run:
1. `npx.cmd vitest run`
2. `npx.cmd tsc --noEmit`
3. `npm.cmd run build`

Expected: All 3 commands pass with exit code 0 and zero errors.

- [ ] **Step 4: Commit**

```powershell
git add src/frontend/components/qa/ src/frontend/components/agent/ src/app/qa/ src/app/agent/ src/app/faq/ src/app/tools/
git commit -m "feat(qa,agent): add on-device ML Q&A workspace and Agent snapshot tracker"
```
