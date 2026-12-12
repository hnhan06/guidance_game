import type { DamageLayer, RoiPack, SpdBenchmark } from "./types";

export const DAMAGE_LAYERS: DamageLayer[] = [
  {
    layer: 1,
    title: "Tầng 1: Kiểm Tra Đỡ Đòn (Block Check)",
    subtitle: "Chính Xác vs Tỷ Lệ Chặn",
    mechanism:
      "Tỷ lệ bị chặn = Tỷ Lệ Chặn mục tiêu − Chính Xác của bạn. Hệ thống luôn xét Đỡ Đòn TRƯỚC Chí Mạng. Nếu bị chặn, sát thương giảm còn 50% và MẤT HOÀN TOÀN Chí Mạng.",
    rule: "Mọi hệ DPS bắt buộc giữ đủ Chính Xác (Accuracy) để không bị Boss chặn đòn. Ngược lại, Kỵ Sĩ đẩy Chặn vượt 100% để vô hiệu hóa Chí Mạng của Boss.",
  },
  {
    layer: 2,
    title: "Tầng 2: Kiểm Tra Chí Mạng & Dòng Nền",
    subtitle: "Crit Rate / Crit DMG & Primary Substat",
    mechanism:
      "Chỉ khi vượt qua Tầng 1, hệ thống mới tính Tỷ Lệ Chí Mạng % và Sát Thương Chí Mạng %. Dòng nằm ngay bên dưới chỉ số chính của trang bị quyết định phần lớn sát thương thực.",
    rule: "Thuật Sĩ / Đại Pháp Sư ưu tiên Tinh Thông Nguyên Tố ở Vũ khí, Vũ khí phụ & Giày — đồ phẩm Lam chuẩn dòng vẫn mạnh hơn đồ phẩm cao lệch dòng.",
  },
  {
    layer: 3,
    title: "Tầng 3: Ô Lưới Boss Lớn & Cộng Hưởng Cổ Vật",
    subtitle: "Multi-hit Tile Scaling & 4-Slot Elemental Resonance",
    mechanism:
      "Với Boss lớn chiếm nhiều ô bản đồ, kỹ năng tính sát thương theo từng ô (Thuật Rồng Nước, Divine Wrath) kích hoạt nhiều lần sát thương (multi-hit) lên cùng một Boss. Cổ Vật cộng 10–15% sức mạnh theo đúng hệ nguyên tố.",
    rule: "Dồn nâng tối đa 4 ô Cộng Hưởng của 1 nguyên tố duy nhất (Ánh Sáng cho Thuật Sĩ, Bóng Tối cho Hiền Triết, Lửa cho Đấu Sĩ). Không nâng dàn trải 2 nguyên tố.",
  },
  {
    layer: 4,
    title: "Tầng 4: Bậc Ngọc 1,5x & Tẩy / Chuyển Dòng",
    subtitle: "Gem Tier Scaling & Micaela Stat Transfer",
    mechanism:
      "Mỗi bậc Ngọc từ T1–T15 tăng sức mạnh xấp xỉ 1,5 lần bậc trước. Ở T12, Đá Hắc Diện (+301,5% Công, +1,2% Tăng ST) nhỉnh hơn Hồng Ngọc (+307,5% Công) khi cùng bậc. Tẩy dòng Mythic tốn 100 / 300 / 1.200 / 3.200 Đá.",
    rule: "1 viên Hồng Ngọc cao hơn 1 bậc LUÔN vượt trội Đá Hắc Diện thấp bậc. Chuyển Dòng cùng mùa tại thợ rèn Micaela là MIỄN PHÍ — tận dụng khi nâng cấp trang bị.",
  },
];

export const SPD_BENCHMARKS: SpdBenchmark[] = [
  { spd: 5730, ctPer50Turns: 65, deltaLabel: "Mốc cơ sở" },
  { spd: 7200, ctPer50Turns: 67, deltaLabel: "+2 lượt CT" },
  { spd: 8900, ctPer50Turns: 70, deltaLabel: "+5 lượt CT" },
  { spd: 10800, ctPer50Turns: 72, deltaLabel: "+7 lượt CT" },
];

export const SPD_RATIO_RULES = [
  {
    range: "< 1,1x SPD Boss",
    label: "Chậm hơn Boss",
    impact: "Hành động sau Boss trong lượt đầu.",
    advice: "Cần Kỵ Sĩ đủ cứng hoặc giữ Ảo Ảnh Hư Không nếu Boss dồn sát thương đầu trận mạnh.",
  },
  {
    range: "1,1x – 1,9x SPD Boss",
    label: "Mức chuẩn PvE (Khuyên dùng)",
    impact: "Đi trước Boss để xả vòng chiêu và kích hiệu ứng (proc) ổn định.",
    advice: "Toàn bộ ngân sách chỉ số còn lại dồn tối đa cho Tinh Thông Nguyên Tố & Chí Mạng.",
  },
  {
    range: "2,0x SPD Boss",
    label: "Mốc đột phá 1",
    impact: "Nhận thêm ~+17% lượt hành động.",
    advice: "Chỉ hướng tới nếu KHÔNG phải đánh đổi Tinh Thông Nguyên Tố hay Chí Mạng.",
  },
  {
    range: "7,4x SPD Boss",
    label: "Mốc đột phá 2",
    impact: "Nhận thêm ~+50% lượt hành động.",
    advice: "Chỉ khả thi ở nội dung cấp thấp; tuyệt đối không ép SPD mức này khi đánh Boss chuẩn cấp.",
  },
];

