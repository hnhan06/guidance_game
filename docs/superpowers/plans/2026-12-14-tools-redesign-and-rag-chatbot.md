# `/tools` Stat Benchmark Redesign & Self-Learning Game-RAG Chatbot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `/tools` with verified per-stat sufficiency gauges (`Thiếu / Đạt chuẩn / Dư / LC Ảo`) and a 3-stage CP recovery roadmap, and ship a global, zero-truncation streaming Game-RAG Chatbot with a 2-tier self-learning Q&A cache.

**Architecture:** Preserve the 4-layer modular architecture (`src/database/` → `src/extensions/` → `src/backend/` → `src/frontend/` → thin `src/app/`). Add verified community knowledge chunks (Prydwen, TapTap, Reddit, Bahamut, VN veteran guide) in `database`, deterministic per-stat benchmarks and CP recovery stages in `extensions`, accent-insensitive bilingual RAG + anti-pollution Q&A cache + Gemini SSE streaming (`maxOutputTokens: 4096`, `thinkingBudget: 0` fallback) in `backend`, and a 2-tier `/tools` panel plus lazy-loaded global `FloatingGameChat` drawer in `frontend`.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Vitest 3, native `fetch` SSE (`streamGenerateContent?alt=sse`), zero new runtime npm dependencies.

