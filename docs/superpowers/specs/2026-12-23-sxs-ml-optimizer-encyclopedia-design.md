# Sword x Staff Wiki — RPG Cobalt Redesign, 800+ Encyclopedia & Physics-Informed ML Power Optimizer Design Spec

**Date:** 2026-12-23  
**Status:** Approved for Execution  
**Reference Benchmark:** `https://tienguides.com/sword-x-staff` (Funtap VN Season 1 → Season 2 Live Meta)

---

## 1. Intent & Why

Our current Sword x Staff Wiki & AI Companion (`sxs`) has a clean 4-layer Next.js architecture and an on-device ONNX semantic Q&A engine, but suffers from three critical gaps when compared against top community references like `tienguides.com/sword-x-staff` and real player needs:

1. **Power Optimization Lacks Real ML & Peer Context:** Currently, ONNX ML is only used in `/qa` for text search, while `/agent` (`power-audit.ts`) uses static `if/else` thresholds with zero Boss database and zero Top Server player comparison. Meanwhile, existing community tools simulate raw skill damage or lock OCR scans behind daily credits, **without** offering Machine Learning cohort benchmarking, Fake-CP anomaly detection, or "Gap-to-Top-Server" counterfactual optimization. This ML capability—evaluating a player against **both specific Bosses/Holy Beasts AND real Top Server cohorts (plus 1-vs-1 Leaderboard comparison)**—is our app's core differentiator.
2. **Game Mechanics & Catalog Drift vs. Funtap VN Client:** Several mechanics in `src/database/` are oversimplified or inaccurate for the live VN version: missing the `ATK vs Mastery` crossover on high-rank Holy Beasts (`Flamoenix / Orochi Anh Hùng III+, Siêu Phàm`), misflagging Knight sheet Block `< 100%` (ignoring `+36%` active Shield Block), misunderstanding Relic Display (`20 slots = 5 elements × 4 slots` at `+20%` bonus + `100%` passive collection + `0★–6★` multipliers), missing `"wind"` in `ElementType`, using Western rarity/skill labels instead of official Funtap VN names (`R/SR/SSR/UR/MR`, `Kỹ Thuật / Bí Thuật`), and holding ~30 items instead of the full **~800+ item encyclopedia** (`342 Skills`, `261 Relics`, `108 Monsters & Holy Beasts`, `97 Food dishes`, `32 Companions`, `18 Fantomons`, `8 Gems`).
3. **UI/UX & Discoverability Gaps:** The current Slate/Amber theme still carries ~100 lines of legacy `[data-theme] !important` dark-hex overrides in `globals.css`, hides top navigation labels behind icon-only hover pills, and lacks an RPG-authentic visual hierarchy (Cobalt Blue & Gold palette, Bento Grid homepage, rarity gradient item frames, multi-scenario build tabs, and dedicated SEO detail pages).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Physics-Informed Tabular ML Power Optimizer (`<10ms` inference):**
  - **Vs. Boss & Holy Beasts:** Verified empirical combat physics simulator + finite-difference marginal stat gradient ($\partial\text{DPS}/\partial x_i$) across 3 Holy Beasts (`Griffin Bão Tố`, `Flamoenix`, `Yamata no Orochi`) and endgame dungeon/co-op bosses, pinpointing exact `% DPS` gains for `+1,000 ATK` vs `+1,000 Tinh Thông`, `+5% Chí Mạng`, `+5% Chính Xác`, and skill/Fantomon synergy.
  - **Vs. Top Server:** Log-linear Ridge regression for **Fake-CP Anomaly Detection**, **Weighted k-NN ($k=5$)** archetype matching, **6-Axis Gaussian-Smoothed Percentile Radar** (`Top 1% / 5% / 15% / 50%` filtered by Class, Server, and Spend Tier), **Public Top Server Leaderboard with 1-vs-1 Direct Comparison**, and **Counterfactual Upgrade Search** ("what minimal changes jump you to the next Top Server bracket fastest").
- **Hybrid Supabase + Curated Top-Server Seed Dataset:**
  - Ship a calibrated **Seed Top-Server Dataset** (`>= 80` reference profiles across `4 Classes × 4 Tiers T1–T4 × 4 Spend Tiers`) so ML benchmarking works out-of-the-box and offline.
  - Connect **Supabase** via frictionless anonymous device-token upsert (`Character Name` + `Server Tag S1..Sn`, zero mandatory login), gated by a server-side **Physics Plausibility & Mahalanobis Outlier Filter** so troll/impossible stats never poison the ML distribution or public leaderboard.
- **Smart 2-Mode Input UX + Visual Loadout Picker + URL Share:**
  - Compact Quick Mode (`~10` core combat fields) + expandable Full Sheet Mode, structured visual chip selectors for `4 Kỹ Thuật + 4 Bí Thuật + Fantomon`, class/tier quick-fill templates, and Base64 URL state sharing (`?p=...`).