export const ROI_PACKS: RoiPack[] = [
  {
    rank: 1,
    nameVi: "Thẻ Tháng",
    nameEn: "Monthly Pass / 月卡",
    priceRef: "$5 / 30 CNY (~140k–230k VNĐ cổng Funtap)",
    roiScore: 98,
    impact: "Nhận 200 KC khóa/ngày (6.000/tháng) + tăng sản lượng AFK + tốc độ EXP. Hiệu ứng lãi kép giúp chạm cấp 82 sớm.",
  },
  {
    rank: 2,
    nameVi: "Quỹ Ảo Khế (Mở ở Lv 50)",
    nameEn: "Growth Fund",
    priceRef: "128 CNY (Bản gốc)",
    roiScore: 92,
    impact: "Cấp tới 176 vé triệu hồi Ảo Thú — con đường tiết kiệm nhất tích đủ 60–120 Tinh Thể đổi Nyxarchon (-30% Thủ Boss).",
  },
  {
    rank: 3,
    nameVi: "Gói Khởi Đầu & Gói Bật Lên Mở Map",
    nameEn: "Starter & Map Unlock Pop-up",
    priceRef: "$1 / 6 CNY",
    roiScore: 86,
    impact: "Cấp trực tiếp chìa khóa, mũi khoan, vé may mắn giúp mở sớm Tượng Nữ Thần tăng EXP thụ động vĩnh viễn.",
  },
  {
    rank: 4,
    nameVi: "Chiến Lệnh Tuần Lễ / Chiến Lệnh Mùa",
    nameEn: "Pilgrimage Pass",
    priceRef: "$10 / 68 CNY",
    roiScore: 82,
    impact: "Mang lại Cổ Vật Truyền Thuyết, vật phẩm tăng tốc EXP, chìa mở map và nhiều nguyên liệu bồi dưỡng.",
  },
  {
    rank: 5,
    nameVi: "Mốc Nhỏ Bí Bảo Đại Tác Chiến (hoặc Thẻ Tuần)",
    nameEn: "Treasure Hunt Micro Packs / Weekly Pass",
    priceRef: "6 CNY × 2 (hoặc 68 CNY Thẻ Tuần)",
    roiScore: 75,
    impact: "Ngân sách thấp mua 2 mốc nhỏ Bí Bảo để chạm tầng lấy Tượng Thần May Mắn. Ngân sách khá lấy Thẻ Tuần (680 KC + 70 lượt quay kỹ năng).",
  },
];

export const AVOID_PACKS_AND_VIP = [
  "Tránh Gói Hàng Tuần thông thường (Weekly Packs) và hầu hết Gói Bật Lên (Pop-up) bán tài nguyên lẻ (ngoại trừ gói mở map 6 CNY).",
  "Ưu Đãi Hằng Ngày (18 CNY/ngày): Dù mua 10 ngày cho Cổ Vật Thần Thoại, Chiến Lệnh Tuần Lễ vẫn thực dụng hơn nhiều ở giai đoạn đầu.",
  "Ngân sách lớn có thể bổ sung Cổ Vật Sổ Tay Anh Hùng (ROI 70/100) giúp tăng EXP và +20% thưởng Cộng Hưởng Cổ Vật.",
  "Quy tắc Voucher & Điểm VIP: Điểm VIP chỉ cộng khi bạn TIÊU DÙNG THỰC TẾ, không cộng lúc mua tích trữ Voucher.",
];

export const SKIN_EVALUATIONS = [
  {
    name: "Ngoại Trang Đồng Hành (Mở ở Lv 60)",
    roiScore: 5,
    verdict: "KHÔNG NÊN ĐẦU TƯ",
    detail: "Cộng 0% chỉ số chiến đấu. Tuyệt đối không dùng quà tặng quý hiếm ép Đồng Hành không khớp hệ từ cấp 50 lên cấp 60 chỉ để lấy skin.",
  },
  {
    name: "Thời Trang / Ảo Trang Mua Trực Tiếp (Từ 48 CNY)",
    roiScore: 18,
    verdict: "BỎ QUA VỚI F2P & NẠP NHẸ",
    detail: "Tăng cấp Bộ Sưu Tập Ảo Trang (tối đa cấp 25) và cộng lượng chỉ số rất nhỏ — hiệu suất trên chi phí cực thấp.",
  },
  {
    name: "Nguồn Ngoại Trang Miễn Phí Thay Thế",
    roiScore: 100,
    verdict: "NHẬN MIỄN PHÍ",
    detail: "Nhận qua mốc hảo cảm Đồng Hành (Lv 40/60), sự kiện Collab (như Kiếm Tôn Tái Xuất) và mua bằng tiền tệ in-game trên Nhà Đấu Giá.",
  },
];
