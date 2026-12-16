import type { EquipmentSlotGuide } from "./types";

export const EQUIPMENT_SLOTS: EquipmentSlotGuide[] = [
  {
    id: "weapon",
    slotVi: "Vũ Khí",
    slotEn: "Weapon",
    role: "offensive",
    coreStat: "Tinh Thông Nguyên Tố / Tinh Thông Vật Lý (dòng nền)",
    substatPriority: [
      "Tinh Thông đúng hệ (Nguyên Tố cho Pháp Sư/Hiền Triết, Vật Lý cho Đấu Sĩ)",
      "Tỷ Lệ Chí Mạng %",
      "Chính Xác % (Accuracy)",
      "BUFF ST %",
    ],
    resonanceTip:
      "Tận dụng tính năng Chuyển Dòng miễn phí cho trang bị cùng mùa tại thợ rèn Micaela để giữ nguyên dòng nền Tinh Thông chuẩn khi nâng đời trang bị mới.",
    fakeCpTrap:
      "Đừng mặc Vũ Khí phẩm Cam/Đỏ lệch dòng (như BUFF Trị Liệu hoặc Kháng) chỉ vì Lực Chiến cao hơn — đồ phẩm Lam chuẩn dòng nền Tinh Thông vẫn gây sát thương thực cao hơn hẳn.",
  },
  {
    id: "offhand",
    slotVi: "Vũ Khí Phụ",
    slotEn: "Off-hand",
    role: "offensive",
    coreStat: "Tinh Thông đúng hệ (DPS) • Tỷ Lệ Chặn % (Kỵ Sĩ)",
    substatPriority: [
      "Tinh Thông đúng hệ (DPS) hoặc Tỷ Lệ Chặn % (Kỵ Sĩ)",
      "Tỷ Lệ Chí Mạng %",
      "Chính Xác %",
      "Trúng Hiệu Quả (riêng Hiền Triết đánh debuff)",
    ],
    resonanceTip:
      "Kỵ Sĩ bắt buộc khóa dòng nền Tỷ Lệ Chặn ở Vũ Khí Phụ để đẩy tổng Chặn vượt 100%, vô hiệu hóa hoàn toàn Chí Mạng Boss; các nhánh DPS dồn Tinh Thông và Chí Mạng.",
    fakeCpTrap:
      "Nhồi chỉ số Máu/Thủ phẳng lên Vũ Khí Phụ của DPS sẽ tạo Lực Chiến ảo nhưng khiến Boss Chặn đòn (mất 50% ST & hủy Chí Mạng) nếu Chính Xác bị bỏ quên.",
  },
  {
    id: "boots",
    slotVi: "Giày",
    slotEn: "Boots",
    role: "offensive",
    coreStat: "Tinh Thông Nguyên Tố / Tinh Thông Vật Lý",
    substatPriority: [
      "Tinh Thông đúng hệ",
      "Tỷ Lệ Chí Mạng %",
      "Chính Xác %",
      "Tốc Độ (SPD) vừa mốc 1,1x – 1,9x SPD Boss",
    ],
    resonanceTip:
      "Giày là một trong ba ô công chủ lực mang lượng lớn Tinh Thông. Chỉ giữ SPD vừa đủ đi trước Boss trong vùng 1,1x–1,9x rồi dùng Micaela chuyển phần dư sang Tinh Thông & Chí Mạng.",
    fakeCpTrap:
      "Bẫy tân thủ phổ biến nhất là ép full SPD vào Giày: mỗi 8 điểm SPD cộng ~25 Lực Chiến ảo nhưng không tăng sát thương mỗi cú đánh; vượt 2,0x SPD Boss gây lãng phí lớn.",
  },
  {
    id: "helmet",
    slotVi: "Mũ",
    slotEn: "Helmet",
    role: "defensive",
    coreStat: "Kháng Nguyên Tố (Elemental RES)",
    substatPriority: [
      "Kháng Nguyên Tố",
      "Kháng Chí Mạng %",
      "Kháng ST %",
      "Phòng Thủ % / HP %",
    ],
    resonanceTip:
      "Luôn giữ sẵn 1 chiếc Mũ Kháng Nguyên Tố chuẩn cùng mùa (để chuyển dòng miễn phí tại Micaela) khi leo các ải Boss phép diện rộng tại Rặng Núi Tro Tàn và Aqualis.",
    fakeCpTrap:
      "Để Kháng Nguyên Tố bằng 0 và chạy theo HP phẳng lấy Lực Chiến hiển thị sẽ khiến nhân vật dễ bị Boss phép đánh sốc gục ngay đầu trận.",
  },
  {
    id: "armor",
    slotVi: "Áo Giáp",
    slotEn: "Armor",
    role: "defensive",
    coreStat: "Kháng Vật Lý (Physical RES)",
    substatPriority: [
      "Kháng Vật Lý",
      "Kháng ST %",
      "Tỷ Lệ Chặn % (Kỵ Sĩ)",
      "Phòng Thủ % / HP %",
    ],
    resonanceTip:
      "Kết hợp Áo Giáp Kháng Vật Lý và Mũ Kháng Nguyên Tố tạo thành 2 bộ kháng chuyên dụng giúp vượt tường ải chênh lệch 20–25% Lực Chiến.",
    fakeCpTrap:
      "Không cố đúc đủ bộ 5 món Vàng/Đỏ ở các phó bản trung gian — chỉ mặc tối thiểu đủ ngưỡng LC và bán sớm mảnh dư lên Nhà Đấu Giá kiếm Dawnium trước khi mở ải mới.",
  },
];
