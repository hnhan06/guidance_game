# ⚔️ Sword x Staff Wiki & Cố Vấn Sức Mạnh AI (T1 → T4)

Web app tra cứu cẩm nang thực chiến, database song ngữ **Việt (Funtap) – Anh (Quốc tế)** và **Cố vấn Sức Mạnh AI** dành cho người chơi *Sword x Staff* từ tân thủ **T1** đến **T2 (Rặng Núi Tro Tàn)**, **T3 (Aqualis IX)** và **T4 (Loong Haven — Mùa 2)**.

---

## ✨ Tính năng nổi bật

- **🏠 Cổng Tân Thủ & Lộ Trình T1 → T4 (`/`, `/roadmap`):** Chọn nhanh giai đoạn hiện tại để xem mục tiêu cấp độ, biểu đồ ngưỡng Lực Chiến Aqualis, kế hoạch 3 chặng T2 → T3, 6 đầu việc hằng ngày và thang mua Bí Cảnh theo ngân sách (`F2P`, `Nạp nhẹ`, `Nạp vừa`).
- **⚔️ Cây Nghề & Combo Skill Kỳ Cựu (`/classes`, `/classes/[slug]`):** Chọn nhánh nghề (`Thuật Sĩ / Đại Pháp Sư`, `Hiền Triết / Bí Thuật Sư`, `Đấu Sĩ / Cuồng Chiến`, `Kỵ Sĩ / Thánh Kỵ Sĩ`) → chọn **Tier (`T1 / T2 / T3 / T4`)** để xem bộ **4 Chiến Kỹ (đúng thứ tự 1 → 4) + 4 Bí Thuật** từ game thủ kỳ cựu (Prydwen / Reddit / cộng đồng VN) cùng bảng **5 vị trí trang bị chuẩn** (*Vũ Khí, Vũ Khí Phụ, Giày, Mũ Kháng Nguyên Tố, Áo Kháng Vật Lý*).
- **🤖 Kiểm Tra Sức Mạnh Hiện Tại & Cố Vấn AI (`/tools`):**
  - Thiết kế khớp bảng **Thuộc Tính Nhân Vật (Tổng Hợp)** trong game bản Việt Nam, hỗ trợ gõ nhanh kiểu `15.4K`, `8.97K`, `2.14K` cùng nút tăng giảm `−` / `+`.
  - Kết hợp **Rule Engine chuẩn xác** + **Gemini AI** (hỗ trợ **đọc ảnh chụp màn hình game** qua chọn file hoặc dán `Ctrl+V` — ảnh chỉ xử lý trong RAM và **tự xóa ngay sau khi phân tích, không lưu trữ**).
  - Trả về chẩn đoán Sát Thương Thực vs Lực Chiến Ảo, lịch **Gacha (Skill / Pet / Cổ Vật)** và bảng phán quyết **Dùng ngay hay Để dành** cho từng món đồ thừa.
  - Kèm **Tự kiểm tra 6 ngưỡng T2 → T3**, **Checklist 6 đầu việc hằng ngày + Đồng hồ EXP Giường 36h**, **Máy tính SPD/CT** và **Theo dõi tích trữ 3.240 Năng Lượng Bí Bảo**.
- **📚 Database & Smart FAQ Song Ngữ (`/database`, `/mechanics`, `/faq`):** Lọc nhanh Ảo Thú (`Pandarial`, `Nyxarchon`, `Aegiswing`, `Zeioletus`, `Sylvaerie`, `Armopi`), Bảo Vật xuyên mùa (`Tượng Thần May Mắn`, `Đá Nguyên Thủy`), 4 tầng công thức sát thương, Top 5 gói nạp ROI, tìm kiếm toàn cục `Ctrl+K` không dấu & Từ điển Việt–Anh.
- **🎨 3 Chế Độ Giao Diện:** Chuyển nhanh **Mặc định (Twilight Slate)**, **Tối tối giản (Charcoal)** và **Sáng tối giản (Paper)** ngay trên thanh tiêu đề; lưu toàn bộ cài đặt & tiến độ bằng `localStorage` (không cần đăng nhập).

---

## 🖼️ Hình ảnh minh họa

### 1. Trang Chủ Tân Thủ & Bộ Chọn Giai Đoạn T1–T4
![Trang chủ Sword x Staff Wiki](docs/images/home.png)

### 2. Nghề & Build: Chọn Tier (T1–T4) Xem Bộ Combo 4 Chiến Kỹ + 4 Bí Thuật Kỳ Cựu
![Nghề và Combo Skill theo Tier](docs/images/classes-combo.png)

### 3. Công Cụ Kiểm Tra Sức Mạnh Thực, Đồ Thừa & Đọc Ảnh Chụp Game (Gemini AI)
![Công cụ Kiểm Tra Sức Mạnh và Cố Vấn AI](docs/images/tools-power-audit.png)

### 4. Cơ Sở Dữ Liệu Ảo Thú (Fantomon), Bảo Vật & Cổ Vật
![Database Ảo Thú và Cổ Vật](docs/images/database.png)

---

## 🏗️ Kiến trúc 4 tầng (`src/`)

```text
src/
├── database/    # Schema TypeScript & dữ liệu game T1–T4 (classes, roadmap, fantomons, relics, mechanics, faq)
├── extensions/  # Các module tính toán độc lập (power-audit, account-checker, spd-calculator, treasure-tracker)
├── backend/     # Tìm kiếm song ngữ không dấu (search-engine) & dịch vụ Gemini AI + fallback (gemini-advisor, audit-service)
├── frontend/    # Giao diện UI, 3 Theme, GlobalSearchModal, PowerAuditPanel, hook useLocalStorage
└── app/         # Lớp routing mỏng Next.js App Router + API Route /api/ai-advisor
```

---

## 🚀 Hướng dẫn chạy trên máy cục bộ (Local)

### Yêu cầu
- Node.js `>= 20`

### Cài đặt & khởi chạy
```bash
# 1. Cài đặt thư viện
npm install

# 2. (Tùy chọn) Cấu hình GEMINI_API_KEY để bật Gemini AI & đọc ảnh chụp màn hình game
# Nếu không có key, hệ thống tự động dùng Rule Engine nội bộ 100% miễn phí
# Windows PowerShell:
$env:GEMINI_API_KEY="your-gemini-api-key"

# 3. Chạy môi trường phát triển
npm run dev
```

Mở trình duyệt tại **http://localhost:3000**.

### Kiểm thử & Build
```bash
npm test         # Chạy toàn bộ unit tests (Vitest)
npm run typecheck # Kiểm tra TypeScript (strict)
npm run build    # Build bản production Next.js
```
