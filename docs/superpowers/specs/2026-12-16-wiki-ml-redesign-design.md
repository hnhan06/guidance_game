# Sword x Staff Wiki — On-Device ML & Wiki Redesign Design Spec

**Date:** 2026-12-16  
**Status:** Draft (Pending User Approval)  
**Scope:** Replace external Gemini API with on-device ONNX/WASM Semantic ML + Hybrid RAG, redesign UI to Light-first 2-theme Game Wiki, introduce icon-only hover-expand Top Navbar with 4 hubs (`Trang chủ`, `Dữ liệu`, `Q&A`, `Agent`), expand Database with Codes/Tier List/Equipment, and upgrade Agent with Snapshot tracking & Next Best Actions.

---

## 1. Intent & Why

The current app relies on the external Google Gemini REST API for Q&A and Power Audit advice, which suffers from rate limits, slow/inconsistent response times, timeouts, and API key failures. Additionally, the UI uses a dark-default 3-theme system and a 7-item left sidebar + floating chat widget that splits game knowledge across too many pages instead of feeling like a cohesive, clean Game Wiki.

This redesign eliminates all external LLM API dependencies by running an on-device multilingual Semantic Embedding ML engine (`@huggingface/transformers` via ONNX/WASM in a Web Worker, backed by instant BM25 lexical fallback) directly in the browser, consolidates the entire app into a crisp Light-first 4-hub Game Wiki, and turns the Power Audit tool into an actionable progress-tracking Agent.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Zero External LLM API:** Remove all Gemini REST API calls (`generativelanguage.googleapis.com`), API key requirements, and screenshot upload flows.
- **On-Device Semantic ML (Phương án B):** Run a compact multilingual ONNX embedding model (`Xenova/multilingual-e5-small`, quantized `q8`) inside a Web Worker with browser Cache API + IndexedDB vector caching, fused with instant BM25 + Intent Classification (Reciprocal Rank Fusion) so queries answer immediately even while the model downloads on first visit.
- **Light-First 2-Theme UI:** Simplify to exactly 2 themes (`light` default, `dark`), removing `default` (Twilight Slate). Build clean Light-first CSS variables without fragile dark-to-light overrides.
- **Icon-Only Hover-Expand Top Navbar:** Remove the left desktop sidebar and `FloatingGameChat`. Place a sticky top navbar with 4 icon items (`Trang chủ`, `Dữ liệu`, `Q&A`, `Agent`) where hovering/focusing an icon smoothly reveals its label right next to the icon.
- **4-Hub Game Wiki Architecture:**
  1. **Trang chủ (`/`)**: Wiki Hub with stage selector (T1–T4) and quick links into Data, Q&A, and Agent.
  2. **Dữ liệu (`/database`)**: Unified tabbed Wiki covering Vật phẩm (Ảo Thú & Cổ Vật), Tier List tổng hợp, Codes (Giftcode with 1-click Copy & `localStorage` "Đã dùng" toggle), Combo Skill & Nghề, Trang bị (5 ô chuẩn), and Lộ trình & Cơ chế.
  3. **Q&A (`/qa`)**: On-device ML Q&A chat workspace (with model status/progress indicator, structured grounded answers, source citations, related questions, and optional Agent profile context) + integrated FAQ & Glossary tabs.
  4. **Agent (`/agent`)**: Character profile quick-input (with class/tier presets), Snapshot progress history (`localStorage`) showing LC/stat deltas, Impact-scored **Next Best Actions** (top 3–5 highest-ROI steps), and existing deterministic calculators (Thresholds, Daily Checklist, SPD & Treasure).
- **Zero Broken Links:** Redirect legacy routes (`/roadmap`, `/classes`, `/mechanics`, `/faq`, `/tools`) cleanly to their new hub tabs.

