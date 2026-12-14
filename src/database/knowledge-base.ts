import type { VerifiedKnowledgeChunk } from "./types";

export const VERIFIED_KNOWLEDGE_CHUNKS: VerifiedKnowledgeChunk[] = [
  {
    id: "kb-attack-resolution-order",
    topic: "damage_mechanics",
    title: "Thứ tự xét đòn đánh (Né → Chặn → Chí Mạng) & vai trò Chính Xác",
    source: "Prydwen & TapTap (杖剑传说)",
    keywords: [
      "thu tu xet don",
      "ne chan chi mang",
      "chinh xac",
      "accuracy",
      "block",
      "crit",
      "chi mang",
      "boss chan don",
      "trung hieu qua",
    ],
    directAnswer:
      "Mỗi đòn đánh được hệ thống xét tuần tự: Né (Dodge) → Chặn (Block) → Chí Mạng (Crit). Nếu bị Boss Chặn, sát thương giảm 50% và toàn bộ Chí Mạng bị hủy — nên Chính Xác % mở khóa sát thương Chí Mạng thực.",
    details:
      "Chính Xác % (Accuracy) trừ trực tiếp vào Tỷ Lệ Chặn của Boss; khác hoàn toàn với Trúng Hiệu Quả (Effect Hit — chỉ dùng để gắn debuff như Ăn Mòn/Làm Chậm). DPS không nên để Chính Xác ở mức nền ≤ 10% vì sẽ mất trắng nhịp Bạo Kích khi đánh Boss.",
  },
  {
    id: "kb-three-pillar-cp",
    topic: "cp_mechanics",
    title: "Mô hình Lực Chiến 3 Trụ & bẫy LC ảo (8 SPD ≈ 25 LC)",
    source: "TapTap (杖剑传说) & Bahamut",
    keywords: [
      "lc ao",
      "luc chien ao",
      "3 tru",
      "tu duy",
      "spd",
      "8 spd",
      "25 lc",
      "toc do",
      "sat thuong thuc",
    ],
    directAnswer:
      "Lực Chiến gồm 3 trụ: Tứ Duy (ATK/DEF/HP/SPD — dễ bơm LC ảo), Chỉ số đặc biệt thực (Chí Mạng, Chính Xác, Tinh Thông, Chặn, BUFF ST), và Kỹ năng & Ảo Thú. Đừng chạy theo LC ảo — chỉ 8 điểm SPD đã cộng ~25 LC nhưng không tăng sát thương mỗi cú đánh.",
    details:
      "Khi SPD vượt quá 2.0x SPD của Boss, điểm dư chủ yếu tạo LC ảo và lãng phí dòng trang bị. Hãy giữ SPD trong vùng tối ưu 1.0x–1.99x so với Boss và dồn dòng phụ vào Tinh Thông, Chí Mạng, Chính Xác và BUFF ST.",
  },
  {
    id: "kb-fantomon-passive-mythic",
    topic: "fantomons",
    title: "Phân bổ nội tại Ảo Thú (100% / 50% / 20%) & tiến hóa Thần Thoại",
    source: "Prydwen & Cẩm nang VN",
    keywords: [
      "ao thu",
      "fantomon",
      "100%",
      "50%",
      "20%",
      "nyxarchon",
      "pandarial",
      "aegiswing",
      "tinh the",
      "60",
      "108",
    ],
    directAnswer:
      "Nội tại Ảo Thú cộng theo tỷ lệ: 100% từ Ảo Thú Chính (Main), 50% từ 3 Ảo Thú Phụ (Sub ×3), và 20% từ toàn bộ Bộ Sưu Tập (Collection). Ảo Thú Thần Thoại cần 60 Tinh Thể để đổi và thêm 60 Tinh Thể (bản sao) để vượt mốc cấp 108.",
    details:
      "Ưu tiên nâng đều Top 4 Ảo Thú đang xuất trận (1 Chính + 3 Phụ) trước khi rải cấp cho kho Collection. Bộ ba Thần Thoại endgame chuẩn meta: Nyxarchon (-30% Thủ Boss cho DPS), Pandarial (giảm hồi chiêu Kỹ Thuật), và Aegiswing (sinh tồn ải khó / Kỵ Sĩ).",
  },
  {
    id: "kb-relic-single-element",
    topic: "relics",
    title: "Quy tắc Cổ Vật 1 Nguyên Tố & mốc Cộng Hưởng",
    source: "TapTap (杖剑传说) & Reddit",
    keywords: [
      "co vat",
      "relic",
      "1 nguyen to",
      "cong huong",
      "resonance",
      "hoa hop",
      "chuyen vung",
      "50%",
      "70%",
    ],
    directAnswer:
      "Tuyệt đối dồn 4 ô Cộng Hưởng Cổ Vật vào đúng 1 nguyên tố chủ lực của nghề thay vì rải đều 5 hệ. Đạt 50–70% tiến độ Cổ Vật ở vương quốc hiện tại thì chuyển sang vùng mới để tối ưu điểm Cộng Hưởng.",
    details:
      "Nếu Hòa Hợp bị dàn trải từ 3 hệ trở lên (hệ cao nhất chiếm < 35% tổng), sát thương nguyên tố thực sẽ hụt rất nặng dù LC nhìn có vẻ cao. Rương Cổ Vật Mythic nên ưu tiên chọn Tỷ Lệ Chí Mạng hoặc Tinh Thông đúng hệ.",
  },
  {
    id: "kb-micaela-gear-slots",
    topic: "gear",
    title: "Chuyển dòng miễn phí Micaela & dòng nền 5 ô trang bị",
    source: "Cẩm nang VN & Bahamut",
    keywords: [
      "micaela",
      "chuyen dong",
      "dong nen",
      "5 o trang bi",
      "mu",
      "ao giap",
      "vu khi",
      "giay",
      "khang nguyen to",
      "khang vat ly",
    ],
    directAnswer:
      "Thợ rèn Micaela cho phép Chuyển Dòng trang bị cùng mùa hoàn toàn miễn phí. Dòng nền chuẩn 5 ô: Vũ Khí / Vũ Khí Phụ / Giày lấy Tinh Thông; Mũ lấy Kháng Nguyên Tố; Áo Giáp lấy Kháng Vật Lý — nên chuẩn bị 2 bộ kháng để đẩy ải.",
    details:
      "Đồ phẩm Lam đúng dòng nền (Tinh Thông / Chí Mạng / Chính Xác) mạnh hơn đồ phẩm cao lệch dòng (như BUFF Trị Liệu trên Pháp Sư/Đấu Sĩ). Khi leo ải T2+, để Kháng Nguyên Tố và Kháng Vật Lý bằng 0 sẽ rất dễ bị Boss đánh sốc.",
  },
  {
    id: "kb-fast-cp-recovery",
    topic: "cp_recovery",
    title: "Đòn bẩy kéo Lực Chiến nhanh khi hụt dưới 95% mốc cấp",
    source: "Cẩm nang VN & TapTap (杖剑传说)",
    keywords: [
      "keo lc",
      "hut lc",
      "tang luc chien",
      "ngoc 1.5x",
      "xe day",
      "go da",
      "nha dau gia",
      "6 luot pho ban",
    ],
    directAnswer:
      "Khi LC < 95% mốc chuẩn, ưu tiên 6 đòn bẩy không tốn tiền: (1) dồn 4 ô Cổ Vật 1 nguyên tố, (2) nâng Ngọc theo luật hệ số 1,5x mỗi bậc, (3) tối ưu đội hình Ảo Thú 100/50/20, (4) giữ Gỗ & Đá Xe Đẩy cao hơn 10–15 cấp, (5) bán mảnh dư Nhà Đấu Giá lấy Dawnium quay Cổ Vật, (6) tích 6 lượt Phó Bản đi cùng người thật.",
    details:
      "Quy luật Ngọc 1,5x: 1 viên Hồng Ngọc cao hơn 1 bậc luôn vượt trội Đá Hắc Diện thấp bậc. Ở T1–T2, không cố đúc đủ bộ 5 món trung gian — bán sớm mảnh dư lên Nhà Đấu Giá trước khi mở hầm ngục mới (vì mở ải mới mảnh cũ bị khóa giao dịch).",
  },
  {
    id: "kb-class-stat-priorities",
    topic: "classes",
    title: "Ưu tiên chỉ số 4 nghề & ngưỡng Chí Mạng / Chính Xác / Tinh Thông T1–T4",
    source: "Prydwen & Cẩm nang VN",
    keywords: [
      "phap su",
      "sorcerer",
      "dau si",
      "duelist",
      "hien triet",
      "sage",
      "ky si",
      "knight",
      "moc chi so",
      "t1 t2 t3 t4",
    ],
    directAnswer:
      "Pháp Sư: Tinh Thông Nguyên Tố > Chí Mạng > Chính Xác; Đấu Sĩ: Tinh Thông Vật Lý > Chí Mạng > Chính Xác; Hiền Triết: Tinh Thông Nguyên Tố + Trúng Hiệu Quả + Chính Xác; Kỵ Sĩ: Tỷ Lệ Chặn > 100% > Thủ > Kháng.",
    details:
      "Mốc tham chiếu DPS (không phải Kỵ Sĩ) theo bậc: Chí Mạng T1 10–20%, T2 18–30%, T3 30–50%, T4 45–65%; Chính Xác T1–T2 15–25%, T3–T4 25–40%; Tinh Thông sàn T1 300, T2 700, T3 1.500, T4 2.800. Riêng Kỵ Sĩ bắt buộc vượt 100% Chặn để vô hiệu hóa Chí Mạng Boss.",
  },
  {
    id: "kb-skill-gacha-48-16",
    topic: "gacha_discipline",
    title: "Quy tắc dừng Gacha Kỹ Năng mốc 48 / 16 & giữ vé cho T3 Lv 82",
    source: "Cẩm nang VN & Reddit",
    keywords: [
      "48",
      "16",
      "stellatie",
      "da uoc nguyen",
      "ve manh ky nang",
      "t3",
      "lv 82",
      "cap 82",
      "divine wrath",
    ],
    directAnswer:
      "Ngay khi đạt Tổng cấp nghề 48 và cấp nghề T2 đạt 16, DỪNG XẢ toàn bộ Đá Ước Nguyện (Stellatie) và khóa chặt Vé Mảnh Kỹ Năng chờ lên T3 Cấp 82 (Aqualis IX).",
    details:
      "Chiêu T1/T2 sẽ bị thay thế rất nhanh khi lên T3. Giữ toàn bộ Stellatie, Covenite và Vé Mảnh Kỹ Năng tới Lv 82 giúp mở ngay bộ chiêu chủ lực T3 (như Divine Wrath của Đại Pháp Sư giữ meta ~300 ngày).",
  },
  {
    id: "kb-resource-floors",
    topic: "economy",
    title: "Sàn tích trữ tài nguyên: 3.000 Dawnium, 200–300 Trái Định Mệnh, 3.240 Năng Lượng",
    source: "Cẩm nang VN & Bahamut",
    keywords: [
      "dawnium",
      "3000",
      "3.000",
      "molly",
      "trai dinh menh",
      "fate fruits",
      "lucky bingo",
      "bi bao",
      "3240",
      "3.240",
      "aurodrasil",
    ],
    directAnswer:
      "3 sàn tích trữ sống còn cho F2P/nạp nhẹ: luôn giữ ≥ 3.000 Dawnium săn Kèo Molly giảm 40–50%; tích 200–300 Trái Định Mệnh cho sự kiện Lucky Bingo; tích đủ 3.240 Năng Lượng Bí Bảo (Aurodrasil) mới xả trọn 5 tầng.",
    details:
      "Tuyệt đối không xả lẻ Năng Lượng Bí Bảo từng tuần khi chưa đủ 3.240 vì sẽ hụt phần thưởng mốc tầng 5 (Tượng Thần May Mắn / Rương Cổ Vật). Dawnium dư trên 3.000 ưu tiên mua đủ 2 lượt Phó Bản Ngày (100 & 150 Dawnium).",
  },
  {
    id: "kb-push-deficit-stages",
    topic: "stage_pushing",
    title: "Mẹo vượt tường ải chênh lệch 20–25% Lực Chiến",
    source: "Cẩm nang VN & TapTap (杖剑传说)",
    keywords: [
      "vuot ai",
      "chenh 20",
      "chenh 25",
      "tuong",
      "thuc an",
      "thu lai",
      "bo khang",
      "ket ai",
      "cinder ridge",
    ],
    directAnswer:
      "Bạn hoàn toàn có thể vượt ải chênh 20–25% LC bằng combo: buff Tượng tăng sức mạnh + ăn Thức Ăn công/thủ + thử lại 4–5 lần lấy nhịp RNG đẹp + đổi đúng bộ trang bị kháng (Mũ Kháng Nguyên Tố / Áo Kháng Vật Lý).",
    details:
      "Sau khi đẩy được tầng ải cao nhất trong ngày mới thu hoạch EXP Giường (1 lần ngay trước giờ reset ngày, trước trần 36 giờ) để tối đa lượng EXP nhận được. Đừng quên mở 100% Tượng Nữ Thần khu vực để nhận buff EXP vĩnh viễn.",
  },
];
