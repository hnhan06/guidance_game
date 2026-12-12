# Tài Liệu Thiết Kế (Design Spec): Web App Cẩm Nang & Tra Cứu *Sword x Staff*

> **Ngày lập:** 2026-12-12  
> **Dự án:** Sword x Staff Wiki & Companion Hub (bản Việt Nam Funtap + song ngữ Quốc tế)  
> **Tài liệu nguồn mẫu:** `c_m_nang_t_i_u_s_t_th_ng_th_c_l_tr_nh_t2_t3_sword_x_staff.md` + dữ liệu tổng hợp T1–T4 cộng đồng (Prydwen, Reddit, Eden of Gaming, Funtap VN).

---

## 1. Mục Đích & Lý Do (Intent & The Why)

Người chơi *Sword x Staff* — đặc biệt là tân thủ (T1) và người chơi giai đoạn chuyển giao (T2 → T3 → T4) — thường gặp 3 vấn đề lớn:
1. **Bẫy Lực Chiến Ảo & sai lầm tài nguyên không thể hoàn tác:** Xả sớm Đá Ước Nguyện (Stellatie), đúc đủ bộ trang bị trung gian, xả lẻ Năng Lượng Bí Bảo Đại Tác Chiến thay vì gom đủ 3.240, hoặc chọn sai hệ Cổ Vật/dòng nền.
2. **Thông tin phân mảnh giữa nhiều ngôn ngữ:** Tài liệu chuyên sâu thường nằm rải rác bằng tiếng Anh (Prydwen, Reddit) trong khi người chơi Việt Nam dùng bản Funtap với thuật ngữ tiếng Việt.
3. **Thiếu nơi tra cứu nhanh theo giai đoạn & công cụ tự kiểm tra hằng ngày:** Tài liệu dạng văn bản dài rất khó tra nhanh khi đang chơi game trên điện thoại.

**Mục tiêu của Web App:** Tạo một trung tâm tra cứu + công cụ tương tác gọn nhẹ, chia mục rõ ràng cho cả người mới lẫn người chơi lâu, hỗ trợ tìm kiếm tức thì song ngữ Việt–Anh (kể cả không dấu) và lưu tiến độ cá nhân ngay trên trình duyệt mà không cần đăng nhập.

---

## 2. Mục Tiêu, Không Mục Tiêu & Phản Mục Tiêu

### Mục tiêu (Goals)
- **Tân thủ tự định hướng trong 10 giây:** Vào trang chủ chọn đúng giai đoạn hiện tại (`T1 / T2 / T3 / T4`) là thấy ngay mục tiêu cấp độ, việc cần làm hôm nay và sai lầm cần tránh.
- **Tra cứu song ngữ tức thì (`Ctrl+K` / nút tìm kiếm):** Gõ `"Nyxarchon"`, `"thuật sĩ"`, `"thuat si"`, `"stellatie"`, `"khi nao dung quay"` đều trả về kết quả chính xác gồm bài viết, nghề, Ảo Thú, Cổ Vật, Bảo Vật, FAQ và từ điển.
- **Bao phủ trọn vẹn lộ trình T1 → T4:** Dữ liệu cấu trúc sẵn trong `src/data/`, dễ dàng mở rộng lên T5–T7 mà không cần sửa giao diện.
- **Công cụ tương tác thực chiến & Cố vấn AI (lưu `localStorage`):**
  1. **Kiểm tra Sức Mạnh Hiện Tại & Cố vấn AI (Power Audit & AI Advisor):** Nhập hồ sơ thực tế (Cấp độ, Lực chiến, Ngày server, Nghề, Map/Ải, Cấp nghề, Kho tài nguyên & Đồ đang thừa) → Rule Engine tính toán chuẩn xác Lực chiến thực vs Lực chiến ảo, việc cần làm ngay để đi map/cày đồ, lịch **Gacha (Pet / Skill / Cổ Vật)**, bảng phán quyết **Dùng ngay hay Để dành** cho từng món đồ thừa; kết hợp gọi **Gemini AI** qua tầng Backend (`/api/ai-advisor`) để phân tích sâu theo tình huống cụ thể (tự fallback mượt về Rule Engine nếu mất mạng/hết quota).
  2. Bảng Tự kiểm tra 6 ngưỡng tài khoản cá nhân (tự chấm trạng thái Đạt / Cảnh báo / Hành động ngay).
  3. Checklist 6 đầu việc hằng ngày (tự reset theo ngày + đồng hồ cảnh báo trần 36 giờ EXP Giường).
  4. Máy tính Tốc độ (SPD vs Boss SPD → tỷ lệ & mốc lượt hành động CT) + Bộ theo dõi tích trữ 3.240 Năng Lượng Bí Bảo Đại Tác Chiến.