**Spec:** [2026-12-14-tools-redesign-and-rag-chatbot-design.md](file:///e:/AI%20thực%20chiến/sxs/docs/superpowers/specs/2026-12-14-tools-redesign-and-rag-chatbot-design.md)

## Global Constraints

- **4-Layer Separation:** Pure game data in `src/database/`; pure deterministic math in `src/extensions/`; RAG/Gemini/streaming in `src/backend/`; UI/hooks in `src/frontend/`; thin routes in `src/app/`.
- **Windows CLI:** Always run `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, and `npm.cmd run build` (never `npm`/`npx` `.ps1` shims). Stop any running `next dev` before `next build` if `.next` is locked.
- **Zero New Dependencies:** Use native Web Streams / `ReadableStream` SSE and in-process TypeScript RAG; do not add vector DB or AI SDK packages.
- **Gemini Hardening:** Pass API key via `x-goog-api-key` header only (never `?key=`); candidate model fallback chain (`gemini-flash-latest` → `gemini-3-flash-preview` → `gemini-3.1-flash-lite`); `maxOutputTokens: 4096`; shared deadline budget with `clearTimeout` in `finally`; short-circuit on `401/403`.
- **Zero-Storage Ephemeral Media:** Images stay in RAM only, validated client & server (`<= 3` images, valid MIME & base64, total base64 `<= 3_500_000` bytes), cleared only on successful response.
- **UI/UX Guardrails:** Preserve 3-theme CSS variables (`default`, `dark`, `light`), `−`/`+` numeric steppers, lazy-load `FloatingGameChat` with `next/dynamic(..., { ssr: false })`, keep `useLocalStorage` updaters pure.

## Review Focus

1. **Thinking-model rejection of `thinkingConfig`:** If a candidate model rejects `thinkingConfig: { thinkingBudget: 0 }` with HTTP `400`, the client must retry that model without `thinkingConfig` (keeping `maxOutputTokens: 4096`) rather than dropping straight to fallback. *(Pinned in Task 4)*
2. **Cache pollution from personal stats or images:** Questions containing personal CP/level numbers (e.g. `"mình cấp 55 lực chiến 195k"`, `"acc của tôi"`, `"so sánh 2 món này"`) or attached screenshots must NEVER be cached as general Q&A. *(Pinned in Task 3)*
3. **Zero / extreme stat inputs on `/tools`:** `bossSpd = 0`, `combatPower = 0`, `critRatePct = 0`, or Knight with `blockRatePct = 100` (exact boundary `<= 100` vs `> 100`) must produce valid, non-`NaN` benchmark gauges without crashing. *(Pinned in Task 2)*
4. **Malformed SSE chunks / aborted streams:** Partial or malformed JSON lines from upstream Gemini SSE must be safely buffered/ignored, and `AbortController` timers must always be cleared in `finally`. *(Pinned in Task 4)*
5. **`forceRefresh: true` cache bypass:** Clicking `"Hỏi lại AI mới nhất"` must bypass both browser `localStorage` cache, warm server RAM cache, and static direct-hit match to query live Gemini. *(Pinned in Task 4)*

---

### Task 1: Add Types & Verified Community Knowledge Base

**Files:**
- Modify: `src/database/types.ts:290-319`
- Create: `src/database/knowledge-base.ts`
- Modify: `src/database/index.ts`

**Interfaces:**
- Consumes: Existing `TierId`, `ClassBranchSlug`, `PowerAuditInput`, `PowerAuditReport` in `src/database/types.ts`.
- Produces:
  - `StatBenchmarkStatus = "critical_low" | "low" | "optimal" | "excess" | "wasted"`
  - `StatBenchmarkItem { id: string; label: string; currentDisplay: string; targetDisplay: string; status: StatBenchmarkStatus; statusLabel: string; fillPct: number; sourceNote: string; actionTip: string; }`
  - `CpRecoveryStage { stage: 1 | 2 | 3; title: string; badge: string; actions: string[]; }`
  - `PowerAuditReport` extended with `statBenchmarks: StatBenchmarkItem[]` and `cpRecoveryPlan: CpRecoveryStage[]`
  - `VerifiedKnowledgeChunk { id: string; topic: string; title: string; source: string; keywords: string[]; directAnswer: string; details: string; }`
  - `ChatMessage`, `ChatSourceType`, `LearnedQaEntry`, `ChatRequestPayload`
  - `VERIFIED_KNOWLEDGE_CHUNKS: VerifiedKnowledgeChunk[]` exported from `src/database/knowledge-base.ts` and re-exported in `src/database/index.ts`.

- [ ] **Step 1: Extend `src/database/types.ts`**
  Add `StatBenchmarkStatus`, `StatBenchmarkItem`, `CpRecoveryStage`, `VerifiedKnowledgeChunk`, `ChatSourceType`, `ChatMessage`, `LearnedQaEntry`, `ChatRequestPayload`, and add `statBenchmarks` + `cpRecoveryPlan` fields to `PowerAuditReport`.
- [ ] **Step 2: Create `src/database/knowledge-base.ts`**
  Author 10+ concise, source-cited `VerifiedKnowledgeChunk` entries covering:
  - Attack resolution order (`Né → Chặn → Chí Mạng`) & why Accuracy unlocks Crit (`Prydwen / TapTap / Reddit`).
  - 3-Pillar CP model (`Tứ Duy ảo` vs `Chỉ số đặc biệt thực` vs `Kỹ năng & Ảo Thú`, `8 SPD ≈ 25 LC`) (`TapTap / Bahamut`).
  - Fantomon passive distribution (`100% Main / 50% Sub ×3 / 20% Collection`) & Mythic evolution (`60 + 60` Crystals past Lv 108; `Nyxarchon`, `Pandarial`, `Aegiswing`) (`Prydwen`).
  - Relic 1-element rule & Resonance milestones (`Prydwen / Reddit / Cẩm nang VN`).
  - Micaela free stat transfer & 5-slot gear base stats (Weapon/Off-hand/Boots = Mastery; Helmet = Elemental RES; Armor = Physical RES; 2 resistance sets for pushing stages) (`TapTap / Cẩm nang VN`).
  - Fast CP recovery levers when CP < 95% (Relics, Gems 1.5x tier rule, Fantomon layout, Cart Wood/Stone +10–15 levels, Auction House surplus selling, 6-run Dungeon stacking).
  - Class stat priorities (Sorcerer, Duelist, Sage, Knight) & T1–T4 Crit/Accuracy/Mastery benchmarks.
- [ ] **Step 3: Export `VERIFIED_KNOWLEDGE_CHUNKS` in `src/database/index.ts`**
- [ ] **Step 4: Verify TypeScript compilation**
  Run: `npx.cmd tsc --noEmit`
  Expected: Temporarily fails ONLY in `src/extensions/power-audit.ts` until Task 2 returns `statBenchmarks` and `cpRecoveryPlan`.

---

### Task 2: Per-Stat Benchmark Gauges & 3-Stage CP Recovery Plan

**Files:**
- Modify: `src/extensions/power-audit.ts`
- Test: `tests/extensions.test.ts`

**Interfaces:**
- Consumes: `StatBenchmarkItem`, `CpRecoveryStage`, `PowerAuditInput`, `PowerAuditReport` from `src/database/types.ts`; `LC_BENCHMARKS`, `CLASS_BRANCHES`.
- Produces: `analyzeCurrentPower(rawInput: PowerAuditInput): PowerAuditReport` returning populated `statBenchmarks` and `cpRecoveryPlan`.

- [ ] **Step 1: Write failing unit tests in `tests/extensions.test.ts`**
  Add tests asserting:
  1. Sorcerer Lv 55 (T2) with `combatPower: 195000`, `critRatePct: 1.6`, `accuracyPct: 10`, `healBuffPct: 10.2`, `elementalMasteryFlat: 728`, `elementalResFlat: 0`, `physicalResFlat: 0` produces:
     - `statBenchmarks` containing `lc` (`low`), `crit` (`critical_low`), `accuracy` (`low`), `mastery` (`optimal`), `heal_wasted` (`wasted`), `resistance` (`critical_low`).
     - `cpRecoveryPlan` with 3 stages (`stage: 1, 2, 3`) containing actionable Micaela / Fantomon `100%/50%/20%` / Relic 1-element / Cart Wood & Stone steps.
  2. Knight with `blockRatePct: 100` (boundary) flags `block` as `critical_low`, while `blockRatePct: 105` flags `block` as `optimal`.
  3. Zero/extreme inputs (`bossSpd: 0`, `combatPower: 0`, `playerSpd: 0`) produce finite `fillPct` (`0–100`) and zero `NaN` values.
  4. High-SPD player (`playerSpd: 2500`, `bossSpd: 1000`, ratio `2.5x`) flags `spd` as `excess` with `8 SPD ≈ 25 LC` warning.
- [ ] **Step 2: Run Vitest to confirm new tests fail**
  Run: `npx.cmd vitest run tests/extensions.test.ts`
  Expected: FAIL (`statBenchmarks` / `cpRecoveryPlan` undefined).
- [ ] **Step 3: Implement `buildStatBenchmarks(...)` and `buildCpRecoveryPlan(...)` in `src/extensions/power-audit.ts`**
  Follow the exact Tier × Class benchmark bands from Spec Section 3 and attach to `analyzeCurrentPower` return object.
- [ ] **Step 4: Run Vitest & TypeScript check**
  Run: `npx.cmd vitest run tests/extensions.test.ts; npx.cmd tsc --noEmit`
  Expected: PASS (all tests green, 0 TS errors).
- [ ] **Step 5: Commit**
  ```powershell
  git add src/database/types.ts src/database/knowledge-base.ts src/database/index.ts src/extensions/power-audit.ts tests/extensions.test.ts
  git commit -m "feat(tools): add verified stat benchmarks and 3-stage CP recovery plan"
  ```

---

### Task 3: Local RAG Retrieval & Anti-Pollution Q&A Cache Engine

**Files:**
- Create: `src/backend/knowledge-rag.ts`
- Create: `tests/knowledge-rag.test.ts`

**Interfaces:**
- Consumes: `VERIFIED_KNOWLEDGE_CHUNKS`, `CLASS_BRANCHES`, `ROADMAP_STAGES`, `FANTOMONS`, `RELICS`, `MECHANICS`, `FAQ_ITEMS` from `src/database/`.
- Produces:
  - `normalizeQuestionKey(text: string): string`
  - `retrieveKnowledge(query: string, topK?: number): Array<{ id: string; title: string; source: string; content: string; score: number }>`
  - `findDirectKnowledgeMatch(query: string): { id: string; title: string; source: string; answer: string; score: number } | null`
  - `isCacheableGeneralQuestion(question: string, hasImages: boolean): boolean`
  - `getServerCachedAnswer(question: string): { answer: string; createdAt: number } | null`
  - `setServerCachedAnswer(question: string, answer: string): void`
  - `clearServerCache(): void` (for deterministic tests)

- [ ] **Step 1: Write failing tests in `tests/knowledge-rag.test.ts`**
  Assert:
  1. Accent-insensitive + bilingual synonyms: `"chinh xac chong boss chan the nao"` and `"accuracy vs block crit"` both retrieve the attack resolution chunk (`Né → Chặn → Chí Mạng`) with top rank.
  2. `findDirectKnowledgeMatch("ảo thú nên xếp ô chính phụ thế nào")` returns a high-confidence static match (`100% / 50% / 20%`, source `Prydwen`).
  3. `isCacheableGeneralQuestion` returns `false` when:
     - `hasImages === true`
     - Question contains personal profile cues (`"cấp 55"`, `"195k"`, `"acc của tôi"`, `"mình đang"`, `"so sánh 2 món này"`, `"trang bị của mình"`).
     - Question is too short (`< 8` chars) or too long (`> 260` chars).
     Returns `true` for general game questions (`"Nên đổi Nyxarchon hay Pandarial trước?"`).
  4. Warm server RAM cache stores and retrieves by `normalizeQuestionKey` (case/accent/punctuation insensitive) and caps size at 100 entries.
- [ ] **Step 2: Run Vitest to confirm failure**
  Run: `npx.cmd vitest run tests/knowledge-rag.test.ts`
  Expected: FAIL (module not found).
- [ ] **Step 3: Implement `src/backend/knowledge-rag.ts`**
  Build lightweight normalized token + bilingual synonym map (`crit`/`chí mạng`/`hội tâm`, `accuracy`/`chính xác`/`chuẩn xác`, `fantomon`/`ảo thú`/`pet`, `relic`/`cổ vật`, `cp`/`lc`/`lực chiến`, `spd`/`tốc độ`, `block`/`chặn`, `mastery`/`tinh thông`), weighted scoring over static chunks + database collections, strict anti-pollution regex check, and bounded `Map` LRU cache (max 100).
- [ ] **Step 4: Run Vitest to verify pass**
  Run: `npx.cmd vitest run tests/knowledge-rag.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  ```powershell
  git add src/backend/knowledge-rag.ts tests/knowledge-rag.test.ts
  git commit -m "feat(rag): add local bilingual knowledge retrieval and anti-pollution Q&A cache"
  ```

---

### Task 4: Non-Truncating Gemini SSE Streaming & `/api/chat` Route

**Files:**
- Modify: `src/backend/gemini-advisor.ts`
- Create: `src/app/api/chat/route.ts`
- Create: `tests/chat-api.test.ts`
- Modify: `tests/backend.test.ts` (verify updated `maxOutputTokens: 4096`)

**Interfaces:**
- Consumes: `retrieveKnowledge`, `findDirectKnowledgeMatch`, `isCacheableGeneralQuestion`, `getServerCachedAnswer`, `setServerCachedAnswer` from `src/backend/knowledge-rag.ts`; `analyzeCurrentPower` from `src/extensions/power-audit.ts`; `ChatRequestPayload` from `src/database/types.ts`.
- Produces:
  - `generateGeminiAdvice(...)` in `src/backend/gemini-advisor.ts` upgraded to `maxOutputTokens: 4096` + `thinkingConfig: { thinkingBudget: 0 }` (retry without `thinkingConfig` on HTTP 400).
  - `streamGameChat(params)` in `src/backend/gemini-advisor.ts` yielding SSE events (`meta`, `delta`, `done`) over `streamGenerateContent?alt=sse`.
  - `POST /api/chat` in `src/app/api/chat/route.ts` returning `text/event-stream` with `source: "knowledge_base" | "cache" | "gemini" | "fallback"` and `cacheable: boolean`.

- [ ] **Step 1: Write failing tests in `tests/chat-api.test.ts`**
  Assert:
  1. Malformed JSON returns `400`; empty question without images returns `400`; total base64 images `> 3_500_000` returns `400`.
  2. General question matching verified static knowledge (e.g. `"thứ tự tính sát thương né chặn chí mạng"`) returns `200` SSE stream with `source: "knowledge_base"` and **0 upstream `fetch` calls**.
  3. Second request for a newly answered general question hits `source: "cache"` with **0 upstream `fetch` calls**; passing `forceRefresh: true` bypasses cache and calls Gemini.
  4. When Gemini returns HTTP `400` on `thinkingConfig`, client retries same model without `thinkingConfig` (keeping `maxOutputTokens: 4096` and `x-goog-api-key` header) and streams all text chunks without truncation.
  5. Partial/split SSE lines across chunks are buffered cleanly; missing `GEMINI_API_KEY` falls back cleanly to Local RAG + Rule Engine (`source: "fallback"`).
- [ ] **Step 2: Run Vitest to confirm failure**
  Run: `npx.cmd vitest run tests/chat-api.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Upgrade `src/backend/gemini-advisor.ts` and create `src/app/api/chat/route.ts`**
  - Update `maxOutputTokens` to `4096` and add `thinkingConfig: { thinkingBudget: 0 }` with clean 400-retry without `thinkingConfig`.
  - Implement `streamGameChat` using `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, header `x-goog-api-key`, shared deadline `AbortController`, `clearTimeout` in `finally`, and line-buffered SSE parser.
  - Implement `POST /api/chat` with strict input validation, cache/static direct-hit short-circuit (unless `forceRefresh`), Gemini SSE streaming, and automatic server RAM cache write on completion when `isCacheableGeneralQuestion` is true.
- [ ] **Step 4: Run all tests & typecheck**
  Run: `npx.cmd vitest run; npx.cmd tsc --noEmit`
  Expected: All test files PASS, 0 TS errors.
- [ ] **Step 5: Commit**
  ```powershell
  git add src/backend/gemini-advisor.ts src/app/api/chat/route.ts tests/chat-api.test.ts tests/backend.test.ts
  git commit -m "feat(chat): add non-truncating Gemini SSE streaming and 0-API RAG cache route"
  ```

---

### Task 5: Redesign `/tools` (`PowerAuditPanel.tsx`) — 2-Tier Inputs, Stat Gauges & CP Recovery Plan

**Files:**
- Modify: `src/frontend/components/tools/PowerAuditPanel.tsx`

**Interfaces:**
- Consumes: `analyzeCurrentPower` returning `statBenchmarks` & `cpRecoveryPlan`; dispatches custom browser event `window.dispatchEvent(new CustomEvent("sxs:open-chat", { detail?: { prompt?: string } }))` so clicking `"Hỏi Cố Vấn AI"` opens `FloatingGameChat` pre-synced with the current `sxs_power_audit_v3` profile.
- Produces: Clean 2-tier `/tools` stat auditor with visual `Thiếu / Đạt chuẩn / Dư / LC Ảo` gauges and 3-stage CP Recovery Roadmap.

- [ ] **Step 1: Refactor `PowerAuditPanel.tsx` input layout into 2 tiers**
  - **Tầng 1 (Luôn hiện — 8 chỉ số cốt lõi với nút `−`/`+`):** Cấp độ, Lực Chiến, Nghề, Công, Tốc Độ (Bạn & Boss), Tỷ Lệ Chí Mạng %, Chính Xác %, Tinh Thông (NT/VL theo nghề) hoặc Tỷ Lệ Chặn % (Kỵ Sĩ).
  - **Tầng 2 (Thu gọn mặc định — nút "Mở rộng chỉ số phụ, Kháng NT/VL & 5 hệ Hòa Hợp"):** Thủ, HP, ST Chí Mạng %, BUFF ST %, Tăng ST Với Quái Vật %, BUFF Trị Liệu %, Trúng/Kháng Hiệu Quả, Kháng NT/VL, 5 hệ Hòa Hợp, và mục ghi chú Trang bị/Cổ vật/Skill/Ảo thú + Túi đồ Gacha.
- [ ] **Step 2: Render **Bảng Thang Đo Chỉ Số (Đủ / Dư / Thiếu / LC Ảo)****
  - Render each `StatBenchmarkItem` with color-coded pill (`🔴 Thiếu nặng`, `⚠️ Hơi thiếu`, `✅ Đạt chuẩn`, `🔵 Dư`, `🟣 LC Ảo`), progress bar (`fillPct`), current vs. target display, source citation badge, and concise fix tip.
- [ ] **Step 3: Render **Lộ Trình Kéo Lực Chiến Thực (3 Giai Đoạn)****
  - Prominently display `report.cpRecoveryPlan` right below the LC verdict (highlighted in amber/emerald cards when `lcRatioPct < 95%`), plus a `"Hỏi Cố Vấn SxS & So Sánh Ảnh Trang Bị"` CTA button that opens the Floating Chat Drawer with live profile context.
- [ ] **Step 4: Run typecheck & build**
  Run: `npx.cmd tsc --noEmit`
  Expected: 0 errors.
- [ ] **Step 5: Commit**
  ```powershell
  git add src/frontend/components/tools/PowerAuditPanel.tsx
  git commit -m "feat(tools): redesign PowerAuditPanel with 2-tier inputs, stat gauges, and CP recovery plan"
  ```

---

### Task 6: Global Floating Self-Learning Chat Drawer & End-to-End Verification

**Files:**
- Create: `src/frontend/components/chat/FloatingGameChat.tsx`
- Modify: `src/frontend/components/layout/AppShell.tsx`

**Interfaces:**
- Consumes: `POST /api/chat` SSE stream; `localStorage` keys `sxs_power_audit_v3` (live profile sync) and `sxs_learned_qa_v1` (browser self-learning cache, max 60 entries); `sxs:open-chat` custom event; `normalizeQuestionKey` / `isCacheableGeneralQuestion` (or lightweight client equivalent).
- Produces: Global floating chat button + slide-over drawer lazy-loaded via `next/dynamic(..., { ssr: false })` inside `AppShell.tsx`.

- [ ] **Step 1: Create `src/frontend/components/chat/FloatingGameChat.tsx`**
  Include:
  - Floating bottom-right button (`💬 Cố Vấn SxS`) visible on all pages; respects all 3 themes (`default`, `dark`, `light`).
  - Live profile sync indicator (reads `sxs_power_audit_v3` on open so AI automatically knows the player's Level, CP, Class, and stats).
  - Browser self-learning Q&A cache (`sxs_learned_qa_v1`): checks local learned cache BEFORE calling `/api/chat` when `images.length === 0` and `!forceRefresh`; saves new `cacheable: true` answers automatically; shows learned count badge + clear button.
  - Multi-turn streaming message list with source pills (`Kho Tri Thức • 0 API`, `Đã Học • 0 API`, `Gemini AI`, `Rule Engine`) and `"Hỏi lại AI mới nhất"` refresh button on cached answers.
  - Quick starter question chips + ephemeral screenshot attach (max 3 images, MIME & size validated client-side, RAM-only, cleared only on successful stream completion).
- [ ] **Step 2: Lazy-load `FloatingGameChat` in `src/frontend/components/layout/AppShell.tsx`**
  Mount `const FloatingGameChat = dynamic(() => import("../chat/FloatingGameChat"), { ssr: false });` inside `AppShell` (avoiding SSR bloat and matching `GlobalSearchModal`).
- [ ] **Step 3: Run full verification suite**
  Run: `npx.cmd vitest run; npx.cmd tsc --noEmit; npm.cmd run build`
  Expected: All Vitest tests PASS, 0 TypeScript errors, `next build` exits 0 with `/api/chat` dynamic route compiled.
- [ ] **Step 4: Live Browser QA (`/browser` subagent on `http://localhost:3000`)**
  Verify:
  1. `/tools` renders 2-tier inputs, Stat Benchmark Gauges (`Thiếu / Đạt chuẩn / Dư / LC Ảo`), and 3-Stage CP Recovery Plan.
  2. Global Floating Chat button opens on `/` and `/tools`, shows synced profile badge, answers a general game question via `0 API` Knowledge Base hit, and handles follow-up chat cleanly with 0 console/network errors.
- [ ] **Step 5: Commit & Push to `origin main` (triggers GitHub Actions CI + Vercel CD)**
  ```powershell
  git add src/frontend/components/chat/FloatingGameChat.tsx src/frontend/components/layout/AppShell.tsx
  git commit -m "feat(chat): add global self-learning Game-RAG floating chat drawer"
  git push origin main
  ```
