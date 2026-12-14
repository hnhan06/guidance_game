# Design Spec: `/tools` Stat Benchmark Redesign & Self-Learning Game-RAG Chatbot

**Date:** 2026-12-14  
**Project:** Sword x Staff Wiki & AI Companion (`sxs`)  
**Scope:** Redesign `/tools` power & stat evaluation + build a global self-learning Game-RAG Chatbot.

---

## 1. Intent & Why

Users on `https://guidancegame.vercel.app/tools` currently face four concrete problems:
1. **Truncated / low-quality AI responses:** `src/backend/gemini-advisor.ts` caps `maxOutputTokens` at `1200` on thinking-capable Gemini models (`gemini-flash-latest`, `gemini-3-flash-preview`), where hidden thinking tokens consume ~700–1000 tokens and leave only ~200–400 tokens for Vietnamese text—cutting answers mid-sentence. Additionally, the current advisor is a 1-shot form dump rather than a multi-turn game-knowledge chatbot.
2. **No per-stat sufficiency gauges:** `/tools` collects 25+ stats (flat and percentage) without telling the player which stats are **Deficient (Thiếu)**, **Optimal (Đạt chuẩn)**, **Excess (Dư)**, or **Fake CP / Wasted (LC Ảo)** for their Class + Tier.
3. **No structured CP recovery roadmap when CP is below target:** When `lcRatioPct < 95%`, the UI only displays a one-line warning without a ranked, actionable checklist of *how* to raise real Combat Power quickly.
4. **Repeated API cost for common game questions:** Every question hits Gemini API even when the answer already exists in verified game guides or was previously answered.

**Goal:** Deliver a trustworthy, source-grounded stat benchmark dashboard on `/tools` and a fast, non-truncating, multi-turn **Game-RAG Chatbot** available globally across the app, backed by a 2-tier self-learning Q&A cache.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Verified Game Mechanics Only:** Every stat benchmark, damage resolution rule, and CP recovery lever is grounded in verified community sources (**Prydwen**, **TapTap / 杖剑传说**, **Reddit**, **Bahamut**, and the existing Vietnamese veteran T2–T3 guide).
- **Clear 2-Tier Input + Per-Stat Gauges on `/tools`:** Show 7–8 core real-DPS stats upfront with `−`/`+` steppers; tuck secondary/elemental harmony stats into an expandable section; render a visual benchmark card (`Thiếu nghiêm trọng` / `Hơi thiếu` / `Đạt chuẩn` / `Dư` / `LC Ảo`) for every core stat + a 3-stage **CP Recovery Roadmap** when CP < 95%.
- **Zero-Truncation Streaming Chatbot (`POST /api/chat`):** Real-time SSE streaming from Gemini (`maxOutputTokens: 4096`, `thinkingBudget: 0` where supported, fallback chain) grounded by an internal **Local RAG engine** over `src/database/`.
- **Global Floating Chat Drawer + `/tools` Auto-Sync:** Accessible from every page via a floating button; automatically reads the player's current `/tools` profile & benchmark summary (via shared `localStorage` state) so players can ask follow-up questions or upload ephemeral gear screenshots (RAM-only, max 3 images, `< 3.5MB`) without re-typing stats.
- **2-Tier Self-Learning Q&A Cache (0 External DB):**
  - Static verified knowledge direct-hit (0 Gemini calls for high-confidence factual matches).
  - Browser `localStorage` learned Q&A cache + server warm-instance RAM cache for newly answered **general game questions**, with an explicit `"Hỏi lại AI mới nhất"` bypass button.

### Non-Goals
- Running local LLMs in the browser (WebLLM / Transformers.js) or self-hosted Ollama.
- Provisioning external databases (Supabase / Upstash Redis) in this phase (architecture will keep the cache store interface clean so a shared DB adapter can be plugged in later).
- Auto-filling the `/tools` form via OCR in this phase (players can still attach screenshots in chat for comparison/advice).

