import type { Fantomon } from "./types";

export const FANTOMONS: Fantomon[] = [
  {
    id: "nyxarchon",
    nameVi: "Nyxarchon",
    nameEn: "Nyxarchon",
    aliases: ["nyx", "nyxarchon", "giam thu", "bong toi", "mythic pet"],
    tier: "S",
    rarity: "mythic",
    element: "dark",
    roleVi: "Xuyên Phòng Thủ Boss & Tối Ưu DPS",
    costNote: "Tích 60–120 Tinh Thể Triệu Hồi (ưu tiên hàng đầu)",
    summary:
      "Ảo Thú Thần Thoại bắt buộc phải nhắm tới lâu dài cho mọi nhánh DPS nhờ khả năng giảm tới 30% Phòng Thủ của Boss, cực kỳ hợp với Thuật Sĩ, Hiền Triết Bóng Tối và Đấu Sĩ.",
    skills: [
      "Giảm tối đa 30% Phòng Thủ mục tiêu/Boss — đòn bẩy sát thương thực cực lớn.",
      "Cùng hệ Bóng Tối giúp cộng hưởng hoàn hảo cho Hiền Triết.",
    ],
    bestFor: ["sorcerer", "sage", "duelist"],
  },
  {
    id: "pandarial",
    nameVi: "Pandarial",
    nameEn: "Pandarial",
    aliases: ["pandarial", "gau truc", "panda", "giam hoi chieu", "ink burst"],
    tier: "S",
    rarity: "mythic",
    element: "water",
    roleVi: "Tăng Nhịp Kỹ Thuật (Cooldown) & Hỗ Trợ Toàn Diện",
    costNote: "60 Tinh Thể Triệu Hồi (mục tiêu dài hạn Mùa 2 / Endgame)",
    summary:
      "Một trong những Ảo Thú định hình meta mạnh nhất: giảm 1 lượt hồi chiêu cho mọi Kỹ Thuật ngay đầu trận, buff sát thương vĩnh viễn và gắn hiệu ứng Mong Manh lên địch kèm hồi máu đồng minh.",
    skills: [
      "Ink Burst: Giảm 1 lượt hồi chiêu toàn bộ Kỹ Thuật ngay đầu trận + tăng sát thương.",
      "Emerald Dew: Gây Mong Manh (Fragility) lên địch và hồi máu thụ động cho đồng minh gần đó.",
    ],
    bestFor: ["sorcerer", "sage", "duelist", "knight"],
  },
  {
    id: "aegiswing",
    nameVi: "Aegiswing",
    nameEn: "Aegiswing",
    aliases: ["aegiswing", "aegis", "sinh ton", "hoi mau", "tank pet"],
    tier: "S",
    rarity: "mythic",
    element: "light",
    roleVi: "Sinh Tồn, Hồi Máu & Hỗ Trợ Chí Mạng",
    costNote: "60 Tinh Thể Triệu Hồi (ưu tiên cho Kỵ Sĩ hoặc ải Nightmare)",
    summary:
      "Lựa chọn Thần Thoại hàng đầu cho khả năng sống sót ở các tầng phó bản cực khó (Nightmare/Purgatory), vừa tăng độ cứng, hồi máu vừa hỗ trợ tỷ lệ Chí Mạng.",
    skills: [
      "Bảo vệ và hồi máu mạnh giúp đội hình vượt tường sát thương sốc của Boss.",
      "Cung cấp thêm hỗ trợ Tỷ Lệ Chí Mạng cho chủ nhân.",
    ],
    bestFor: ["knight", "duelist", "sorcerer"],
  },
  {
    id: "zeioletus",
    nameVi: "Zeioletus",
    nameEn: "Zeioletus",
    aliases: ["zeioletus", "zei", "bung no", "dau game"],
    tier: "A",
    rarity: "legendary",
    element: "fire",
    roleVi: "Bùng Nổ Sát Thương Mỗi Lượt (Giai Đoạn T2)",
    costNote: "Dễ tiếp cận giai đoạn đầu – giữa game",
    summary:
      "Lựa chọn chuyển tiếp cực tốt ở giai đoạn T2 cho Thuật Sĩ, Hiền Triết và Đấu Sĩ nhờ khả năng gây sát thương bùng nổ đều đặn mỗi lượt trong lúc tích Tinh Thể đổi Nyxarchon.",
    skills: [
      "Sát thương bùng nổ mỗi lượt giúp tăng tốc độ dọn quái và đánh Boss T2.",
      "Dùng ổn định làm pet chuyển tiếp hoặc đặt ô phụ 50% chỉ số về sau.",
    ],
    bestFor: ["sorcerer", "sage", "duelist"],
  },
  {
    id: "sylvaerie",
    nameVi: "Sylvaerie",
    nameEn: "Sylvaerie",
    aliases: ["sylvaerie", "sylva", "buff cong toc", "ho tro"],
    tier: "A",
    rarity: "legendary",
    element: "light",
    roleVi: "Buff Tấn Công & Tốc Độ Giá Rẻ",
    costNote: "Tốn ít Tinh Thể hơn nhóm Thần Thoại 60 Tinh Thể",
    summary:
      "Ảo Thú hỗ trợ dễ sở hữu cho người chơi F2P/nạp nhẹ, cung cấp buff Tấn Công và Tốc Độ (SPD) giúp vượt mốc đi trước Boss ở giai đoạn Rặng Núi Tro Tàn.",
    skills: [
      "Tăng Tấn Công và Tốc Độ cho nhân vật chính.",
      "Cầu nối kinh tế cực tốt trước khi chuyển sang bộ Thần Thoại.",
    ],
    bestFor: ["sorcerer", "sage"],
  },
  {
    id: "armopi",
    nameVi: "Armopi",
    nameEn: "Armopi",
    aliases: ["armopi", "khien", "phong thu", "ky si dau game"],
    tier: "B",
    rarity: "epic",
    element: "physical",
    roleVi: "Tăng Phòng Thủ & Tạo Khiên Đầu Game",
    costNote: "Mở sớm ở Cấp 50 cho Kỵ Sĩ / lấp ô phụ",
    summary:
      "Ảo Thú chống chịu cơ bản hữu ích ngay khi vừa mở khóa hệ thống ở Cấp 50 (đặc biệt cho Kỵ Sĩ) và lấp ô dự bị, sau đó thay dần bằng Aegiswing hoặc các con phẩm cao hơn.",
    skills: [
      "Tăng chỉ số Phòng Thủ và tạo lớp khiên hấp thụ sát thương.",
      "Hữu ích lấp ô phụ 50% hoặc ô dự bị 20% giai đoạn đầu.",
    ],
    bestFor: ["knight"],
  },
];

export const FANTOMON_SLOT_RULES = [
  "Hệ thống Ảo Thú mở khóa ở Cấp 50 tại cây đại thụ trang viên.",
  "Ô 1 (Ô chính) cho 100% chỉ số, Ô 2–4 cho 50% chỉ số, dàn thú dự bị vẫn đóng góp 20% chỉ số thụ động.",
  "Lưu ý quan trọng: Ảo Thú ra trận chiến đấu KHÔNG bắt buộc phải đặt ở Ô 1 — hãy đặt con có phẩm hiếm/chỉ số cao nhất vào Ô 1, còn kỹ năng ra trận chọn con có hiệu ứng mạnh nhất.",
  "Luôn nâng cấp ĐỀU Top 4 Ảo Thú cao nhất nhờ cơ chế cộng hưởng cấp độ, tránh dồn lệch 1 con duy nhất.",
  "Mỗi Ảo Thú Thần Thoại (Nyxarchon, Pandarial, Aegiswing) cần 60 Tinh Thể để đổi và thêm bản sao để mở giới hạn tiến hóa (mốc cấp 108), hãy quy hoạch rõ 1 mục tiêu trước.",
];
