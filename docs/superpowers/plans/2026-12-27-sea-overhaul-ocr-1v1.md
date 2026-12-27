# Implementation Plan: Sword x Staff SEA Overhaul

- [x] Step 1: Write spec & plan docs and verify baseline Vitest suite
- [ ] Step 2: Navbar hover-reveal single-line + rename `/agent` to "Cá nhân" + hide catalog counts
- [ ] Step 3: Update `src/database/codes.ts` and `CodesPanel.tsx` for SEA Giftcodes
- [ ] Step 4: Generate game visuals in `public/images/game/` and wire `RpgItemFrame` across wiki & loadout
- [ ] Step 5: Audit & fix flat vs `%` stat units across `database/`, `extensions/`, `frontend/`
- [ ] Step 6: Implement hardened `/api/ocr-stats` + `src/backend/ocr-stats-service.ts` + tests
- [ ] Step 7: Build `src/extensions/opponent-compare.ts`, `ScreenshotStatUploader`, `OpponentComparePanel`, and update `AgentWorkspace`
- [ ] Step 8: Run `vitest run`, `tsc --noEmit`, `npm run build`, and live browser check