### Anti-Goals (Failure Conditions)
- Inventing arbitrary/unverified stat thresholds without citing real game mechanics.
- Truncating Vietnamese responses mid-sentence.
- Caching personal account stats or screenshot-based answers into the general Q&A cache (privacy & accuracy pollution).
- Violating the project's 4-layer architecture (`database` → `extensions` → `backend` → `frontend` → thin `app`).

---

## 3. Verified Game Mechanics & Benchmarks (Data Foundation)

Grounded in Prydwen, Reddit, TapTap (`杖剑传说`), Bahamut (`gamer.com.tw`), and the VN veteran guide:

1. **Attack Resolution Order:** `Né (Evade) → Chặn (Block) → Chí Mạng (Crit) / Normal Hit`.
   - Blocked hits **cannot Crit** and lose 50% damage. Therefore, **Chính Xác % (Accuracy)** is mandatory alongside **Tỷ Lệ Chí Mạng %** for DPS classes (Sorcerer has innate tree Accuracy; Duelist & Sage need extra Accuracy from gear/companions).
2. **3-Pillar Combat Power Model (TapTap / Bahamut):**
   - *Pillar 1 — Tứ Duy (ATK/DEF/HP/SPD base rolls):* Inflates sheet CP (e.g., ~`8 SPD ≈ 25 LC`), high risk of **LC Ảo** if special stats lag.
   - *Pillar 2 — Chỉ Số Đặc Biệt Thực:* Tinh Thông (Nguyên Tố / Vật Lý), Chí Mạng, ST Chí Mạng, Chính Xác, BUFF ST, Tăng ST Với Quái Vật, Kháng Nguyên Tố / Kháng Vật Lý (preparing 2 resistance gear sets lets players clear higher-CP stages).
   - *Pillar 3 — Kỹ Năng & Ảo Thú:* Skill tier breakthroughs + Fantomon passive scaling (**100% Main Slot / 50% Sub Slots ×3 / 20% Owned Collection**; Mythic needs 2 copies / 60+60 Crystals past Lv 108; Pandarial / Nyxarchon / Aegiswing).
3. **Class & Tier Benchmark Matrix (implemented in `src/extensions/power-audit.ts`):**
   - **Lực Chiến (LC):** Compared against interpolated `LC_BENCHMARKS` (`< 80%` Thiếu nghiêm trọng, `80–94%` Hơi thiếu, `95–125%` Đạt chuẩn, `> 125%` Vượt nhịp).
   - **Tốc Độ (SPD/CT):** Compared to Boss SPD (`< 1.0x` Thiếu, `1.0x–1.49x` Đạt chuẩn, `1.5x–1.99x` Tối ưu vượt lượt, `≥ 2.0x` Dư nhẹ — tránh ép thêm gây LC ảo `8 SPD ≈ 25 LC`).
   - **Tỷ Lệ Chí Mạng % (DPS):** Tier-scaled reference bands (`T1: 10–20%`, `T2: 18–30%`, `T3: 30–50%`, `T4: 45–65%+` to counter rising seasonal Boss Crit RES).
   - **Chính Xác % (DPS/Sage):** `≤ 10%` Thiếu (base only, high risk of Boss Block nullifying Crit); target `T1–T2: 15–25%`, `T3–T4: 25–40%+`.
   - **Tinh Thông Nguyên Tố / Vật Lý (DPS):** Priority #1 on Weapon, Off-hand, Boots; evaluated against tier floor (`T1: 300+`, `T2: 700+`, `T3: 1500+`, `T4: 2800+`).
   - **Tỷ Lệ Chặn % (Knight):** `≤ 100%` Thiếu nghiêm trọng (Boss can Crit you); `> 100%` Đạt chuẩn vô hiệu hóa Chí Mạng Boss.
   - **BUFF ST % + Tăng ST Với Quái Vật %:** Flagged as `Thiếu` if `< 6%` / `< 4%` (direct boss damage multipliers from Companions Lv 20, Map 100%, Guild Buff).
   - **Kháng Nguyên Tố / Kháng Vật Lý (T2+):** Flagged as `Thiếu` if both are `0` at `T2+` (recommend Helmet = Elemental RES, Armor = Physical RES).
   - **LC Ảo Detector:** Flags `BUFF Trị Liệu ≥ 5%` on non-Sage classes, or Elemental Harmony spread across ≥ 3 elements (`max/total < 0.35`) instead of funneling 1 element.