### Non-Goals
- No cloud database, user login, or server-side account persistence (all user data stays in `localStorage` / `IndexedDB`).
- No client-side OCR (Tesseract.js) or image upload parsing — intentionally removed to keep the app fast, lightweight, and 100% accurate.
- No generative free-form text LLM (WebLLM 1GB+ models) — Q&A composes structured, verified Wiki answers grounded strictly in `src/database/`.

### Anti-Goals
- Never block the user from asking Q&A questions while the ONNX model is downloading (must answer immediately via instant BM25 fallback and upgrade seamlessly once ONNX is ready).
- Never freeze the main UI thread during ONNX model loading or vectorization (all ONNX inference must run in a Web Worker).
- Never break the strict 4-layer architecture (`src/database/`, `src/extensions/`, `src/backend/`, `src/frontend/`, `src/app/`).

---

## 3. Global Constraints

- **4-Layer Modularity (`GEMINI.md`):**
  - `src/database/`: pure typed game data only (no React, no browser APIs, no side effects).
  - `src/extensions/`: pure deterministic calculators & Agent tracker logic (no React, no network).
  - `src/backend/`: pure ML retrieval, BM25, RRF fusion, intent classification, answer composition, search engine (must run in Node for Vitest without browser/ONNX dependencies).
  - `src/frontend/`: React components, ThemeProvider, hooks, Web Worker (`@huggingface/transformers`).
  - `src/app/`: thin Next.js App Router pages and redirects only.