- **Complete ~800+ Funtap VN Encyclopedia & Mechanics Overhaul:**
  - Standardize 100% Funtap VN terminology & verified formulas, and ship typed static catalogs for **342 Skills**, **261 Relics**, **108 Monsters & Holy Beasts**, **97 Food dishes**, **32 Companions**, **18 Fantomons**, **8 Gems (R1–R15)**, **4 Multi-Scenario Class Trees (T1–T4 + T5 preview)**, **Endgame Gear Sets**, **Giftcodes**, and **Season 1 → Season 2 (`Xứ Rồng`) Guides**.
- **Build-Time Precomputed ONNX Vector Index:**
  - Precompute quantized `Int8` semantic embeddings for all ~880+ Wiki & Encyclopedia entries at build time so the browser Web Worker loads vectors in `<30ms` and only embeds the user's single query in `<25ms`, paired with `<15ms` full-catalog BM25.
- **RPG Royal Cobalt Blue & Gold UI Overhaul + SEO Detail Pages:**
  - Replace Slate/Amber & delete all ~100 lines of `!important` legacy dark-hex CSS overrides in favor of a clean Light/Dark **Royal Cobalt Blue & Gold** design token system (`Baloo 2` + `Be Vietnam Pro` + tabular monospace), `N/R/SR/SSR/UR/MR/LR` gradient item boxes, 6-element badges, `Đã test / Khớp dữ liệu` tags, a 5-item visible Sticky Glass Header, an Asymmetric Bento Grid Homepage (with live VN Server Day / Season 2 tracker), and dynamic SEO detail pages `/database/[category]/[slug]`.
- **Upgraded Account Optimization Tool Suite:**
  - Upgrade Snapshot Delta Tracker, T2→T4 Account Thresholds, Daily Checklist (36h Bed EXP), Grand Treasure Tracker (3,240 skip-round rhythm), and add a new **Primostar / Astral Pact (`Sao Nguyên Thủy`) & Stamina Split Calculator** (`88 / 104 / 128 / 176 / 200` milestones, S1 `100 pts` vs S2 `27 pts`).

### Non-Goals
- **No Paid Vision / Screenshot OCR API:** No Gemini Vision or Tesseract OCR pipeline; structured Smart Form + Loadout Chips + Presets + Shareable URL Links provide instant, 100% accurate, zero-cost input.
- **No Mandatory User Login / OAuth:** Players never need to create an account or sign in with Google to optimize builds, submit profiles, or compare with Top Server.
- **No Multi-Locale UI Switching:** Keep the UI strictly in Vietnamese (`lang="vi"`) tailored for VN players, while preserving bilingual Vietnamese + English entity names/aliases for `Ctrl+K` search and Q&A.
- **No Stone Pillar Puzzle or Raw Gear +0..250 Slider Clone:** Excluded per user scope decision to keep auxiliary tools focused strictly on account power progression.

### Anti-Goals
- **Never allow unvalidated client writes directly into the ML percentile pool:** Browser clients must never hold unrestricted `INSERT/UPDATE` permission that bypasses the server-side Physics Plausibility & Outlier Gate.
- **Never block browser rendering or freeze the main thread with 880-item ONNX embedding:** Corpus vectors are precomputed at build time; runtime query embedding stays inside the Web Worker with instant BM25 fallback.
- **Never copy third-party editorial articles verbatim:** Catalog ingestion normalizes factual game attributes (names, numbers, rarities, elements, cooldowns, drop rates) into our own typed schema and concise original Vietnamese summaries.

---

## 3. Global Constraints

- **4-Layer Modularity (`GEMINI.md`):**
  - `src/database/` — pure typed game data & static JSON/TS encyclopedia catalogs + seed Top-Server profiles (zero React, zero network, zero browser APIs).
  - `src/extensions/` — pure deterministic calculators, combat physics, Tabular ML optimizer, outlier gate math, Primostar calculator (100% Node/Vitest testable, zero network/DB calls).
  - `src/backend/` — full-catalog search engine, BM25 + precomputed-vector RRF Q&A engine, audit & Top-Server orchestration, server-only Supabase repository adapter (gracefully falls back to `src/database/` seed cohort when env vars are unset).
  - `src/frontend/` — React 19 UI components, Cobalt-Gold theme provider, SVG 6-axis Radar chart, hooks, ONNX query Web Worker.
  - `src/app/` — thin Next.js 15 App Router pages (`/`, `/classes`, `/classes/[slug]`, `/database`, `/database/[category]/[slug]`, `/qa`, `/agent` + legacy redirects) and route handlers (`/api/top-server`, `/api/ai-advisor`, `/api/chat`).
- **Tech Stack:** Next.js `15.3.2` (App Router), React `19.1.0`, TypeScript `5.8.3`, Tailwind CSS `v4.1.7`, Vitest `3.1.4`, `@huggingface/transformers ^4.3.2`, `@supabase/supabase-js` (pinned exact semver in `package.json` & `package-lock.json` per Supabase security rules).
- **Supabase Security Checklist (`supabase` skill):**
  - Enable RLS on `public.top_server_profiles`.
  - Never expose `SUPABASE_SECRET_KEY` (or legacy `service_role` key) or `DEVICE_TOKEN_SALT` in `NEXT_PUBLIC_*` client env vars.
  - Public read access uses a `WITH (security_invoker = true)` view or explicit column-restricted query that **excludes** `device_token_hash` and unverified outlier rows (`is_verified = true`).
  - All profile writes go through `POST /api/top-server` on the server.
