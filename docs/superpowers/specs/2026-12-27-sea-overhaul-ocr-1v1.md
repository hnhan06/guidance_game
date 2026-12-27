# Design Spec: Sword x Staff SEA Overhaul (Navbar, SEA Codes, Game Images, Personal OCR, 1-vs-1 Compare, Flat vs % Stats)

## Goals
1. **Navbar UX**: Hide text labels by default (icon-only compact pills); reveal each label smoothly on a single line (`whitespace-nowrap`) on hover/focus; rename `/agent` from `"Tối Ưu Sức Mạnh ML"` to `"Cá nhân"`.
2. **Hide Catalog Counts**: Remove numeric counts (`(342)`, `(261)`, `870+ mục`, etc.) from the Home page, Hero search bar, Global search modal, Navbar search button, and Encyclopedia category tabs.
3. **SEA Giftcodes & Alignment**: Replace mixed/Funtap VN references with verified **Sword x Staff SEA** codes from official SEA Facebook/Discord/Google sources, and include both Android/PC and iOS (`swordxstaff.boltray.com`) redemption steps.
4. **Game Visuals**: Generate cohesive RPG artwork for the 4 Classes, 3 Holy Beast Bosses, 4 UR Fantomons, and Elemental/Category icons in `public/images/game/`, mapped via `src/database/game-assets.ts` and rendered in `RpgItemFrame` with SVG fallback.
5. **Flat vs `%` Stat Audit**: Ensure all flat stats (`Tinh Thông Nguyên Tố`, `Tinh Thông Vật Lý`, `Kháng Nguyên Tố`, `Kháng Vật Lý`, `Trúng/Kháng Hiệu Quả`, `Hòa Hợp`, `ATK`, `DEF`, `HP`, `SPD`) use flat numbers (no `%`), while percentage stats (`Chí Mạng %`, `ST CM %`, `Chính Xác %`, `Chặn %`, `BUFF ST %`, `Kháng ST %`, `BUFF Trị Liệu %`, `ST Quái %`) explicitly show `%`.
6. **Hardened Screenshot OCR (`/api/ocr-stats`)**: Server-side Gemini Vision API (`x-goog-api-key` header, ordered fallback chain, shared `AbortController` timeout, strict payload & schema validation) to auto-fill personal and opponent stat sheets from screenshots.
7. **Personal Workspace & 1-vs-1 Opponent Comparison**: Remove `"Chia sẻ Link"`, remove `"Đồng bộ Top Server"` / Supabase Cloud sync & fake Top Server leaderboard, and replace with **1-vs-1 Opponent Screenshot Comparison** + prioritized **Catch-Up Action Plan** (`src/extensions/opponent-compare.ts`).