- **Tech Stack:** Next.js 15 (`App Router`), React 19, TypeScript 5.8, Tailwind CSS v4, Vitest 3, `@huggingface/transformers` (client Web Worker only; excluded from SSR bundle via `next.config.ts`).
- **Themes:** Exactly `"light" | "dark"`, default `"light"`, persisted under `sxs_v2_theme` (migrating legacy `"default"` -> `"light"`).
- **Verification Gate:** `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, and `npm.cmd run build` must all pass with zero errors.

---

## 4. Approaches Considered

| Approach | Summary | Tradeoffs | Verdict |
|---|---|---|---|
| **A: Pure TypeScript Hybrid ML** | BM25 + TF-IDF Cosine + Character N-grams + Bilingual Synonyms + Intent Classifier in pure TS (`<50ms`, 0 extra deps). | Ultra-lightweight, zero download, zero WASM config; weaker on slang/unseen paraphrases outside synonym dictionary. | Not chosen |
| **B: On-Device ONNX/WASM Semantic Embedding + Hybrid RRF (Chosen)** | `@huggingface/transformers` (`Xenova/multilingual-e5-small`, `q8`) in a Web Worker + IndexedDB vector cache, fused via Reciprocal Rank Fusion with instant BM25 + Intent Classifier + Structured Composer. | Understands free-form Vietnamese/English semantic paraphrases without API keys or quotas; ~30–118MB one-time browser-cached download, mitigated by non-blocking Web Worker + instant BM25 fallback. | **Selected by user** |

---

## 5. Detailed Component Design

### 5.1 On-Device Semantic ML Engine (`src/backend/` + `src/frontend/workers/`)
- **Knowledge Corpus (`src/backend/knowledge-rag.ts`):**
  - Upgrade existing index to include all database sources: `VERIFIED_KNOWLEDGE_CHUNKS`, `FAQ_ITEMS`, `CLASS_BRANCHES` (including `skillCombos` and `gearSlots`), `FANTOMONS`, `RELICS_AND_TREASURES`, `ROADMAP_PHASES`, `DAMAGE_LAYERS`, `GLOSSARY_TERMS`, plus new `GIFT_CODES` and `EQUIPMENT_SLOTS`.
  - Compute a deterministic `KB_VERSION` hash string from doc IDs & count so IndexedDB caches invalidate automatically whenever wiki data changes.
  - Upgrade lexical scoring to proper **BM25** + existing bilingual synonym expansion.
- **Hybrid ML Ranker & Answer Composer (`src/backend/ml-qa-engine.ts`):**
  - Pure TypeScript module (100% unit-testable in Node):
    - `classifyIntent(query: string): QaIntent` — classifies into `"build_combo" | "tier_list" | "codes" | "equipment_stats" | "gacha_resource" | "profile_advice" | "general"`.
    - `cosineSimilarity(a: Float32Array | number[], b: Float32Array | number[]): number`
    - `fuseRankingsRRF(lexicalIds: string[], semanticScores: Array<{ id: string; score: number }>, k?: number): Array<{ id: string; rrfScore: number; semanticScore: number }>`
    - `composeMlAnswer(input: ComposeMlAnswerInput): MlQaResponse` — returns `{ answerMarkdown, intent, mode: "onnx_hybrid" | "bm25_instant", citations, relatedQuestions, matchedDocs, latencyMs }`. When `intent === "profile_advice"` (or personal cues detected) and a saved Agent profile is passed, automatically injects deterministic Rule Engine insights from `analyzeCurrentPower`.
- **ONNX Web Worker (`src/frontend/workers/ml-embedding.worker.ts`):**
  - Loads `pipeline("feature-extraction", "Xenova/multilingual-e5-small", { dtype: "q8" })` lazily inside a Web Worker.
  - Emits progress events (`{ type: "progress", percent, status }`) to the UI.
  - On first run (or `KB_VERSION` mismatch), embeds all corpus passages (`passage: ${title}. ${content}`) and stores the `Float32Array` matrix in IndexedDB (`sxs_ml_vectors_v1`).
  - On query, embeds `query: ${question}`, computes cosine similarity against all cached doc vectors in `<40ms`, and returns top-K `{ id, score }[]`.
- **React Hook (`src/frontend/hooks/useLocalMlEngine.ts`):**
  - Exposes `{ status: "idle" | "loading" | "ready" | "fallback", progressPct, ask(question, profile?), preload() }`.
  - Calls `composeMlAnswer` immediately with BM25 if worker is still loading or unavailable, and uses ONNX + BM25 RRF fusion once `status === "ready"`.
- **Retiring External APIs:**
  - Remove external Gemini fetch logic from `src/backend/gemini-advisor.ts` and `src/backend/audit-service.ts` (replace `/api/chat` and `/api/ai-advisor` with lightweight local-only endpoints or deprecate them cleanly without any `GEMINI_API_KEY` requirement).

### 5.2 Light-First 2-Theme System & Icon-Only Hover-Expand Top Navbar
- **Theme (`ThemeProvider.tsx`, `globals.css`):**
  - `AppTheme = "light" | "dark"`, default `"light"`.
  - Clean semantic CSS custom properties (`--bg-page`, `--bg-surface`, `--bg-elevated`, `--bg-nav`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--text-muted`, `--accent-primary`, `--accent-secondary`) with crisp Game Wiki Light palette (soft alabaster `#f8fafc` page, pure `#ffffff` cards, deep slate `#0f172a` ink, rich amber `#b45309` & royal blue `#1d4ed8` accents) and refined Dark palette (`#0f1117` page, `#181b24` cards).
