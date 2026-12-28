# Sword x Staff Virtual Assistant, Real Game Images & 7-Slot Hybrid OCR Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform Sword x Staff Wiki into a clean virtual assistant with real in-game skill/asset images, a 7-slot Hybrid OCR uploader (local `tesseract.js` + OpenRouter Vision fallback), an Assistant Home dashboard, and concise copy without `SEA` labels or parenthetical clutter.

**Architecture:** Preserve the 4-layer modularity (`src/database/` -> `src/extensions/` -> `src/backend/` -> `src/frontend/` & `src/app/`). Pure deterministic OCR text parsing and fuzzy dictionary matching live in `src/extensions/local-ocr-parser.ts`; OpenRouter Vision fallback lives in `src/backend/ocr-stats-service.ts`; UI components and hooks live in `src/frontend/`.

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Vitest, `tesseract.js`, OpenRouter Chat Completions API.

## Global Constraints

- Zero occurrences of `\bSEA\b` in visible UI copy (`src/app/`, `src/frontend/components/`).
- Remove `QUICK_PRESETS` ("Mẫu nhanh") completely from `AgentWorkspace.tsx`.
- Remove unnecessary parenthetical clutter across UI (e.g. `(Model gemini...)`, `Mở rộng Bảng Đầy Đủ (DEF, HP, Hòa Hợp 5 hệ, Kháng, Tài nguyên Gacha)` -> `Bảng chỉ số đầy đủ`, `(Chấm Độ Khớp ML)`, `(Base ...)`, `(Tier T3)`).
- Shorten verbose page descriptions across all pages to concise, scannable assistant-style copy.
- Never commit `.env*`, secrets, DB dumps, or `.worktrees/`.
- Every task must keep `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, and `npm.cmd run build` green.

## Review Focus

1. Partial 7-slot uploads (e.g. only 2/7 slots provided) must still parse and fill cleanly without requiring all 7 images.
2. Offline / missing `OPENROUTER_API_KEY`: local OCR must work 100% offline; AI deep scan returns a concise Vietnamese error without losing form state.
3. Missing or broken remote image URLs during sync: `scripts/sync-game-images.ts` logs un-fetched slugs without crashing and `RpgItemFrame` handles `onError` gracefully.
4. State sync between `AssistantDashboard` and `AgentWorkspace` / `DailyChecklistPanel` via shared `localStorage` keys (`sxs_v1_daily_checklist`, `sxs_v1_power_audit`).
5. Backward compatibility for `OpponentComparePanel` using `ScreenshotStatUploader` in `mode="single"`.

---

### Task 1: Sync Real In-Game Skill & Asset Images

**Files:**
- Create: `scripts/sync-game-images.ts`
- Modify: `src/database/game-assets.ts`, `src/database/catalog/skills.json` (and `relics.json` / `monsters.json`), `src/frontend/components/ui/Badges.tsx`, `src/frontend/components/agent/LoadoutPicker.tsx`, `src/frontend/components/classes/ClassTierBuildExplorer.tsx`, `src/frontend/components/database/EncyclopediaExplorer.tsx`
- Test: `tests/encyclopedia-catalog.test.ts`

- [ ] **Step 1:** Write failing test in `tests/encyclopedia-catalog.test.ts` asserting `resolveGameAssetImage` prefers `imageSrc`/`iconUrl` and mapped skills resolve to `/images/game/skills/...` rather than `/images/game/skill-*.svg`.
- [ ] **Step 2:** Run `npx.cmd vitest run tests/encyclopedia-catalog.test.ts` and verify failure.
- [ ] **Step 3:** Implement `scripts/sync-game-images.ts`, run it to download official in-game images into `public/images/game/`, update `iconUrl` in `src/database/catalog/*.json` and `src/database/game-assets.ts`.
- [ ] **Step 4:** Update `RpgItemFrame` (`Badges.tsx`) with `onError` fallback and pass `imageSrc={skill.iconUrl}` in `LoadoutPicker.tsx`, `ClassTierBuildExplorer.tsx`, `EncyclopediaExplorer.tsx`.
- [ ] **Step 5:** Run `npx.cmd vitest run tests/encyclopedia-catalog.test.ts` -> PASS. Commit.

### Task 2: 7-Slot Local OCR Parser & Fuzzy Matcher (`tesseract.js`)

**Files:**
- Modify: `package.json` (install `tesseract.js`)
- Create: `src/extensions/local-ocr-parser.ts`
- Create: `src/frontend/hooks/useLocalOcr.ts`
- Test: `tests/local-ocr-parser.test.ts`

- [ ] **Step 1:** Write failing unit tests in `tests/local-ocr-parser.test.ts` for `parseStatsFromOcrText`, `matchSkillsFromOcrText`, `matchFantomonFromOcrText`, and `mergeSevenSlotOcrResults`.
- [ ] **Step 2:** Run `npx.cmd vitest run tests/local-ocr-parser.test.ts` and verify failure.
- [ ] **Step 3:** Install `tesseract.js`, implement `src/extensions/local-ocr-parser.ts` and `src/frontend/hooks/useLocalOcr.ts`.
- [ ] **Step 4:** Run `npx.cmd vitest run tests/local-ocr-parser.test.ts` -> PASS. Commit.

### Task 3: Replace Gemini Vision with OpenRouter Vision Fallback (1–7 Images)

**Files:**
- Modify: `src/backend/ocr-stats-service.ts`, `src/app/api/ocr-stats/route.ts`, `.env.example`
- Test: `tests/ocr-stats.test.ts`

- [ ] **Step 1:** Update `tests/ocr-stats.test.ts` with failing tests for OpenRouter endpoint, `Authorization: Bearer` header, 1–7 image validation, 503 missing `OPENROUTER_API_KEY`, 404/429 fallback, 401 short-circuit, and `equippedLoadout` extraction.
- [ ] **Step 2:** Run `npx.cmd vitest run tests/ocr-stats.test.ts` and verify failure.
- [ ] **Step 3:** Implement OpenRouter Vision service in `src/backend/ocr-stats-service.ts`, update `src/app/api/ocr-stats/route.ts` and `.env.example`.
- [ ] **Step 4:** Run `npx.cmd vitest run tests/ocr-stats.test.ts` -> PASS. Commit.

### Task 4: 7-Slot Personal Uploader UI, Remove Quick Presets & Strip Parenthetical Clutter

**Files:**
- Modify: `src/frontend/components/agent/ScreenshotStatUploader.tsx`, `src/frontend/components/agent/AgentWorkspace.tsx`, `src/frontend/components/agent/OpponentComparePanel.tsx`
- Test: `tests/ui-design-tokens.test.ts`

- [ ] **Step 1:** Upgrade `ScreenshotStatUploader.tsx` with `mode?: "7-slot" | "single"`, 7 numbered slots, multi-file upload, `Ctrl+V` paste, "Quét nhanh" (local OCR) & "Quét sâu bằng AI" (OpenRouter).
- [ ] **Step 2:** Remove `QUICK_PRESETS` and parenthetical clutter from `AgentWorkspace.tsx`; wire extracted `equippedLoadout` + `stats`.
- [ ] **Step 3:** Update `OpponentComparePanel.tsx` to `mode="single"`.
- [ ] **Step 4:** Run `npx.cmd tsc --noEmit` and `npx.cmd vitest run` -> PASS. Commit.

### Task 5: Virtual Assistant Home Dashboard + Global Copy Shortening & SEA Removal

**Files:**
- Create: `src/frontend/components/home/AssistantDashboard.tsx`
- Modify: `src/app/page.tsx`, `src/frontend/components/qa/QaWorkspace.tsx`, `src/frontend/components/tools/DailyChecklistPanel.tsx`, `src/frontend/components/database/CodesPanel.tsx`, `src/frontend/components/agent/LoadoutPicker.tsx`, `src/frontend/components/layout/AppShell.tsx`, `src/app/classes/page.tsx`, `src/app/database/page.tsx`
- Test: `tests/ui-copy-cleanup.test.ts`

- [ ] **Step 1:** Write failing test `tests/ui-copy-cleanup.test.ts` checking zero `\bSEA\b`, zero `Mẫu nhanh`, zero `Model gemini` in UI files and `HomePage` rendering `AssistantDashboard`.
- [ ] **Step 2:** Run `npx.cmd vitest run tests/ui-copy-cleanup.test.ts` and verify failure.
- [ ] **Step 3:** Implement `AssistantDashboard.tsx` and update `src/app/page.tsx` + shorten UI copy across all listed pages/components.
- [ ] **Step 4:** Run `npx.cmd vitest run`, `npx.cmd tsc --noEmit`, `npm.cmd run build` -> PASS. Commit.