4. **3-Stage CP Recovery Roadmap (triggered when `lcRatioPct < 95%`):**
   - **Giai đoạn 1 — Kéo ngay hôm nay (0 tốn Dawnium):** Chuyển dòng miễn phí tại Micaela (xóa dòng LC ảo), sắp xếp Ảo Thú chuẩn luật `100% / 50% / 20%`, dồn 4 ô Cộng Hưởng Cổ Vật 1 nguyên tố, lắp kín Ngọc bậc cao.
   - **Giai đoạn 2 — Kéo mạnh trong tuần:** Nâng Xe Đẩy ưu tiên **Gỗ & Đá** cao hơn 10–15 cấp, bán nguyên liệu 0 Thể Lực & mảnh trang bị trung gian lên Đấu Giá lấy Dawnium nuôi quay Cổ Vật, tích 6 lượt Phó Bản mới cùng người thật.
   - **Giai đoạn 3 — Vượt tường ải chênh 20–25% LC:** Combo Tượng + Thức Ăn + thử lại 4–5 lần + đổi 2 bộ Mũ Kháng NT / Áo Kháng VL theo Boss.

---

## 4. Approaches Considered

| Approach | Description | Trade-offs | Decision |
|---|---|---|---|
| **A (Selected)** | **Zero-Dependency Gemini SSE Streaming + Local RAG + 2-Tier Self-Learning Cache** (`localStorage` + warm RAM cache) | Zero extra packages, `< 5ms` retrieval, \$0 infra cost, works offline via Local RAG/Rule fallback; learned cache is per-device + warm server instance (can later swap in Supabase/Redis). | **Picked by user** |
| **B** | Vercel AI SDK (`ai` + `@ai-sdk/google`) + Vector Embeddings | Better only for thousands of unstructured articles; adds dependencies, embedding latency/cost per query. | Rejected |
| **C** | In-browser Local AI (WebLLM) or Self-hosted Ollama | 2–4GB client download, breaks on mobile, poor Vietnamese OCR, or requires 24/7 home PC. | Ruled out |

---

## 5. Architecture Across 4 Layers

### Layer 1: `src/database/`
- `types.ts`: Add `StatBenchmarkItem`, `StatBenchmarkStatus` (`"critical_low" | "low" | "optimal" | "excess" | "wasted"`), `CpRecoveryStage`, `ChatMessage`, `LearnedQaEntry`, `ChatRequestPayload`.
- `knowledge-base.ts` (new): Curated verified Q&A & mechanics chunks (damage order, 3-pillar CP, Fantomon 100/50/20, Micaela reroll, Relic 1-element rule, Boss resistance swaps) with source citations (`Prydwen`, `TapTap`, `Reddit`, `Cẩm nang VN`).

### Layer 2: `src/extensions/`
- `power-audit.ts`: Extend `analyzeCurrentPower` to return:
  - `statBenchmarks: StatBenchmarkItem[]` (status, current display, target range, progress %, source note, actionable fix).
  - `cpRecoveryPlan: CpRecoveryStage[]` (3 prioritized stages whenever `lcRatioPct < 95%`, or optimization maintenance plan when `≥ 95%`).

### Layer 3: `src/backend/`
- `knowledge-rag.ts` (new):
  - Normalizes Vietnamese accents + expands bilingual synonyms (`chí mạng`/`crit`/`hội tâm`, `chính xác`/`accuracy`, `ảo thú`/`fantomon`, `cổ vật`/`relic`, `lực chiến`/`cp`/`lc`).
  - Indexes `CLASS_BRANCHES`, `ROADMAP_STAGES`, `FANTOMONS`, `RELICS`, `MECHANICS`, `FAQ_ITEMS`, and `VERIFIED_KNOWLEDGE_CHUNKS`.
  - Exports `retrieveKnowledge(query, topK)` and `findDirectKnowledgeMatch(query)` (high-confidence static match → 0 API cost).
  - Exports `isCacheableGeneralQuestion(question, hasImages, mentionsPersonalStats)` (anti-pollution guard) + warm server RAM `Map` cache (capped at 100 entries, LRU eviction).