- **Top Navbar (`AppShell.tsx`):**
  - Sticky top header (`h-16`), **no left desktop sidebar**, **no `FloatingGameChat`**.
  - Left: Brand logo (`SWORD x STAFF`).
  - Center: 4 navigation icon pills:
    1. `Trang chủ` (`/`, `Home` icon)
    2. `Dữ liệu` (`/database`, `BookOpen` icon)
    3. `Q&A` (`/qa`, `MessageSquareText` icon)
    4. `Agent` (`/agent`, `Bot` icon)
  - **Hover-Expand Behavior:** By default, each nav item renders only its icon (`w-10 h-10` pill). On mouse hover or keyboard `focus-within` (and optionally showing a subtle active dot when active), the text label smoothly expands right beside the icon (`max-w-0 opacity-0 group-hover:max-w-[120px] group-hover:opacity-100 group-hover:ml-2 transition-all duration-200 overflow-hidden whitespace-nowrap`).
  - Right: Compact Search trigger (`Ctrl K`) + 2-state Light/Dark toggle button (`Sun` / `Moon`).
  - Mobile (`< md`): Clean 4-column bottom bar with icons & short labels for touch accessibility (since touch devices don't hover).

### 5.3 Wiki Database Hub (`src/database/` + `/database`)
- **New Data Files:**
  - `src/database/codes.ts`: `GIFT_CODES: GiftCodeItem[]` (`code`, `rewards`, `status: "active" | "expired"`, `updatedAt`, `note`) + `CODE_REDEEM_STEPS: string[]`.
  - `src/database/equipment.ts`: `EQUIPMENT_SLOTS: EquipmentSlotGuide[]` (5 standard slots: Vũ khí, Vũ khí phụ, Giày = Tinh Thông; Mũ = Kháng NT; Áo = Kháng VL, plus substat priority, resonance rules, and fake-CP traps).
- **Unified `/database` Tabs:**
  1. `items` — Ảo Thú, Cổ Vật & Bảo Vật (existing filters)
  2. `tier-list` — Tier List tổng hợp (S / A / B) across Fantomons, Classes (by T1–T4 / F2P), and Mythic Relics
  3. `codes` — Giftcodes with 1-click Copy button + "Đã dùng" checkbox persisted in `localStorage` (`sxs_v2_used_codes`) + redeem guide
  4. `combos` — Combo Skill & Cây Nghề (reuses `ClassTierBuildExplorer`)
  5. `equipment` — 5 Ô Trang Bị & Quy Tắc Dòng Phụ
  6. `guides` — Lộ trình T1–T4, Cơ chế 4 Tầng Sát Thương & ROI (migrated from `/roadmap` and `/mechanics`)

### 5.4 Agent Progress Tracker (`/agent` + `src/extensions/agent-tracker.ts`)
- **Pure Tracker Engine (`src/extensions/agent-tracker.ts`):**
  - `AgentSnapshot`: `{ id, createdAt, label?, input: PowerAuditInput, lcRatioPct, detectedTier, warningsCount }`.
  - `computeSnapshotDelta(previous: AgentSnapshot, current: AgentSnapshot): SnapshotDelta` — calculates numeric changes in Level, Combat Power, Crit%, Accuracy%, SPD, Mastery, and newly resolved vs remaining warnings.
  - `rankNextBestActions(input: PowerAuditInput, report: PowerAuditReport): NextBestAction[]` — deterministic Impact Score (0–100) ranking top 3–5 prioritized actions across Gear/Stats, Gacha/Resources, Class/Tier progression, and Map/Farming, each with `{ id, title, category, impactScore, reason, concreteStep }`.
- **Agent UI (`src/frontend/components/agent/AgentWorkspace.tsx`):**
  - Quick-fill presets by Tier/Class so users don't have to type every field from scratch.
  - "Lưu mốc & Phân tích" button saves a snapshot to `localStorage` (`sxs_v2_agent_snapshots`, capped at 30 entries) and displays a clean Growth Delta card + ranked **Next Best Actions** list + full Rule Engine breakdown.
  - Secondary tabs inside `/agent` preserve `AccountThresholdsPanel`, `DailyChecklistPanel`, and `SpdAndTreasurePanel`.

---

## 6. What's Left to the Builder

- Exact Tailwind utility tokens and micro-animations (durations, shadows, spacing) within the Light-first 2-theme palette.
- Initial curated list of Sword x Staff giftcodes in `src/database/codes.ts` (clearly dated & structured for 1-line updates).
- Next.js `next.config.ts` webpack/turbopack alias config to keep `@huggingface/transformers` strictly client-side without pulling Node ONNX binaries into the server bundle.
