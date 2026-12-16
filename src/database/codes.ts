import type { GiftCodeItem } from "./types";

export const GIFT_CODES: GiftCodeItem[] = [
  {
    id: "code-welcome04",
    code: "WELCOME04",
    rewards: "Quả Vận Mệnh x1, Sao Mai (Dawnium) x200",
    status: "active",
    updatedAt: "2026-12-16",
    note: "Code tân thủ mới — ưu tiên nhập ngay khi mở khóa Hòm Thư.",
  },
  {
    id: "code-sxsdcthanks",
    code: "SXSDCTHANKS",
    rewards: "Huy Hiệu Auroral Hiếm x40, Quả Vận Mệnh x3, Sao Mai (Dawnium) x180",
    status: "active",
    updatedAt: "2026-12-16",
    note: "Code tri ân cộng đồng Discord chính thức.",
  },
  {
    id: "code-sxsfbthanks",
    code: "SXSFBTHANKS",
    rewards: "Huy Hiệu Auroral Hiếm x40, Quả Vận Mệnh x3, Sao Mai (Dawnium) x180",
    status: "active",
    updatedAt: "2026-12-16",
    note: "Code tri ân cộng đồng Facebook chính thức.",
  },
  {
    id: "code-ss777",
    code: "SS777",
    rewards: "Lá Vàng x3, Hoa Diên Vĩ x5, Hoa Hướng Dương x5",
    status: "active",
    updatedAt: "2026-12-16",
    note: "Quà tặng tăng hảo cảm Đồng Hành giai đoạn đầu.",
  },
  {
    id: "code-ss888",
    code: "SS888",
    rewards: "Lá Trù Phú x100, Quả Vận Mệnh x1, Thể Lực x25",
    status: "active",
    updatedAt: "2026-12-16",
    note: "Tài nguyên đẩy map sớm & tích Quả Vận Mệnh.",
  },
  {
    id: "code-ss999",
    code: "SS999",
    rewards: "Trứng Nâu x3, Thức Ăn Cơ Bản x5, Quà Gắn Kết x2",
    status: "active",
    updatedAt: "2026-12-16",
    note: "Nguyên liệu mở & bồi dưỡng Ảo Thú / Đồng Hành.",
  },
  {
    id: "code-sxscreator",
    code: "SXSCREATOR",
    rewards: "Quà cộng đồng Creator (Sao Mai & nguyên liệu bồi dưỡng)",
    status: "active",
    updatedAt: "2026-12-16",
    note: "Mã chia sẻ từ chương trình Creator Sword x Staff.",
  },
  {
    id: "code-welcome03",
    code: "WELCOME03",
    rewards: "Quà khởi đầu đợt cũ (Sao Mai & vật phẩm tân thủ)",
    status: "expired",
    updatedAt: "2026-12-16",
    note: "Mã đợt cũ đã được thay thế bởi WELCOME04 — có thể hết hạn tùy server.",
  },
];

export const CODE_REDEEM_STEPS: string[] = [
  "Đăng nhập vào game Sword x Staff và hoàn thành các mốc hướng dẫn tân thủ đầu game để mở khóa Hòm Thư (Mailbox).",
  "Tại giao diện chính, nhấn vào biểu tượng Menu (hình khối vuông hoặc bánh răng) ở góc dưới bên phải màn hình.",
  "Chọn mục Trung Tâm Người Dùng (User Center), sau đó nhấn vào Giftcode (Mã quà tặng).",
  "Nhập hoặc dán chính xác mã Giftcode (viết hoa chuẩn xác) vào ô trống rồi bấm OK để xác nhận.",
  "Mở Hòm Thư (Mailbox) trong game để nhận toàn bộ phần thưởng gửi về.",
];