- **Verification Gate:** `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, and `npm.cmd run build` must all pass cleanly before completion.

---

## 4. Approaches Considered

| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **A: Static Typed Catalog + Build-Time Precomputed Vectors + Server-Gated Supabase ML (Chosen)** | Store 800+ Wiki catalog as typed modules in `src/database/catalog/` for instant SSG & 0 DB read cost; precompute quantized `Int8` ONNX vectors at build time (`public/ml/`); run Physics-Informed Tabular ML on `{ Seed Cohort ∪ Server-Validated Supabase Profiles }`. | Requires build scripts for catalog sync & vector precomputation, **but** delivers `<30ms` vector load across 880+ items, 0 Supabase Wiki read quota, 100% offline testability, and tamper-resistant ML percentiles. | **Selected by User** |
| **B: Static Typed Catalog + Two-Tier Client ONNX + Server-Gated Supabase ML** | Keep 800+ catalog in `src/database/catalog/`, use BM25 for all 880+ items, and only embed ~140 core guide chunks in the client Web Worker. | Simpler build pipeline, but ONNX semantic search misses deep paraphrase queries on individual skills, relics, or dishes. | Rejected |
| **C: Full Supabase Cloud DB for Both 800+ Wiki & Top Server Profiles** | Store all 800+ Wiki entities and player profiles in Supabase Postgres tables queried via ISR. | Allows editing Wiki stats in Supabase UI without redeploying, but breaks offline builds/tests, consumes DB quota on routine Wiki browsing, and violates `GEMINI.md` pure `src/database/` boundaries. | Rejected |

---

## 5. Detailed Technical Design

### 5.1 Core Type System & Funtap VN Mechanics Overhaul (`src/database/`)

1. **Unified Core Enums (`src/database/types.ts`):**
   - `ElementType`: `"physical" | "fire" | "water" | "wind" | "light" | "dark"` (adds missing `"wind"`, plus optional `"true"` for skill damage type).
   - `GameRarity`: `"N" | "R" | "SR" | "SSR" | "UR" | "MR" | "LR"` (with helper mapping legacy `"rare" | "epic" | "legendary" | "mythic"` during transition so zero existing references break).
   - `SpendTier` (`BudgetTier` extended): `"f2p" | "light" | "mid" | "whale"`.
   - `EncyclopediaCategory`: `"skills" | "relics" | "monsters" | "equipment" | "gems" | "fantomons" | "companions" | "food" | "codes"`.
   - `VerificationTag`: `"tested" | "data_matched"` (`"Đã test"` / `"Khớp dữ liệu"`).

2. **Verified Combat Physics Constants (`src/database/mechanics.ts`):**
   - **Empirical Damage Equation:**
     $$\text{RawHit} = \frac{\text{ATK}^2}{\text{ATK} + \text{DEF}_{\text{target}}} \times \left(1 + \frac{\text{Harmony}_{\text{elem}}}{\text{Base}_{\text{Harmony}}} + \frac{\text{Mastery}_{\text{type}}}{\text{Base}_{\text{Mastery}}}\right) \times M_{\text{elem}} \times M_{\text{buff}}$$
     - Standard Lv 100 PvE/PvP/Griffin: $\text{Base}_{\text{Mastery}} = 11,000$ (scaled linearly by target level below Lv 100: $\max(1800, 110 \times \text{Lv})$), $\text{Base}_{\text{Harmony}} = 5,500$.
     - High-Rank Holy Beast Overrides: `Flamoenix Anh Hùng III` $\text{Base}_{\text{Mastery}} = 34,000$; `Yamata no Orochi Anh Hùng III` $= 51,000$; `Thánh Thú Siêu Phàm` $= 110,000$.
   - **Block-Before-Crit Expectation:**
     - $P_{\text{block}} = \text{clamp}(\text{TargetBlock} - \text{AttackerAcc}, 0, 1)$.
     - $P_{\text{crit}} = \text{clamp}(\text{AttackerCrit} - \text{TargetCritRes}, 0, 1)$.
     - Since blocked hits deal $0.5\times$ damage and **cannot Crit**:
       $$\mathbb{E}[M_{\text{hit}}] = P_{\text{block}} \times 0.5 + (1 - P_{\text{block}}) \times \left(1 + P_{\text{crit}} \times \text{CritDmgBonus}\right)$$
   - **Knight Active Shield Block Rule:** Active Knight shield skills (`Khiên Linh Quang Hồ` / `Vòng Bảo Hộ`) grant `+36%` in-combat Block Rate → `64%` sheet Block reaches `100%` effective Block against `0%` Accuracy PvE bosses (while PvP requires stacking $>100\%$ to offset opponent Accuracy).
   - **Elemental Counter Loop (`Cơ Thể <Hệ>`):** `fire > wind > water > fire` and `light <-> dark` (`+20%` counter bonus, `-20%` resisted penalty on elemental-body monsters).
   - **20-Slot Relic Display & Star Awakening (`0★–6★`):**
     - `5 elements × 4 display slots = 20 slots` granting `+20%` main & elemental stats; all non-displayed owned relics grant `100%` passive stats.
     - Main stat star multipliers: `[1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 4.0]`; Elemental stat multipliers: `[1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 2.0]`.
   - **Food Diminishing Permanent Stat Rule:** Eats `1–10: 100%`, `11–30: 50%`, `31–50: 20%`, `51+: 5%`.

3. **~800+ Structured Encyclopedia Catalog (`src/database/catalog/` + `scripts/sync-encyclopedia.ts`):**
   - Organized as modular, strongly typed JSON + TS wrapper exports under `src/database/catalog/`:
     - `skills` (**342 entries**): `{ slug, nameVi, nameEn, slotType: "technique" | "arcana", classBranch, tier, rarity, element, cooldownTurns, rangeGrid?, hitCountEst, tags, effectSummaryVi, metaUsageVi, verificationTag }`.
     - `relics` (**261 entries**): `{ slug, nameVi, nameEn, rarity, region, element, mainStatLabel, baseMainStat, maxMainStat6Star, harmonyStat, recommendedModes, obtainSourceVi, summaryVi }`.
     - `monsters` (**108 entries**: 3 Holy Beasts + 105 Monsters/Dungeon/Co-op Bosses): `{ slug, nameVi, nameEn, kind: "holy_beast" | "dungeon_boss" | "coop_boss" | "elite" | "normal", region, level, combatPower, stats: { hp, atk, def, spd, critPct, blockPct, baseMastery }, elementBody?, hitboxTiles: [number, number], drops, skinDropNameVi?, counterGuideVi }`.
     - `food` (**97 entries**): `{ slug, nameVi, nameEn, rarity, category: "permanent" | "combat_buff", baseEffectVi, tenEatTotalVi, ingredients: Array<{ nameVi: string; sourceVi: string }>, priorityTier }`.
     - `companions` (**32 entries**): `{ slug, nameVi, nameEn, groupVi, statType, maxBonusPct, unlockRankVi, favoriteGiftVi, notebookNameVi, priorityTier }`.
     - `fantomons` (**18 entries** in `src/database/fantomons.ts`): 4 UR (`Nyxarchon, Aegiswing, Pandarial, Prismora`), 10 SSR, 4 SR with `120 / 60 / 30` synthesis shards, `R→LR` support skill shard thresholds (`0/30/90/210/330/570`), passive slot ratios (`100% / 50%×3 / 20%`), and Lv 108 `Thực Thể Hóa` field skills.
     - `gems` (**8 entries** in `src/database/gems.ts`): 4 standard (`Hồng Ngọc, Ngọc Lục Bảo, Ngọc Lam, Thạch Anh Vàng`) + 4 rare dual-stat (`Đá Hắc Diệu, Thạch Anh Tím, Đá Mặt Trăng, Hổ Phách`), R1–R15 scaling, `+1/+130/+160/+190` socket unlocks, and `Bếp Lò / Lò Cao` synthesis & pity table.
     - `equipment` (`src/database/equipment.ts`): 5 gear slots + S1 endgame dungeons (`Đền Nguyên Thủy`, `Gác Hoàng Tuyền` Normal/Hard/Nightmare CP & drop rates, `2 Red Đền + 3 Gold Gác` meta, `Xích / Anh Đào / Sét Trời Trừng Phạt` sets, Reforge `100/300/1200/3200` & S2 Mila Inheritance `300/1200/3200/8000` stone costs).
     - `classes` (`src/database/classes.ts`): 4 branches (`knight`, `duelist`, `sorcerer`, `sage`), official T1–T4 names (`Vệ Binh`, `Kẻ Chinh Phục`, `Kẻ Hủy Diệt`, `Kẻ Thống Trị` + T5 teaser), multi-scenario combos (`boss`, `aoe`, `pvp_1v1`, `team`), and Wish / Star Pact ticket dump priorities.
     - `roadmap` (`src/database/roadmap.ts`): S1 → S2 `Xứ Rồng` calendar (anchored to VN S2 launch `2026-12-20T06:00:00+07:00` = Server Day 47 for live day calculation), Lv 106/108/116/130 milestones, 5 S2 dungeons, Merchant `4,000–4,500 Sao Mai` rule, Lucky Scratch 400 mining tools rule, and Astral Pact rules.

---

### 5.2 Build-Time Precomputed Vector Index & Full-Catalog Hybrid Search (`scripts/` + `src/backend/`)

- **Corpus Expansion (`src/backend/knowledge-rag.ts` & `src/backend/search-engine.ts`):**
  - Indexes all ~880+ entities (guides, mechanics, classes, 342 skills, 261 relics, 108 monsters, 97 dishes, 32 companions, 18 fantomons, 8 gems, equipment sets, giftcodes, FAQs, glossary).
  - Each document has `{ id, category, title, subtitle, summary, content, href, keywords, baseWeight }`.
- **Precomputed Binary Vector Asset (`scripts/precompute-vectors.ts`):**
  - Uses `@huggingface/transformers` (`Xenova/multilingual-e5-small`, `q8`, `384` dims) at build/data-update time to embed `passage: ${title}. ${content}` for every corpus document.
  - Quantizes each L2-normalized `Float32` `384`-d vector to `Int8Array` (`round(v * 127)`, `384 bytes/doc` × `~900 docs` ≈ **`345 KB` raw / `~220 KB` gzipped**) written to `public/ml/kb-vectors.bin` alongside `public/ml/kb-manifest.json` (`{ version, dims: 384, docIds: string[] }`).
- **Zero-Wait Query Worker (`src/frontend/workers/ml-embedding.worker.ts`):**
  - Fetches `/ml/kb-manifest.json` & `/ml/kb-vectors.bin` once (cached by browser HTTP cache & memory), loads `Xenova/multilingual-e5-small` (`q8`), embeds **only** `query: ${question}` (`<25ms`), computes dot-product cosine similarity against the `Int8` matrix in `<3ms`, and returns top-30 `{ id, score }[]` for RRF fusion with BM25!
  - If `/ml/kb-vectors.bin` is missing or worker is still downloading the query model, `composeMlAnswer` answers immediately via 880-doc BM25 (`<15ms`).

---

### 5.3 Physics-Informed Tabular ML Power Optimizer & Hybrid Supabase Top-Server Pipeline

#### A. Hybrid Supabase Schema & Server-Gated Outlier Pipeline
- **Declarative / Migration SQL (`supabase/migrations/20261223000000_top_server_profiles.sql`):**
  - Table `public.top_server_profiles`:
    - `id uuid primary key default gen_random_uuid()`
    - `device_token_hash text not null` (SHA-256 of client UUID + server-only `DEVICE_TOKEN_SALT`)
    - `character_name text not null check (char_length(character_name) between 2 and 32)`
    - `server_tag text not null check (server_tag ~ '^S[0-9]{1,4}$')` (e.g., `S1`, `S15`)
    - `class_branch text not null check (class_branch in ('knight','duelist','sorcerer','sage'))`
    - `spend_tier text not null check (spend_tier in ('f2p','light','mid','whale'))`
    - `level int not null check (level between 1 and 180)`
    - `server_day int not null check (server_day between 1 and 400)`
    - `combat_power bigint not null check (combat_power between 1000 and 150000000)`
    - Core combat stats JSONB + indexed scalar columns (`atk, def, hp, spd, crit_rate_pct, crit_dmg_pct, accuracy_pct, block_rate_pct, mastery_flat, harmony_main_flat, buff_dmg_pct, dmg_res_pct`)
    - `loadout jsonb not null default '{}'::jsonb` (`{ techniques: string[4], arcana: string[4], mainFantomon: string }`)
    - `effective_dps_score double precision not null`
    - `cp_efficiency_score double precision not null`
    - `is_verified boolean not null default true`
    - `updated_at timestamptz not null default now()`
    - `unique (device_token_hash, server_tag, class_branch)` (guarantees 1 slot per device per server & class; re-submitting updates existing row!).
  - **RLS & View Security (`supabase` skill compliant):**
    - `alter table public.top_server_profiles enable row level security;`
    - View `public.public_leaderboard_profiles with (security_invoker = true)` exposing **only** verified rows (`where is_verified = true`) and **omitting `device_token_hash`**.
    - Policy `"allow_public_read_verified"` on `public.top_server_profiles` `for select to anon, authenticated using (is_verified = true);` (and zero `insert`/`update`/`delete` grants to `anon`!).
- **Server API (`src/app/api/top-server/route.ts` + `src/backend/top-server-service.ts`):**
  - `GET /api/top-server?classBranch=...&serverTag=...&spendTier=...`: Merges `SEED_TOP_SERVER_PROFILES` (`src/database/top-server-seed.ts`, `80` calibrated profiles) with verified rows from Supabase (cached `60s` + instant seed fallback if Supabase env vars are unset or offline).
  - `POST /api/top-server`:
    1. Validates payload schema & in-memory IP rate limit (`10 writes / 10 min`).
    2. Runs **`validateProfilePlausibility(input, cohort)` (`src/extensions/outlier-gate.ts`)**:
       - Hard game-physics bounds per `level` & `detectedTier` (e.g., `critRatePct` in `[0, 100]`, `accuracyPct` in `[0, 115]`, `blockRatePct` in `[0, 180]`, `atk / expectedAtk(level)` within `[0.15, 6.5]`, `combatPower` vs implied stat-weighted CP within `[0.35, 2.8]`).
       - Robust **Median Absolute Deviation (MAD) / diagonal Mahalanobis distance** against the same-tier cohort (`distance <= 4.5`).
       - Rejects impossible/troll entries with `422` and a clear Vietnamese explanation of which stat exceeded game physics limits.
    3. Hashes `deviceToken` with `DEVICE_TOKEN_SALT` and upserts via server-only `SUPABASE_SECRET_KEY`.

#### B. Physics-Informed Tabular ML Optimizer (`src/extensions/ml-power-optimizer.ts`)
Pure TypeScript, `<10ms` execution, deterministic & 100% Vitest-covered:
1. **Target Boss & Holy Beast Simulator + Gradient Sensitivity (`evaluateVsBoss`):**
   - Evaluates player against any target in `BOSS_BENCHMARKS` (defaulting to current progression boss, e.g., `Griffin Bão Tố`, `Flamoenix Anh Hùng III`, `Yamata no Orochi Anh Hùng II/III`, `Gác Hoàng Tuyền Ác Mộng`, or `Đấu Trường PvP Đồng Cấp`).
   - Computes:
     - `effectiveDps` & `survivabilityEhp` (factoring Knight Shield `+36%` Block in PvE, Boss `BaseMastery`, Boss `ElementBody ±20%`, Boss `Hitbox` multi-hit scaling, and equipped `4 Kỹ Thuật + 4 Bí Thuật + Fantomon` synergy multipliers such as `Nyxarchon` `-30% DEF` or `Pandarial` `-1 CD`).
     - `marginalGradients`: Finite-difference partial derivatives $\frac{\text{DPS}(\mathbf{x} + \Delta_k) - \text{DPS}(\mathbf{x})}{\text{DPS}(\mathbf{x})}$ for standardized upgrade units (`+1,000 ATK`, `+1,000 Tinh Thông`, `+5% Tỷ lệ Chí Mạng`, `+15% ST Chí Mạng`, `+5% Chính Xác`, `+500 Hòa Hợp Hệ Chính`, `+1,000 SPD`), outputting an explicit **`ATK vs Tinh Thông` Crossover Verdict** for the selected boss!
     - `killReadinessVerdict`: `"solo_carry" | "ready" | "borderline" | "undergeared"`.
2. **Top Server Cohort ML Benchmarking (`evaluateVsTopServer`):**
   - **Ridge Regression Fake-CP Detector:** Fits closed-form Ridge regression ($\mathbf{w} = (\mathbf{X}^\top\mathbf{X} + \lambda \mathbf{I})^{-1}\mathbf{X}^\top\mathbf{y}$, $\lambda = 0.1$) on the cohort predicting $\log(\text{EffectivePower})$ from $[1, \log(\text{LC}), \text{Level}/100, \text{ServerDay}/50]$. Computes residual $r = y_{\text{actual}} - \hat{y}_{\text{expected}}$ → maps to `cpEfficiencyScore (0..100)` and `fakeCpDiagnosis` (identifying exact sources of bloated LC: excess SPD, off-class Heal Buff, unawakened/off-element Harmony, or low Crit/Acc).
   - **6-Axis Gaussian-Smoothed Percentile Radar:** Computes player percentile (`0..99.9%`) against both **Peer Cohort** (same Class & Spend Tier at comparable Level/Day) and **Absolute Top Server** (`Top 1% / Top 5% / Top 15%` centroids) across:
     1. `Sát Thương Thực (Effective DPS)`
     2. `Bạo Kích & Xuyên Chặn (Crit × Acc)`
     3. `Phân Bổ ATK / Tinh Thông (Stat Balance)`
     4. `Chống Chịu Thực Chiến (EHP & Block/Res)`
     5. `Tốc Độ & Nhịp Hồi Chiêu (Turn Tempo)`
     6. `Độ Khớp Meta Combo (4+4 Skill & Pet Synergy)`
   - **Weighted k-NN ($k=5$) & 1-vs-1 Top Server Comparison:** Finds the 5 closest Top Server reference builds in standardized feature space, plus computes an exact **1-vs-1 Diff Report** (`radarOverlay`, `statDeltas`, `skillSwaps`, `fantomonDiff`) against any selected profile from the **Public Top Server Leaderboard**.
3. **Counterfactual "Gap-to-Top" Recommender (`recommendCounterfactualUpgrades`):**
   - Searches feasible single-step interventions (reforge swaps at Micaela, swapping Mastery ↔ ATK pieces for Holy Beasts, equipping missing meta `Kỹ Thuật/Bí Thuật` from the 342-skill DB, switching UR/SSR `Fantomon`, unlocking `+21% SPD` / `+19% ATK` Companions, or eating top UR dishes `10×`) and ranks the **Top 5 Upgrades** by `(projectedDpsGainPct, projectedPercentileJump)`.

#### C. Primostar / Astral Pact Calculator (`src/extensions/primostar-calculator.ts`)
- Inputs: Current season (`S1` `100 pts/star` or `S2` `27 pts/star`), current Gear/Skill/Relic average levels, current materials (`Đá Thô`, `Đá Tinh Luyện`, `Rolla`, `Tinh Hoa Chiến Trận`, `Cát Thời Gian`), days remaining in season, and daily Stamina budget.
- Outputs: Closest optimal milestone (`88, 104, 128, 176, 200`), waste warning if pushing past a milestone in S1 (`100 pts` vs `27 pts` in S2), exact material deficits, and daily Stamina split (`% Đào Cát` vs `% Đào Sắt`).

---

### 5.4 RPG Cobalt Blue & Gold UI/UX Architecture (`src/frontend/` + `src/app/`)

1. **Design Tokens & Legacy CSS Cleanup (`src/app/globals.css`, `ThemeProvider.tsx`):**
   - **Light Theme (Default):** `--bg-page: #f2f7ff`, `--bg-surface: #ffffff`, `--bg-elevated: #ffffff`, `--bg-muted: #eaf1fc`, `--border-subtle: #d5e2f4`, `--text-primary: #10213f`, `--text-secondary: #50607a`, `--text-muted: #64748b`, `--accent-primary: #1e4fa8` (Royal Cobalt), `--accent-primary-hover: #173f88`, `--accent-soft: #e6f0ff`, `--accent-gold: #c9a24a`.
   - **Dark Theme:** `--bg-page: #050b18`, `--bg-surface: #0b1427`, `--bg-elevated: #0e182e`, `--bg-muted: #101c34`, `--border-subtle: #1c2a45`, `--text-primary: #e8eefc`, `--text-secondary: #98a6bf`, `--text-muted: #7b8ba5`, `--accent-primary: #6aa8ff`, `--accent-primary-hover: #8fbdff`, `--accent-soft: #0f2248`, `--accent-gold: #d9b665`.
   - **Delete all legacy `[data-theme] !important` hex override rules** in `globals.css` and refactor `ClassTierBuildExplorer`, `AccountThresholdsPanel`, `DailyChecklistPanel`, `SpdAndTreasurePanel`, and `GlobalSearchModal` to use semantic tokens. Remove orphaned `src/frontend/components/tools/PowerAuditPanel.tsx`.
   - **Typography:** Load `Baloo 2` (`600, 700, 800`, Vietnamese subset) for headings, nav, badges, and buttons + `Be Vietnam Pro` (`400, 500, 600, 700`) for body copy + `JetBrains Mono` (`tabular-nums`) for stats/calculators via `next/font/google`.
   - **RPG Components (`Badges.tsx` & `.sxs-*` classes):**
     - Tactile panel cards (`border-radius: 20px`, `border: 1.5px solid var(--border-subtle)`, `box-shadow: 0 3px 0 0 var(--border-subtle)`).
     - `.sxs-rarity-box[data-rarity="N|R|SR|SSR|UR|MR|LR"]` gradient item frames + inline rarity pills.
     - 6-Element pills (`Vật lý, Lửa, Nước, Gió, Sáng, Tối`) & Verification pills (`✓ Đã test`, `✓ Khớp dữ liệu`).

