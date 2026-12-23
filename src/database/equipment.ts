import type {
  EndgameDungeonGuide,
  EndgameGearSetGuide,
  EquipmentSlotGuide,
} from "./types";

export const REFORGE_STONE_COSTS = [100, 300, 1200, 3200] as const;
export const MILA_INHERITANCE_STONE_COSTS = [300, 1200, 3200, 8000] as const;

export const EQUIPMENT_SLOTS: EquipmentSlotGuide[] = [
  {
    id: "weapon",
    slotVi: "Vũ Khí",
    slotEn: "Weapon",
    role: "offensive",
    coreStat: "Tinh Thông Nguyên Tố / Tinh Thông Vật Lý (dòng nền)",
    substatPriority: [
      "Tinh Thông đúng hệ (đi map/phó bản) hoặc Tấn Công % (khi đua Thánh Thú Anh Hùng III+)",
      "Tỷ Lệ Chí Mạng %",
      "Chính Xác % (Accuracy)",
      "BUFF ST %",
    ],
    resonanceTip:
      "Tận dụng tính năng Chuyển Dòng miễn phí cho trang bị cùng mùa tại thợ rèn Micaela để giữ nguyên dòng nền chuẩn khi nâng đời trang bị mới.",
    fakeCpTrap:
      "Đừng mặc Vũ Khí phẩm Vàng/Đỏ lệch dòng (như BUFF Trị Liệu hoặc Kháng) chỉ vì Lực Chiến cao hơn — đồ phẩm Lam chuẩn dòng nền Tinh Thông vẫn gây sát thương thực cao hơn hẳn.",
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
      "Kỵ Sĩ khóa dòng nền Tỷ Lệ Chặn ở Vũ Khí Phụ: nhờ Khiên Linh Quang Hồ / Vòng Bảo Hộ (+36% Chặn trong trận), chỉ cần 64% Chặn trên bảng là đạt 100% Chặn PvE (PvP đẩy >120%).",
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
      "Luôn giữ sẵn 1 chiếc Mũ Kháng Nguyên Tố chuẩn cùng mùa (để chuyển dòng miễn phí tại Micaela) khi leo các ải Boss phép diện rộng tại Rặng Núi Tro Tàn, Aqualis và Gác Hoàng Tuyền.",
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
      "Không cố đúc đủ bộ 5 món Vàng/Đỏ ở các phó bản trung gian — cuối Mùa 1 hướng thẳng tới công thức 2 Đỏ Đền Nguyên Thủy + 3 Vàng Gác Hoàng Tuyền.",
  },
];

export const ENDGAME_DUNGEONS: EndgameDungeonGuide[] = [
  {
    id: "primal-temple",
    nameVi: "Đền Nguyên Thủy",
    nameEn: "Primal Temple",
    season: "S1",
    unlockLevel: 90,
    difficulties: [
      { difficultyVi: "Thường", recommendedCp: 930_000, goldDropPct: 35, redDropPct: 4 },
      { difficultyVi: "Khó", recommendedCp: 1_280_000, goldDropPct: 55, redDropPct: 9 },
      { difficultyVi: "Ác Mộng", recommendedCp: 1_650_000, goldDropPct: 75, redDropPct: 16 },
    ],
    metaRuleVi:
      "Chỉ lấy đúng 2 món Đỏ chuẩn dòng từ Đền Nguyên Thủy để kích hiệu ứng bộ 2 món, sau đó dồn lượt sang Gác Hoàng Tuyền thay vì cố đúc full 5 món Đền.",
  },
  {
    id: "underworld-pavilion",
    nameVi: "Gác Hoàng Tuyền",
    nameEn: "Underworld Pavilion",
    season: "S1",
    unlockLevel: 98,
    difficulties: [
      { difficultyVi: "Thường", recommendedCp: 1_450_000, goldDropPct: 40, redDropPct: 5 },
      { difficultyVi: "Khó", recommendedCp: 1_850_000, goldDropPct: 60, redDropPct: 10 },
      { difficultyVi: "Ác Mộng", recommendedCp: 2_250_000, goldDropPct: 80, redDropPct: 18 },
    ],
    metaRuleVi:
      "Công thức chuẩn cuối Mùa 1 của Top Server VN là 2 Đỏ Đền Nguyên Thủy + 3 Vàng/Đỏ Gác Hoàng Tuyền để vừa có chỉ số nền bậc 98 cao nhất vừa kích đôi hiệu ứng bộ, tiết kiệm tối đa đá kế thừa Mila (300/1.200/3.200/8.000) khi bước sang Mùa 2 Xứ Rồng.",
  },
];

export const ENDGAME_GEAR_SETS: EndgameGearSetGuide[] = [
  {
    id: "chain-set",
    nameVi: "Bộ Xích",
    nameEn: "Chain Set",
    piecesRequired: "2 / 4 món",
    twoPieceEffectVi: "Tăng Tấn Công % và khuếch đại sát thương chuỗi kỹ năng liên hoàn.",
    fullSetEffectVi: "Mỗi đòn kỹ năng trúng đích tích cộng dồn Xích Ấn, bùng nổ sát thương vật lý/nguyên tố khi đủ tầng.",
    bestFor: ["duelist", "sorcerer"],
    noteVi: "Rất mạnh khi phối theo công thức 2 món Đỏ Đền Nguyên Thủy + 3 món Gác Hoàng Tuyền cho Đấu Sĩ Kẻ Chinh Phục.",
  },
  {
    id: "sakura-set",
    nameVi: "Bộ Anh Đào",
    nameEn: "Sakura Set",
    piecesRequired: "2 / 4 món",
    twoPieceEffectVi: "Tăng Phòng Thủ %, HP % và khả năng hồi phục/khiên bảo hộ.",
    fullSetEffectVi: "Khi Chặn đòn hoặc nhận sát thương nặng sẽ nở ấn Anh Đào giảm sát thương nhận vào và phản hồi ổn định.",
    bestFor: ["knight", "sage"],
    noteVi: "Bộ sinh tồn trấn phái cho Kỵ Sĩ Vệ Binh và Hiền Triết đi Gác Hoàng Tuyền Ác Mộng.",
  },
  {
    id: "heavenly-thunder-set",
    nameVi: "Bộ Sét Trời Trừng Phạt",
    nameEn: "Heavenly Thunder Punishment Set",
    piecesRequired: "2 / 4 món",
    twoPieceEffectVi: "Tăng Tỷ Lệ Chí Mạng % và sát thương kỹ năng Nguyên Tố.",
    fullSetEffectVi: "Khi kỹ năng bạo kích sẽ giáng thêm tia Sét Trời Trừng Phạt gây sát thương diện nhỏ theo ATK & Tinh Thông.",
    bestFor: ["sorcerer", "sage", "duelist"],
    noteVi: "Đỉnh cao DPS cho Thuật Sĩ Kẻ Hủy Diệt (Sấm Sét Thần) và các build đa hit dồn bạo kích.",
  },
];