- `gemini-advisor.ts`:
  - Fix `maxOutputTokens` to `4096` + `thinkingConfig: { thinkingBudget: 0 }` (with automatic retry without `thinkingConfig` if a candidate model rejects that field) so responses **never truncate**.
  - Add `streamGameChat(...)` using Gemini `streamGenerateContent?alt=sse` (header `x-goog-api-key`, candidate model fallback chain, shared timeout budget, `clearTimeout` in `finally`).
  - Ground every chat turn with top-K RAG chunks + optional live `/tools` character summary + last 6 conversation turns.

### Layer 4: `src/frontend/` & `src/app/`
- `src/app/api/chat/route.ts` (new): Hardened SSE streaming endpoint (`req.json()` separated from schema/enum/base64 `< 3.5MB` validation):
  1. If `forceRefresh !== true` and `images.length === 0`: check **warm server cache** and **high-confidence static RAG direct match** → stream instantly (`source: "knowledge_base"` or `"cache"`, **0 Gemini API calls**).
  2. Otherwise stream from Gemini SSE (`source: "gemini"`), and when complete + `isCacheableGeneralQuestion`, emit a `cacheable: true` event so the client saves `(normalizedQuestion, answer)` into `localStorage` (`sxs_learned_qa_v1`, max 60 entries) and server saves to warm RAM cache.
  3. On missing key / network failure → stream clean Local RAG + Rule Engine answer (`source: "fallback"`).
- `src/frontend/PowerAuditPanel.tsx`:
  - Split inputs into **Core 7–8 Stats** (always visible with `−`/`+` steppers) + collapsible **Advanced Stats & 5 Elemental Harmonies**.
  - Render **Thang Đo Chỉ Số (Đủ / Dư / Thiếu / LC Ảo)** visual gauge cards.
  - Render **Lộ Trình Kéo Lực Chiến Thực (3 Giai Đoạn)** when `lcRatioPct < 95%`.
  - Replace the cramped 1-shot AI box with a quick `"Mở Cố Vấn Chat & So Sánh Ảnh"` CTA that opens the Global Chat Drawer pre-synced with the current `/tools` profile.
- `src/frontend/FloatingGameChat.tsx` (new, lazy-loaded via `next/dynamic(..., { ssr: false })` in `AppShell.tsx`):
  - Floating button in bottom-right across all pages (`💬 Cố Vấn SxS`).
  - Slide-over chat drawer with:
    - Live sync badge (`Đã đồng bộ hồ sơ: Lv 55 • 195K LC • Thuật Sĩ`).
    - Multi-turn chat bubbles with streaming text, source badge (`Kho Tri Thức • 0 API`, `Đã Học • 0 API`, `Gemini AI`, `Rule Engine`), and `"Hỏi lại AI mới nhất"` button on cached answers.
    - Quick question chips + ephemeral image upload (max 3 images, RAM-only, cleared only on success).
    - Learned Q&A manager badge (shows count of learned entries + option to clear local cache).

---

## 6. Verification Plan
- **Unit Tests (Vitest — TDD first):**
  - `tests/extensions.test.ts`: Test `statBenchmarks` (`critical_low`, `low`, `optimal`, `excess`, `wasted` across Sorcerer/Knight/Duelist/Sage) and `cpRecoveryPlan` generation when `lcRatioPct < 95%`.
  - `tests/knowledge-rag.test.ts`: Test accent-insensitive Vietnamese + bilingual retrieval, direct static match threshold, and anti-pollution `isCacheableGeneralQuestion` filter (rejects personal stats & images).
  - `tests/chat-api.test.ts`: Test `/api/chat` input validation, 0-API cache/static hit path, Gemini SSE streaming path with `maxOutputTokens: 4096` + `x-goog-api-key`, and fallback path.
- **Typecheck & Production Build:** `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, `npm.cmd run build`.
- **Live Browser QA (`/browser`):** Verify `/tools` 2-tier inputs + stat gauges + CP recovery roadmap + Global Floating Chat Drawer across pages.