2. **5-Item Visible Sticky Glass Header & Mobile Bar (`AppShell.tsx`):**
   - Desktop Sticky Header (`h-[72px]`, `max-w-7xl`, frosted `.sxs-glass` with `backdrop-filter: blur(10px)` on `>=1024px` and opaque fallback below `1024px`):
     1. **Tổng quan** (`/`)
     2. **Hệ phái** (`/classes`)
     3. **Bách khoa Wiki** (`/database`)
     4. **Hỏi Đáp AI** (`/qa`)
     5. **Tối Ưu Sức Mạnh ML** (`/agent` — high-contrast Cobalt-to-Sky gradient CTA pill with gold sparkle icon)
     + Right utility cluster: `Tìm kiếm (Ctrl+K)` trigger + Light/Dark toggle.
   - Mobile (`<1024px`): Sticky 5-tab bottom navigation bar with crisp icons and short Vietnamese labels.

3. **Routes & Page Layouts (`src/app/`):**
   - **`/` (Homepage Bento Hub):**
     - Illustrated/gradient Royal Cobalt Fantasy Hero with inline search bar + quick-jump chips (`Kỹ năng`, `Cổ Vật`, `Thánh Thú`, `Món ăn`, `Giftcode`).
     - Asymmetric Bento Grid:
       - Primary `col-span-5` Royal Cobalt-Gold spotlight card: **Tối Ưu Sức Mạnh ML — Đánh giá Boss & Định vị Top Server** (live cohort count + 1-click jump).
       - Live **VN Server Status Card** (auto-computes current VN Server Day & Season 2 `Xứ Rồng` status from `2026-12-20T06:00:00+07:00` = Day 47, showing S2 milestones Lv 106/108/116/130 & event timers).
       - Interactive **T1–T4 Stage Selector**, **Quick Primostar Calculator Card**, and **Active Giftcodes & Featured Guides** strip.
   - **`/classes` & `/classes/[slug]`:**
     - `/classes` renders a dedicated 4-Branch Class Tree Overview (`Kỵ Sĩ`, `Đấu Sĩ`, `Thuật Sĩ`, `Hiền Triết`, T1→T4 + T5 preview) instead of redirecting away.
     - `/classes/[slug]` features **2-Column Main + Sticky Quick-Ref Sidebar**, multi-scenario tabs (`Đánh Boss | Dọn map | PvP 1v1 | Đi đội`) with ordered `1→4 Kỹ Thuật` + `4 Bí Thuật` linking directly to `/database/skills/[skillSlug]`, Wish/Star Pact ticket priorities, and Holy Beast stat-swap notes.
   - **`/database` & `/database/[category]/[slug]`:**
     - `/database` provides a fast **9-Category Switcher** (`Kỹ năng [342]`, `Cổ vật [261]`, `Quái & Thánh Thú [108]`, `Trang bị`, `Ngọc [8]`, `Fantomon [18]`, `Đồng hành [32]`, `Món ăn [97]`, `Giftcode & Cẩm nang`) with instant client filtering (by Class, Element, Rarity, Region, Tier, Mode) + virtualized/paginated card grids (`48` items/page with instant filter reset) so 342 skills render at 60fps.
     - `/database/[category]/[slug]` renders SEO-friendly detail pages (with `generateMetadata`, Breadcrumb `Bách khoa > Chuyên mục > Tên mục`, structured stats card, 2D range grid for skills / `0★–6★` awakening table for relics / hitbox & counter-element card for bosses / 10-eat table for food, collapsible `<details>` sections, and sticky related-items sidebar).
   - **`/agent` (Tối Ưu Sức Mạnh ML & Bộ Công Cụ Tối Ưu):**
     - Sub-tabs:
       1. **`optimizer` (Tối Ưu Sức Mạnh ML — Default):** Smart 2-Mode Input + `4+4+Fantomon` Visual Loadout Picker + URL Share + Target Boss Picker + **"Đồng bộ & Đọ Top Server"** button → renders **Dual Dashboard**: (Left) *Đánh Giá & Độ Nhạy Trước Boss* (`ATK vs Tinh Thông` gradient bars & kill readiness) + (Right) *Định Vị Top Server ML* (`Top X%` badge, Fake-CP efficiency gauge, SVG 6-Axis Radar vs Top 1%/5%/15% or 1-vs-1 selected player, Counterfactual Top 5 Upgrades) + **Bảng Xếp Hạng Top Server Cộng Đồng** table with filters & **"Đọ 1-vs-1"** action.
       2. **`primostar` (Tính Sao Nguyên Thủy Mùa 1→2):** Interactive milestone & Stamina split calculator.
       3. **`snapshots` (Lịch Sử Tăng Trưởng):** Up to 30 saved progression snapshots & delta cards.
       4. **`checklists` (Ngưỡng Tài Khoản, Checklist Ngày & Đại Chiến Báu Vật):** Consolidated daily & milestone trackers (fixing the `account-checker.ts` `48/16` score penalty quirk so hitting 48/16 awards full readiness points while showing a gold hoard reminder).