- **Trung tâm Hỏi–Đáp thông minh (Smart FAQ + Từ điển):** Giải đáp 40+ câu hỏi thực chiến thường gặp theo nhóm chủ đề, không cần API key hay backend.
- **Tối ưu Mobile-first & Desktop:** Đọc rõ ràng trên điện thoại (thanh điều hướng dưới màn hình) và rộng rãi trên máy tính (sidebar trái cố định).

### Không mục tiêu (Non-goals)
- Không xây dựng hệ thống đăng nhập, tài khoản người dùng, bình luận hay mạng xã hội.
- Không tích hợp backend database cloud (PostgreSQL/Supabase) hay trang Admin CMS ở phiên bản v1.
- Không tự động cào dữ liệu live từ server game.

### Phản mục tiêu (Anti-goals — làm sai dù kỹ thuật chạy tốt)
- **Nhồi chữ như tường văn bản:** Trang web biến thành bản copy-paste markdown dài dằng dặc, khó đọc trên điện thoại.
- **Tải chậm hoặc kén thuật ngữ:** Người mới gõ tiếng Việt không dấu hoặc tên tiếng Anh từ guide nước ngoài mà báo "Không tìm thấy".
- **Mất dữ liệu công cụ khi F5:** Người dùng nhập 6 ngưỡng tài khoản hoặc tick checklist hằng ngày mà tải lại trang bị xóa sạch.

---

## 3. Các Hướng Tiếp Cận Đã Cân Nhắc (Approaches)

| Hướng | Mô tả | Đánh đổi | Trạng thái |
| :--- | :--- | :--- | :---: |
| **Hướng 1: Next.js (App Router) + TypeScript + Tailwind CSS + `src/data/` + `localStorage`** | Mỗi phân mục chính và từng nhánh nghề (`/classes/[slug]`) có URL riêng (tĩnh/SSG), các mục trong Database hỗ trợ deep-link qua query string (`/database?tab=...&item=...`), dữ liệu kiểm tra kiểu TypeScript, tìm kiếm client-side chuẩn hóa song ngữ, deploy miễn phí lên Vercel. | Có cấu trúc Next.js nhiều file hơn SPA thuần, nhưng vẫn 0 đồng vận hành và không cần DB server. | **Đã chọn** |
| **Hướng 2: Vite + React SPA + JSON tĩnh** | Ứng dụng đơn trang siêu gọn nhẹ, thuần client-side. | Thiếu SEO & preview thẻ link (OG metadata) từng trang khi chia sẻ lên Discord/Facebook/Zalo. | Loại |
| **Hướng 3: Next.js + Supabase PostgreSQL + Admin CMS** | Lưu dữ liệu trên cloud DB và sửa bài qua giao diện web. | Quá nặng cho giai đoạn v1 (thêm auth, migration, quản trị DB) trong khi chưa cần tính năng cộng đồng. | Loại |

**Lý do chốt Hướng 1:** Cân bằng tốt nhất giữa tốc độ tải tức thì, khả năng chia sẻ link từng hướng dẫn/build trong bang hội, dễ mở rộng dữ liệu T5–T7 nhờ TypeScript schema và chi phí vận hành bằng 0.

---

## 4. Ràng Buộc Kỹ Thuật & Quy Chuẩn (Constraints)