---

## 6. Sub-Project Implementation Plan Decomposition

Per `writing-plans` scope modularity guidelines, this design decomposes cleanly into **3 sequential, independently shippable Implementation Plans**, each passing `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, and `npm.cmd run build`:

1. **Plan 1 — Funtap VN Mechanics Overhaul, 800+ Encyclopedia Catalog & Precomputed ONNX Vectors** (`src/database/`, `scripts/`, `src/backend/`)
2. **Plan 2 — RPG Cobalt Blue & Gold Design System, Bento Homepage & Dynamic `/database/[category]/[slug]` Wiki** (`src/app/globals.css`, `src/frontend/`, `src/app/`)
3. **Plan 3 — Physics-Informed Tabular ML Power Optimizer, Hybrid Supabase Top-Server Pipeline & Primostar Suite** (`supabase/`, `src/extensions/`, `src/backend/top-server-service.ts`, `src/app/api/top-server/`, `src/frontend/components/agent/`)

---

## 7. What's Left to the Builder (Explicit Builder Calls & Rulings)

- **Ruling 1 (Encyclopedia Upstream & Offline Build Artifacts):** `scripts/sync-encyclopedia.ts` extracts and normalizes factual game attributes (`342 Skills`, `261 Relics`, `108 Monsters & Holy Beasts`, `97 Food`, `32 Companions`, `18 Fantomons`, `8 Gems`) and piecewise Primostar tables from `https://tienguides.com/sword-x-staff` public data into typed JSON modules under `src/database/catalog/` with original concise Vietnamese summaries. Both `src/database/catalog/*.json` and the precomputed `public/ml/kb-vectors.bin` + `public/ml/kb-manifest.json` generated by `scripts/precompute-vectors.ts` are **committed to Git** so `npm.cmd run build` and `npx.cmd vitest run` remain 100% offline and deterministic.
- **Ruling 2 (Supabase Repo-Ready Migration & Seed Fallback):** Deliver `supabase/migrations/20261223000000_top_server_profiles.sql` (RLS + `WITH (security_invoker = true)` public view), `.env.example`, server-only `@supabase/supabase-js` repository adapter, mocked unit/route tests, and automatic zero-env fallback to `SEED_TOP_SERVER_PROFILES` (`80` calibrated VN Top Server profiles). Live cloud writes activate automatically whenever `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` are supplied.
- **Ruling 3 (Primostar Piecewise Tables):** Encode the exact in-game piecewise upgrade point weights, Season 1 (`100 pts/star`) vs Season 2 (`27 pts/star`) star costs, `88/104/128/176/200` milestones, material curves, and Stamina-to-Sand/Iron yields in `src/database/astralpact.ts`.
- **Ruling 4 (Vector RPG Item Emblems + Optional `iconUrl`):** Render `.sxs-rarity-box` frames with crisp custom SVG Element & Category emblems (zero third-party image copyright/bloat in Git), while keeping optional `iconUrl?: string` on catalog schemas.
- Exact Tailwind utility spacing, responsive grid breakpoints, `48` cards/page catalog pagination, and SVG coordinates for the zero-dependency 6-Axis Radar chart component.
- Rate-limit window constants (`10 requests / 10 minutes` per IP) and SHA-256 fallback salt generation in development when `DEVICE_TOKEN_SALT` is unset locally.