- **Framework & Runtime:** Next.js 15+ (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS.
- **Triển khai gọn nhẹ + AI Hybrid an toàn:** Toàn bộ dữ liệu đọc từ `src/database/`. Tầng Backend cung cấp route `/api/ai-advisor` kết nối **Gemini API** (đọc `process.env.GEMINI_API_KEY`, hỗ trợ tùy chọn key người dùng nhập ở header nếu muốn) với cơ chế tự động fallback về Rule Engine nội bộ khi không có key, mất mạng hoặc lỗi quota — đảm bảo app luôn hoạt động 100% ở mọi môi trường.
- **Lưu trữ phía trình duyệt:** Dùng `localStorage` với tiền tố khóa `sxs_v1_*` (có fallback an toàn cho SSR/hydration và trình duyệt chặn storage).
- **Tìm kiếm chuẩn hóa tiếng Việt & song ngữ:** Bộ chuẩn hóa chuỗi phải bỏ dấu tiếng Việt (`đ/Đ → d`, NFD strip diacritics), không phân biệt hoa/thường, khớp trên cả `nameVi`, `nameEn`, `aliases[]`, `tags[]`, và `summary`.
- **Phong cách giao diện (Dark Fantasy RPG — kiểu Prydwen):**
  - Nền tối dịu mắt (slate/obsidian đậm `#0b0f19` – `#131a2a`), bề mặt thẻ có viền mảnh `#1f2937` – `#2b364d`.
  - Màu nhấn chính: Vàng đồng cổ điển (`amber/gold`) cho tiêu đề/mốc quan trọng & Xanh lam nguyên tố (`sky/cyan`) cho liên kết/trạng thái tương tác.
  - Quy chuẩn màu phân bậc hiếm đúng ngôn ngữ game: **Lam (Rare — `#38bdf8`)**, **Tím (Epic — `#a855f7`)**, **Vàng (Legendary — `#f59e0b`)**, **Đỏ (Mythic — `#ef4444`)**.
  - Màu nguyên tố: Ánh Sáng (`amber`), Bóng Tối (`purple`), Lửa (`orange/red`), Nước/Băng (`cyan`), Vật Lý (`slate/rose`).
- **Tương thích thiết bị:** Responsive hoàn chỉnh từ `360px` (mobile) đến `1440px+` (desktop). Mọi bảng số liệu rộng phải cuộn ngang mượt hoặc chuyển dạng thẻ trên mobile.
- **Ngôn ngữ hiển thị:** Tiếng Việt (chuẩn bản Funtap) làm ngôn ngữ chính, kèm tên tiếng Anh đặt trong ngoặc hoặc badge phụ để đối chiếu dễ dàng.
- **Độ chính xác dữ liệu (Data Integrity):** Số liệu T2 → T3 bám sát 100% tài liệu mẫu. Dữ liệu T1, T4 và các thực thể mở rộng (`Pandarial`, `Aegiswing`, `Cây Thần Vàng`, `Đá Triết Gia`) sử dụng thông tin đã kiểm chứng từ nguồn cộng đồng (Prydwen, Reddit, Funtap VN) — **tuyệt đối không tự bịa chỉ số**; những mốc chưa có số liệu cứng (như ngưỡng LC chi tiết từng tầng T4) sẽ ghi chú rõ ràng theo định hướng cộng đồng.
- **Hình ảnh & Biểu tượng *(đề xuất kỹ thuật cho v1)*:** Sử dụng hệ thống icon vector (`lucide-react`), huy hiệu nguyên tố/nghề SVG và khung viền phân bậc hiếm (Lam/Tím/Vàng/Đỏ) thay vì cào ảnh bản quyền từ game. Mọi thực thể trong `src/data/types.ts` vẫn có sẵn trường tùy chọn `imageUrl?: string` để về sau chỉ cần chép ảnh thật vào `public/images/` là tự hiển thị.

---

## 5. Kiến Trúc Thông Tin & Chi Tiết 7 Phân Mục

### Khung điều hướng chung (App Shell)
- **Header cố định trên cùng:** Logo `Sword x Staff Wiki`, thanh kích hoạt tìm kiếm toàn cục `Ctrl+K` (luôn thấy trên cả mobile & desktop), nút truy cập nhanh **Công cụ**.
- **Desktop (`lg+`):** Sidebar trái cố định liệt kê 7 mục chính + nhóm truy cập nhanh theo giai đoạn (`T1 / T2 / T3 / T4`).
- **Mobile (`< lg`):** Thanh điều hướng 5 nút chính ở đáy màn hình (`Tân Thủ`, `Lộ Trình`, `Nghề`, `Database`, `Công Cụ`) + menu mở rộng cho `Cơ Chế/ROI` và `Hỏi–Đáp`.
- **Global Search Modal (`Ctrl+K`):** Gõ từ khóa ra ngay kết quả phân nhóm (Nghề, Ảo Thú, Cổ Vật/Bảo Vật, Lộ Trình, Cơ Chế, Hỏi–Đáp, Thuật Ngữ), hỗ trợ phím mũi tên & Enter.

### Mục 1: Trang Chủ & Cổng Tân Thủ (`/`)
- **Hero + Thanh tìm kiếm lớn** kèm các chip gợi ý nhanh (ví dụ: `"Chuyển chức T3"`, `"Nyxarchon"`, `"3.240 Bí Bảo"`, `"Dừng quay Stellatie"`, `"Lực chiến ảo"`).
- **Bộ chọn giai đoạn nhanh (`T1` | `T2` | `T3` | `T4`):** Khi bấm chọn, hiển thị tóm tắt mục tiêu cấp độ, khu vực bản đồ, 3 việc ưu tiên nhất và 2 sai lầm chết người của giai đoạn đó + nút đi thẳng vào lộ trình chi tiết.
- **Lối tắt 6 thẻ chức năng chính** cho người mới dễ nhìn toàn cảnh app.

### Mục 2: Lộ Trình Tăng Cấp T1 → T4 (`/roadmap`)
- **Thanh chuyển giai đoạn:**
  - **T1 — Khởi Đầu (Ngày 1–4 • Lv 1–44 • Verdantglade / Làng Guimu):** Chọn Kiếm hay Trượng, quy tắc 4 chủ động + 4 bị động phối hợp, ưu tiên dòng nền hơn phẩm màu, nhặt 0 thể lực bán Nhà Đấu Giá, nâng Xe Đẩy, vào Bang hội sớm.
  - **T2 — Rặng Núi Tro Tàn (Ngày 4–12 • Lv 44–81 • Cinder Ridge):** Mở Ảo Thú ở Lv 50, vượt tường lực chiến Cinder Ridge 5 bằng combo Tượng + Thức ăn, mở Bí Bảo Đại Tác Chiến từ Ngày 8, kế hoạch 3 chặng chi tiết (Ngày 7–8, Ngày 9–11, chuẩn bị chốt Tổng cấp nghề 48 & T2 cấp 16, tích `≥ 3.000 Dawnium` và `6 lượt Phó Bản`).
  - **T3 — Aqualis (Ngày 12–46 • Lv 82–105 • Aqualis IX):** Điều kiện mở T3 (`Lv 82` + `Tổng nghề 48` + `T2 cấp 16`), biểu đồ ngưỡng LC chuẩn (`190k → 320k → 480k → 580k → 930k → 1.450k–2.050k`), xả kho Stellatie/Covenite/Vé Kỹ Năng, mẹo tích bảo hiểm (Pity Building) Ngọc Aqualis, chuyển nghề linh hoạt từ Lv 100.
  - **T4 — Loong Haven / Mùa 2 (Ngày 47+ • Lv 106+ • Loong Haven):** Mở chuyển chức T4, mở rộng ô ngọc, Ảo Thú trưởng thành, phó bản cuối mùa và định hướng chuyển meta endgame.
- **Bảng Ngưỡng Lực Chiến & Mẹo vượt ải chênh lệch 20–25% LC** (Tượng + Thức ăn + thử lại 4–5 lần).
- **Kỷ luật vận hành hằng ngày & Thang mua lượt Bí Cảnh** (`F2P: 2/2/2/2`, `Nạp nhẹ: 4/2/2/4`, `Nạp vừa: 4/2/4/4`).

### Mục 3: Nghề & Build (`/classes` và `/classes/[slug]`)
- **Cây Chuyển Chức tương tác T1 → T4:**
  - Nhánh Kiếm (Chiến Binh / Warrior):
    - `Đấu Sĩ (Duelist)` → `Cuồng Chiến (Berserker)` → `Chinh Phạt (Conqueror)`
    - `Kỵ Sĩ (Knight)` → `Thánh Kỵ Sĩ (Paladin)` → `Hộ Vệ (Guardian)`
  - Nhánh Trượng (Pháp Sư / Mage):
    - `Thuật Sĩ (Sorcerer)` → `Đại Pháp Sư (Archmage)` → `Hủy Diệt (Destroyer)`
    - `Hiền Triết (Sage)` → `Bí Thuật Sư (Arcanist)` → `Khống Chế (Controller)`
- **Trang chi tiết từng nhánh nghề (`/classes/[slug]`):**
  - Vai trò, hệ nguyên tố chủ đạo, mức độ thân thiện tân thủ / F2P.
  - Dòng phụ chính (ngay dưới dòng chính) & thứ tự ưu tiên 4 dòng phụ.
  - Hệ Cổ Vật bắt buộc (dồn 4 ô Cộng Hưởng 1 nguyên tố) & lựa chọn Rương Mythic.
  - Lộ trình Ảo Thú (Khởi đầu → Mục tiêu dài hạn).
  - Mẹo đổi Bí Thuật / Kỹ năng đánh Boss (ví dụ Thuật Sĩ tháo *Ảo Ảnh Hư Không* lắp 4 chiêu sát thương; Tinh Thông > 100–150% đổi *Nguyên Tố Hòa Hợp* sang *Bí Thuật Sấm Sét*; Boss lớn dùng *Thuật Rồng Nước* & *Divine Wrath*; Hiền Triết không mang triệu hồi khi gặp Boss hút máu tầng S Aqualis; Kỵ Sĩ đẩy Chặn > 100%).

### Mục 4: Cơ Sở Dữ Liệu Tra Cứu (`/database`)
Giao diện dạng **Tab + Bộ lọc đa tiêu chí + Ô tìm kiếm cục bộ**, hỗ trợ **deep-link qua query string** (`/database?tab=fantomons&item=nyxarchon`) để khi bấm kết quả từ Global Search (`Ctrl+K`) hoặc gửi link cho bạn bè sẽ tự mở đúng tab và khung chi tiết (Detail Drawer/Panel) của thực thể đó *(đề xuất kỹ thuật: gọn nhẹ hơn việc sinh hàng chục trang con mỏng cho từng item)*:
1. **Ảo Thú (Fantomons):** Lọc theo Tier (`S / A / B`), Phẩm hiếm (`Đỏ / Vàng / Tím`), Vai trò (`DPS / Hỗ trợ / Chống chịu`). Dữ liệu đầy đủ cho `Pandarial`, `Nyxarchon`, `Aegiswing`, `Zeioletus`, `Sylvaerie`, `Armopi`, kèm hộp giải thích cơ chế 4 ô (`100% / 50% / 50% / 50%` + dự bị `20%`, lưu ý pet ra trận không bắt buộc ở ô chính).
2. **Bảo Vật & Cổ Vật (Treasures & Relics):** Phân biệt rõ Bảo Vật xuyên mùa bắt buộc săn (`Tượng Thần May Mắn / Lucky Statue` +10–60% nhân đôi rương Phó Bản Ngày, `Đá Nguyên Thủy / Primal Gem` +10–60% lượng Ngọc, `Cây Thần Vàng`, `Đá Triết Gia`), Cổ Vật theo khu vực (Rặng Núi Tro Tàn II *Luminous Edict*, khu V *Crown of Unbinding*, *Sổ Tay Anh Hùng*), quy tắc quay Cổ Vật đạt 50–70% vương quốc mới chuyển vùng.
3. **Đồng Hành (Companions):** Quy tắc mốc cấp (`Tất cả Lv 20` → `Khớp hệ Lv 50` mở Chí Mạng/Chính Xác/Chặn → `Lv 70` → `Lv 100`), cảnh báo không ép cấp 60 chỉ lấy Skin (ROI 5/100).
4. **Sự Kiện & Cửa Hàng (Events & Shops):**
   - **Bí Bảo Đại Tác Chiến (Grand Treasure Hunt):** Chu kỳ 2–3 tuần, bảo lưu năng lượng, bảng chọn quà tối ưu Tầng 1 → Tầng 5 (kèm cảnh báo không đổi Stellatie ở Tầng 4).
   - **Lucky Bingo / Lucky Scratch:** Quy tắc giữ 200–300 Trái Định Mệnh.
   - **Shop Hỗn Độn & Kèo Molly:** Chỉ mua Lò Rèn Nguyên Thủy; giữ quỹ `≥ 3.000 Dawnium` săn Kèo Molly giảm 40–50% (tối đa 10 lượt/tuần nhà bạn bè).

### Mục 5: Cơ Chế Game & Hiệu Quả Chi Tiêu (`/mechanics`)
- **4 Tầng Công Thức Sát Thương (Damage Pipeline):** Trình bày trực quan theo sơ đồ tầng (Tầng 1: Đỡ Đòn `Chặn − Chính Xác` xét trước Chí Mạng → Tầng 2: Chí Mạng & Dòng Nền → Tầng 3: Ô Lưới Boss Lớn multi-hit & 4 ô Cộng Hưởng Cổ Vật → Tầng 4: Bậc Ngọc 1,5x & Chuyển Dòng miễn phí tại thợ rèn Micaela, chi phí tẩy dòng Mythic `100 / 300 / 1.200 / 3.200 Đá`).
- **Thực Nghiệm Tốc Độ (SPD) & Lượt Hành Động (CT):** Bảng mốc 50 hiệp (`5.730 → 65 CT`, `7.200 → 67 CT`, `8.900 → 70 CT`, `10.800 → 72 CT`) và quy tắc tỷ lệ SPD so với Boss (`< 1,1x`, `1,1x–1,9x`, `2,0x`, `7,4x`).
- **Bảng Xếp Hạng ROI Gói Nạp & Đánh Giá Ngoại Trang (Skin):**
  - Top 5 gói nạp kèm ROI Score (Thẻ Tháng `98/100`, Quỹ Ảo Khế `92/100`, Gói Khởi Đầu/Mở Map `86/100`, Chiến Lệnh `82/100`, Mốc Nhỏ Bí Bảo/Thẻ Tuần `75/100`; bổ sung Sổ Tay Anh Hùng `70/100`).
  - Nhóm gói cần tránh, quy tắc điểm VIP (chỉ cộng khi tiêu dùng thực tế, không cộng lúc mua Voucher), và đánh giá Skin (ROI `5/100` và `18/100`).

### Mục 6: Công Cụ Tương Tác (`/tools`)
Toàn bộ trạng thái lưu vào `localStorage` (kèm nút "Đặt lại mặc định"):
1. **Bảng Tự Kiểm Tra 6 Ngưỡng Tài Khoản (Chuẩn bị T2 → T3):**
   - *(Đề xuất kỹ thuật)* Giữ đúng 6 ngưỡng chuẩn xác của giai đoạn chuyển giao T2 → T3 từ tài liệu mẫu (kèm banner gợi ý nhanh cho người chơi T1/T4 nhảy về đúng lộ trình của họ, tránh bịa ngưỡng số giả cho T4).
   - Người dùng nhập: (1) Nhánh nghề đang chơi (`Thuật Sĩ / Đại Pháp Sư`, `Hiền Triết`, `Đấu Sĩ`, `Kỵ Sĩ`), (2) Ngân sách (`F2P / Nạp nhẹ / Nạp vừa`), (3) Tổng cấp nghề `/ 48` & Cấp nghề T2 `/ 16`, (4) `Dawnium` & `Trái Định Mệnh`, (5) Số Tinh Thể Ảo Thú hiện có (`/ 60` hoặc `/ 120`) & 4 Pet chính, (6) Chỉ số thực chiến chủ chốt theo đúng nghề đã chọn (`% Tinh Thông Nguyên Tố` với Thuật Sĩ/Hiền Triết; `% Tỷ Lệ Chặn` với Kỵ Sĩ; `% Chí Mạng & Chính Xác` với Đấu Sĩ).
   - Hệ thống tự đánh giá từng hạng mục (**Đạt chuẩn / Cần chú ý / Cảnh báo đỏ**) và xuất danh sách **Hành động khuyến nghị ngay lập tức** (ví dụ: chạm `48/16` → hiện cảnh báo đỏ "Dừng xả Stellatie ngay"; `Dawnium < 3.000` → cảnh báo giữ quỹ săn Kèo Molly; Thuật Sĩ có `Tinh Thông ≥ 100%` → gợi ý đổi *Nguyên Tố Hòa Hợp* sang *Bí Thuật Sấm Sét*; Kỵ Sĩ có `Chặn ≤ 100%` → cảnh báo đẩy vượt mốc 100% để vô hiệu hóa Chí Mạng Boss).
2. **Checklist 6 Đầu Việc Hằng Ngày + Bộ Đếm EXP Giường 36h:**
   - 6 checkbox tương ứng 6 đầu việc bắt buộc hằng ngày (tự phát hiện sang ngày mới để gợi ý reset hoặc tự reset theo ngày local).
   - Nút "Vừa thu hoạch EXP Giường" lưu timestamp và hiển thị thời gian đã tích lũy / cảnh báo sắp chạm trần 36 giờ.
3. **Máy Tính SPD/CT & Theo Dõi Tích Trữ Bí Bảo (3.240 Năng Lượng):**
   - Nhập `SPD Nhân Vật` & `SPD Boss` → tính ngay tỷ lệ `x`, phân loại vùng (`Thấp hơn Boss < 1,1x`, `Chuẩn PvE 1,1x–1,9x`, `Đột phá 1 ≥ 2,0x`, `Đột phá 2 ≥ 7,4x`), ước tính số lượt CT / 50 hiệp theo bảng nội suy thực nghiệm và đưa khuyến nghị có nên đầu tư thêm SPD hay chuyển sang Tinh Thông/Chí Mạng.
   - Nhập `Năng Lượng Aurodrasil hiện có` → thanh tiến độ tới mốc `3.240`, tính số năng lượng còn thiếu và ước tính số tuần tích lũy (dựa trên mức ~2.250/tuần) + lời khuyên "Chờ tích thêm" hay "Đủ dọn 5 tầng".

### Mục 7: Trung Tâm Hỏi–Đáp & Từ Điển (`/faq`)
- **Smart FAQ:** Lọc theo 6 chủ đề (`Tân thủ & Chuyển chức`, `Sát thương & Lực chiến ảo`, `Trang bị & Ngọc`, `Ảo Thú & Đồng Hành`, `Sự kiện & Tài nguyên`, `Nạp tiền & Skin`), thanh tìm kiếm tức thì khớp câu hỏi tự nhiên + câu trả lời ngắn gọn kèm link nhảy thẳng tới mục chi tiết liên quan.
- **Từ Điển Thuật Ngữ Việt – Anh:** Bảng tra cứu nhanh đối chiếu thuật ngữ Funtap VN ↔ Quốc tế (ví dụ: *Đá Ước Nguyện ↔ Stellatie*, *Ảo Thú ↔ Fantomon*, *Rặng Núi Tro Tàn ↔ Cinder Ridge*, *Bí Bảo Đại Tác Chiến ↔ Grand Treasure Hunt*, *Kèo Molly ↔ Molly's Deal*, *Chuyển Dòng ↔ Stat Transfer / Micaela*, *Tích bảo hiểm ↔ Pity Building*).

---

## 6. Kiến Trúc Chia 4 Tầng Rõ Ràng (`src/`)

Dự án áp dụng mô hình **Modular 4 tầng** trong 1 repo Next.js để dễ quản lý, kiểm soát và mở rộng (chạy 1 lệnh `npm run dev` trên local):

1. **Tầng Database (`src/database/`):**
   - `types.ts`: Toàn bộ TypeScript interfaces (`TierId`, `Rarity`, `ElementType`, `ClassBranch`, `RoadmapPhase`, `Fantomon`, `RelicItem`, `CompanionMilestone`, `EventGuide`, `RoiPack`, `FaqItem`, `GlossaryTerm`, `SearchDocument`, `PowerAuditInput`, `PowerAuditReport`).
   - `classes.ts`, `roadmap.ts`, `fantomons.ts`, `relics.ts`, `mechanics.ts`, `faq.ts`: Dữ liệu game chuẩn hóa T1–T4, tách file rõ ràng từng thực thể.
   - `index.ts`: Cổng xuất dữ liệu thống nhất cho tầng Backend & Extensions.
2. **Tầng Extensions (`src/extensions/`):**
   - Các module công cụ tính toán cắm-rút độc lập (pure functions, 100% có unit test):
     - `power-audit.ts`: Bộ phân tích sức mạnh hiện tại (so sánh mốc LC theo Cấp/Ngày, phát hiện LC ảo, lộ trình đi map/cày đồ, quyết định Gacha Pet/Skill/Cổ Vật, bảng phán quyết **Dùng ngay hay Để dành** cho đồ thừa).
     - `account-checker.ts`: Đánh giá 6 ngưỡng chuẩn bị T2 → T3 theo từng nghề.
     - `spd-calculator.ts`: Tính tỷ lệ SPD vs Boss & nội suy lượt hành động CT / 50 hiệp.
     - `treasure-tracker.ts`: Theo dõi tiến độ tích 3.240 Năng Lượng Bí Bảo & tính thời gian EXP Giường 36h.
     - `registry.ts`: Danh mục các extension đã đăng ký để UI tự render hoặc mở rộng thêm tool mới dễ dàng.
3. **Tầng Backend (`src/backend/`):**
   - `search-engine.ts`: Chuẩn hóa chuỗi tiếng Việt không dấu (`normalizeText`), dựng chỉ mục hợp nhất song ngữ (`buildSearchIndex`), chấm điểm tìm kiếm (`searchAll`).
   - `gemini-advisor.ts`: Xây dựng prompt hệ thống grounded vào kết quả Rule Engine + database game, gọi Gemini API (`gemini-2.5-flash` qua REST/fetch chuẩn, không cần SDK cồng kềnh), xử lý timeout & fallback mượt.
   - `audit-service.ts`: Điều phối tầng Extensions + Gemini Advisor cho API route `/api/ai-advisor`.
4. **Tầng Frontend (`src/frontend/`):**
   - `components/layout/`: `AppShell`, `Sidebar`, `MobileNav`, `GlobalSearchModal`.
   - `components/ui/`: `RarityBadge`, `ElementBadge`, `StageSelector`, `SectionCard`.
   - `components/tools/`: `PowerAuditPanel` (form nhập Cấp/LC/Nghề/Kho đồ thừa + kết quả Rule Engine + nút Phân tích chuyên sâu Gemini AI), `AccountThresholdsPanel`, `DailyChecklistPanel`, `SpdAndTreasurePanel`.
   - `hooks/useLocalStorage.ts`: Hook lưu trạng thái an toàn với SSR/hydration (`sxs_v1_*`).
5. **Lớp Routing mỏng (`src/app/`):**
   - Các trang App Router (`/`, `/roadmap`, `/classes`, `/classes/[slug]`, `/database`, `/mechanics`, `/tools`, `/faq`) và API route (`/api/ai-advisor/route.ts`) chỉ làm nhiệm vụ kết nối giữa `src/frontend/` và `src/backend/`.

---

## 7. Phần Giao Quyền Cho Người Triển Khai (What's Left to the Builder)

- Chọn bộ icon phù hợp (khuyên dùng `lucide-react`) và font chữ tiếng Việt sắc nét (khuyên dùng `Be Vietnam Pro` + `JetBrains Mono` qua `next/font/google`).
- Thiết kế chi tiết spacing, hover state, hiệu ứng chuyển tab, badge màu và cấu trúc component con (`src/components/*`).
- Cài đặt khung kiểm thử (`vitest` hoặc `jest`) để chạy unit test cho `src/lib/search.ts` và `src/lib/calculators.ts`, cùng bước verify `npm run build` sạch lỗi TypeScript/Next.js.
- Bổ sung dữ liệu mở rộng (ví dụ thêm các câu hỏi FAQ tân thủ T1/T4) miễn là nhất quán với các số liệu đã chốt trong tài liệu này.
