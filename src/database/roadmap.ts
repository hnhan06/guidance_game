import type {
  DailyTask,
  LcBenchmark,
  RoadmapPhase,
  SecretRealmLadder,
  T2T3Stage,
  VnServerMilestone,
  VnServerStatus,
} from "./types";

export const VN_SEASON2_ANCHOR_ISO = "2026-12-20T06:00:00+07:00";
export const VN_SEASON2_ANCHOR_SERVER_DAY = 47;

export const S2_DRAGON_REALM_MILESTONES: VnServerMilestone[] = [
  {
    level: 106,
    titleVi: "Cấp 106 — Mở Xứ Rồng & Chuyển Chức Bậc 4 (T4)",
    detailVi:
      "Thăng tiến lên Vệ Binh, Kẻ Chinh Phục, Kẻ Hủy Diệt, Kẻ Thống Trị; mở phó bản trang bị đầu Mùa 2 và tỷ giá Khế Ước Tinh Không giảm từ 100 xuống 27 điểm/sao.",
  },
  {
    level: 108,
    titleVi: "Cấp 108 — Mở Thực Thể Hóa Fantomon",
    detailVi:
      "Fantomon ra trận giáng lâm trực tiếp xuống chiến trường với kỹ năng Thực Thể Hóa (Nyxarchon -30% DEF diện rộng, Pandarial giảm 1 lượt hồi Kỹ Thuật).",
  },
  {
    level: 116,
    titleVi: "Cấp 116 — Mở Thánh Thú Siêu Phàm & Tầng Giữa Xứ Rồng",
    detailVi:
      "Thánh Thú Siêu Phàm đạt BaseMastery 110.000: bắt buộc hoàn thiện chuyển dịch từ Tinh Thông thuần sang Tấn Công %, Chí Mạng và Hòa Hợp khắc hệ.",
  },
  {
    level: 130,
    titleVi: "Cấp 130 — Đỉnh Mùa 2 & Chuỗi Ô Ngọc Cường Hóa +130/+160/+190",
    detailVi:
      "Tập trung đẩy cường hóa trang bị qua các mốc +130, +160, +190 để mở toàn bộ 4 ổ khảm Ngọc R12–R15 trên từng món.",
  },
];

export const S2_ECONOMY_RULES = [
  "Dự trữ tối thiểu 4.000–4.500 Sao Mai (Dawnium) trước các đợt Thương Nhân lưu động và đấu giá mảnh bộ cuối Mùa 2.",
  "Sự kiện Vé Cào May Mắn: tích trọn mốc 400 dụng cụ đào mỏ trước khi xả để ăn chắc tầng thưởng tối đa.",
  "5 phó bản trang bị Xứ Rồng mở cuốn chiếu theo cấp: chỉ dùng đá kế thừa Mila (300/1.200/3.200/8.000) lên đúng 2–3 phôi Đỏ dòng nền chuẩn nhất.",
  "Khế Ước Tinh Không: Mùa 1 tốn 100 điểm/sao nhưng Mùa 2 chỉ tốn 27 điểm/sao — luôn dừng tròn ở các mốc 88 / 104 / 128 / 176 / 200 trước khi sang mùa.",
];

export function getVnServerStatus(now: Date = new Date()): VnServerStatus {
  const anchorMs = Date.parse(VN_SEASON2_ANCHOR_ISO);
  const nowMs = Number.isFinite(now.getTime()) ? now.getTime() : anchorMs;
  const elapsedDays = Math.floor((nowMs - anchorMs) / 86_400_000);
  const serverDay = Math.max(1, VN_SEASON2_ANCHOR_SERVER_DAY + elapsedDays);
  const isSeason2 = serverDay >= VN_SEASON2_ANCHOR_SERVER_DAY;
  const season = isSeason2 ? "S2" : "S1";
  const seasonDay = isSeason2
    ? serverDay - VN_SEASON2_ANCHOR_SERVER_DAY + 1
    : serverDay;

  const currentPhaseSummaryVi = isSeason2
    ? `Server gốc Funtap VN đang ở Ngày ${serverDay} (Ngày ${seasonDay} Mùa 2 — Xứ Rồng): mở Chuyển Chức T4 (Lv 106), Thực Thể Hóa Fantomon (Lv 108) và tỷ giá Sao Nguyên Thủy 27 điểm/sao.`
    : `Server đang ở Ngày ${serverDay} (Mùa 1): hoàn tất bộ 2 Đỏ Đền Nguyên Thủy + 3 Vàng Gác Hoàng Tuyền và chốt tròn mốc Sao Nguyên Thủy (88/104/128) trước Ngày 47.`;

  return {
    anchorIso: VN_SEASON2_ANCHOR_ISO,
    serverDay,
    season,
    seasonLabelVi: isSeason2 ? "Mùa 2 • Xứ Rồng (Loong Haven)" : "Mùa 1 • Khởi Nguyên & Aqualis",
    seasonDay,
    currentPhaseSummaryVi,
    milestones: S2_DRAGON_REALM_MILESTONES,
  };
}

export const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    tier: "T1",
    titleVi: "Giai Đoạn T1 — Khởi Đầu Tân Thủ",
    titleEn: "Starter Phase (Verdantglade)",
    dayRange: "Ngày 1 – Ngày 4",
    levelRange: "Cấp 1 – 44",
    regionVi: "Verdantglade (Làng Guimu)",
    regionEn: "Verdantglade / Guimu Village",
    summary:
      "Làm quen hai gốc Chiến Binh (Kiếm) và Pháp Sư (Trượng), đẩy nhanh lên Cấp 44 để mở Chuyển Chức lần 1. Tuyệt đối không nâng dàn trải kỹ năng và không lãng phí nguyên liệu quý.",
    unlockConditions: [
      "Tạo nhân vật chọn gốc Kiếm (dễ chơi nhất cho tân thủ) hoặc Trượng (mạnh AoE).",
      "Đạt Cấp 44 tại khu vực Làng Guimu để mở Chuyển Chức Bậc 2 (T2).",
    ],
    topPriorities: [
      "Chỉ tập trung nâng 4 Kỹ Thuật + 4 Bí Thuật phối hợp ăn ý với nhau thay vì nâng đều mọi chiêu.",
      "Chọn trang bị có Dòng Nền (dòng ngay dưới chỉ số chính) chuẩn hệ nghề thay vì chạy theo phẩm màu cao lệch dòng.",
      "Nâng cấp Xe Đẩy (Cart) đều đặn và nhặt sạch nguyên liệu 0 Thể Lực đem bán Nhà Đấu Giá kiếm Sao Mai (Dawnium).",
      "Gia nhập Bang Hội sớm để nhận tài nguyên chung và săn Kèo Molly nhà bạn bè.",
    ],
    criticalMistakes: [
      "Đổ tài nguyên nâng tất cả kỹ năng vừa quay ra.",
      "Lãng phí Kim Cương mua đồ lẻ hoặc xả sạch nguyên liệu Bí Cảnh từ quá sớm.",
    ],
    tips: [
      "Đừng quá lo lắng nếu chọn nhầm hướng ở đầu game — từ Cấp 100 (giai đoạn Aqualis) game mở cơ chế Chuyển Nghề linh hoạt.",
    ],
  },
  {
    tier: "T2",
    titleVi: "Giai Đoạn T2 — Rặng Núi Tro Tàn",
    titleEn: "Cinder Ridge & T2 → T3 Prep",
    dayRange: "Ngày 4 – Ngày 12",
    levelRange: "Cấp 44 – 81",
    regionVi: "Rặng Núi Tro Tàn",
    regionEn: "Cinder Ridge",
    summary:
      "Giai đoạn quyết định xem bạn có bứt tốc lên T3 mượt mà hay kẹt tài nguyên. Mở hệ thống Fantomon ở Cấp 50, Bí Bảo Đại Tác Chiến từ Ngày 8, và phải chốt cứng Tổng cấp nghề 48 + Cấp nghề T2 đạt 16.",
    unlockConditions: [
      "Đạt Cấp 44 để chọn 1 trong 4 nghề T2 (Thuật Sĩ, Hiền Triết, Đấu Sĩ, Kỵ Sĩ).",
      "Đạt Cấp 50 mở khóa hệ thống 18 Fantomon (Ảo Thú) tại cây đại thụ trang viên.",
    ],
    topPriorities: [
      "Khám phá 100% bản đồ & mở toàn bộ Tượng Nữ Thần tăng EXP vĩnh viễn.",
      "Giữ Gỗ & Đá Xe Đẩy luôn cao hơn các hạng mục khác 10–15 cấp (~20–30%).",
      "Chạm đúng Tổng cấp nghề 48 & Cấp nghề T2 đạt 16 là DỪNG XẢ Đá Ước Nguyện (Stellatie) ngay.",
      "Tích trữ Năng Lượng Bí Bảo Đại Tác Chiến hướng tới mốc ~3.240 (không xả lẻ) để săn Tượng Thần May Mắn.",
      "Giữ sẵn quỹ ≥ 3.000–4.500 Sao Mai (Dawnium) săn Kèo Molly giảm 40–50% và tích 200–300 Trái Định Mệnh cho Lucky Bingo.",
    ],
    criticalMistakes: [
      "Cố đúc đủ bộ 5 món trang bị trung gian (khi mở hầm ngục mới mảnh cũ bị khóa giao dịch).",
      "Xả lẻ Năng Lượng Bí Bảo Đại Tác Chiến từng tuần khi chưa đủ ~3.240.",
      "Đổi Vé Mảnh Kỹ Năng lấy chiêu T1/T2 thay vì giữ cho chiêu T3.",
    ],
    tips: [
      "Khi kẹt tường lực chiến (ví dụ Cinder Ridge 5), kết hợp Tượng tăng sức mạnh + Món ăn + thử lại 4–5 lần để vượt ải chênh lệch 20–25% LC.",
    ],
  },
  {
    tier: "T3",
    titleVi: "Giai Đoạn T3 — Hầm Ngục Biển Aqualis",
    titleEn: "Aqualis IX (2nd Promotion)",
    dayRange: "Ngày 12 – Ngày 46",
    levelRange: "Cấp 82 – 105",
    regionVi: "Aqualis IX",
    regionEn: "Aqualis",
    summary:
      "Cột mốc bùng nổ sức mạnh: chuyển chức T3 (Đại Pháp Sư, Bí Thuật Sư, Cuồng Chiến, Thánh Kỵ Sĩ), xả kho Stellatie/Vé Kỹ Năng đã tích và đúc bộ cuối Mùa 1 (2 Đỏ Đền Nguyên Thủy + 3 Vàng Gác Hoàng Tuyền).",
    unlockConditions: [
      "Cấp độ nhân vật đạt 82 (mở server từ Ngày 12; F2P/nạp nhẹ thực tế đạt vào Ngày 14–17).",
      "Tổng cấp nghề đạt 48.",
      "Cấp nghề T2 đạt 16.",
    ],
    topPriorities: [
      "Xả toàn bộ Stellatie & Vé Mảnh Kỹ Năng lấy bộ chiêu T3 (Sấm Sét Thần / Divine Wrath, Bóng Tối Kết Thúc, Lưỡi Đao Phán Quyết, Phản Xạ Vector).",
      "Hướng tới bộ cuối Mùa 1 chuẩn Top Server: 2 Đỏ Đền Nguyên Thủy + 3 Vàng Gác Hoàng Tuyền.",
      "Áp dụng mẹo Tích Bảo Hiểm (Pity Building) tại Lò Cao khi nâng 8 loại Ngọc: đập Ngọc Lam/Thạch Anh Vàng (17,5%) lên sát 100% bảo hiểm rồi mới đập Đá Hắc Diệu/Hồng Ngọc.",
      "Chốt tròn mốc Sao Nguyên Thủy (88 / 104 / 128) trước Ngày 47 — không nâng sao lẻ ở tỷ giá 100 điểm/sao cuối Mùa 1.",
    ],
    criticalMistakes: [
      "Đi Phó Bản Aqualis / Gác Hoàng Tuyền với bot thay vì người chơi thật/bang hội.",
      "Hiền Triết mang kỹ năng triệu hồi khi gặp Boss tầng S Aqualis có cơ chế hút máu diện rộng.",
      "Ưu tiên Đá Hắc Diệu thấp bậc hơn Hồng Ngọc cao hơn 1 bậc, hoặc dồn Tinh Thông mù quáng khi đánh Orochi Anh Hùng III (BaseMastery 51.000).",
    ],
    tips: [
      "Từ Cấp 100 bạn có thể sử dụng tính năng chuyển đổi nghề linh hoạt nếu muốn đổi sang nhánh khác chuẩn bị cho Xứ Rồng.",
    ],
  },
  {
    tier: "T4",
    titleVi: "Giai Đoạn T4 — Xứ Rồng / Loong Haven (Mùa 2)",
    titleEn: "Loong Haven / Dragon Realm (Season 2)",
    dayRange: "Từ Ngày 47+ (20/12/2026+)",
    levelRange: "Cấp 106 – 130+",
    regionVi: "Xứ Rồng (Loong Haven)",
    regionEn: "Loong Haven",
    summary:
      "Mùa 2 Xứ Rồng mở Chuyển Chức Bậc 4 chính thức (Vệ Binh, Kẻ Chinh Phục, Kẻ Hủy Diệt, Kẻ Thống Trị), Thực Thể Hóa Fantomon ở Lv 108, Thánh Thú Siêu Phàm ở Lv 116 và mở ổ Ngọc cường hóa +130/+160/+190.",
    unlockConditions: [
      "Đạt Cấp 106 và mở khóa khu vực Xứ Rồng (Ngày 47 tuổi server gốc Funtap VN).",
      "Hoàn thiện 20 ô Trưng Bày Cổ Vật (+20%), Ngọc bậc cao và bộ phôi cuối Mùa 1.",
    ],
    topPriorities: [
      "Xả nguyên liệu đã găm sang Mùa 2 để ăn lợi thế Sao Nguyên Thủy 27 điểm/sao (rẻ hơn 3,7 lần Mùa 1).",
      "Hoàn thiện dàn Fantomon UR Thực Thể Hóa (Lv 108): Nyxarchon (-30% DEF), Pandarial (-1 CD Kỹ Thuật), Aegiswing (khiên sinh tồn) và Prismora.",
      "Giữ quỹ Thương Nhân 4.000–4.500 Sao Mai và tích đủ 400 dụng cụ đào mỏ cho sự kiện Vé Cào May Mắn.",
      "Đẩy cường hóa trang bị chạm mốc +130 / +160 / +190 để mở đủ 4 khe khảm Ngọc R12–R15.",
    ],
    criticalMistakes: [
      "Dùng đá kế thừa Mila (300/1.200/3.200/8.000) lên đồ phụ lệch dòng nền gây cạn kiệt đá đầu Mùa 2.",
      "Giữ nguyên bộ chỉ số full Tinh Thông thấp ATK khi đánh Thánh Thú Anh Hùng III+ / Siêu Phàm (BaseMastery 51.000 – 110.000).",
    ],
    tips: [
      "Theo dõi sát điểm đảo chiều ATK vs Tinh Thông theo từng Boss Thánh Thú để tráo trang bị/món ăn đạt sát thương thực tối đa.",
    ],
  },
];

export const LC_BENCHMARKS: LcBenchmark[] = [
  {
    dayLabel: "Ngày 7 (Mốc mẫu T2)",
    minLevel: 53,
    targetLc: 190000,
    targetLcLabel: "190.000 LC",
    tier: "T2",
    note: "Hoàn thiện khám phá & Tượng Nữ Thần Rặng Núi Tro Tàn",
  },
  {
    dayLabel: "Ngày 10 (Tiền T3)",
    minLevel: 62,
    targetLc: 320000,
    targetLcLabel: "320.000 LC",
    tier: "T2",
    note: "Chốt cấp nghề 48 / 16 và dừng xả Stellatie",
  },
  {
    dayLabel: "Ngày 12 (Mở T3 Server)",
    minLevel: 70,
    targetLc: 480000,
    targetLcLabel: "480.000 LC",
    tier: "T2",
    note: "Server mở khóa giai đoạn Aqualis",
  },
  {
    dayLabel: "Ngày 14 (F2P / Nạp nhẹ)",
    minLevel: 77,
    targetLc: 580000,
    targetLcLabel: "580.000 LC",
    tier: "T2",
    note: "Áp dụng vượt ải chênh lệch 20–25% LC (Tượng + Thức ăn)",
  },
  {
    dayLabel: "Ngày 17 (Đạt T3)",
    minLevel: 82,
    targetLc: 930000,
    targetLcLabel: "930.000 LC",
    tier: "T3",
    note: "Chuyển chức T3 tại Aqualis IX, xả kho Stellatie & Vé Kỹ Năng",
  },
  {
    dayLabel: "Hậu T3 (Đền & Gác Hoàng Tuyền)",
    minLevel: 98,
    targetLc: 1850000,
    targetLcLabel: "1.450.000 – 2.250.000 LC",
    tier: "T3",
    note: "Đúc bộ cuối Mùa 1 (2 Đỏ Đền Nguyên Thủy + 3 Vàng Gác Hoàng Tuyền)",
  },
  {
    dayLabel: "Ngày 47+ (Xứ Rồng Mùa 2 • T4)",
    minLevel: 106,
    targetLc: 3200000,
    targetLcLabel: "3.200.000+ LC",
    tier: "T4",
    note: "Chuyển chức T4 & mở Thực Thể Hóa Fantomon ở Cấp 108",
  },
];

export const T2_T3_STAGES: T2T3Stage[] = [
  {
    id: "stage-1",
    title: "Chặng 1: Rặng Núi Tro Tàn",
    dayRange: "Ngày 7 – 8 (Cấp 53 → 58+)",
    goal: "Mở khóa toàn bộ Tượng Nữ Thần khu vực và bước vào chu kỳ tích trữ Bí Bảo Đại Tác Chiến (mở từ Ngày 8).",
    actions: [
      "Dùng tiền tệ bản đồ mua Chìa Khóa, Thuốc Héo Úa, Mũi Khoan đạt 100% khám phá & mở Tượng Nữ Thần tăng EXP vĩnh viễn.",
      "Giữ Gỗ và Đá của Xe Đẩy (Cart) luôn cao hơn các hạng mục khác 10–15 cấp (~20–30%).",
      "Nhặt sạch nguyên liệu 0 Thể Lực trên bản đồ mỗi ngày và treo bán nguyên liệu nấu ăn lên Nhà Đấu Giá lấy Dawnium.",
      "Chỉ thu hoạch EXP Giường 1 lần duy nhất ngay trước giờ reset ngày (trần tích lũy tối đa 36 giờ).",
    ],
    avoid: [
      "Không ăn sạch Trái Định Mệnh.",
      "Không xả lẻ Năng Lượng Bí Bảo Đại Tác Chiến nếu chưa gom đủ ~3.240.",
      "Không mua đồ phụ trong Shop Hỗn Độn.",
    ],
  },
  {
    id: "stage-2",
    title: "Chặng 2: Tiền Aqualis • Chốt Cấp Nghề",
    dayRange: "Ngày 9 – 11",
    goal: "Hoàn thành Tổng cấp nghề 48 + Cấp nghề T2 đạt 16; tích sẵn quỹ ≥ 3.000 Dawnium và 6 lượt Phó Bản.",
    actions: [
      "Ngừng xả Đá Ước Nguyện (Stellatie) ngay khi chạm mốc 48 / 16 (chỉ quay 10 lượt miễn phí/ngày).",
      "Mua đủ 2 lượt Phó Bản Ngày (100 & 150 Dawnium) nhưng đợi đạt cấp cao nhất trong ngày mới đánh cùng người thật/bang hội.",
      "Bán bớt mảnh trang bị dư trên Nhà Đấu Giá trước khi mở hầm ngục mới; 1 ngày trước khi mở hầm ngục mới thì nhịn đánh (vẫn mua 2 lượt) để tích trọn 6 lượt.",
      "Nâng toàn bộ Đồng Hành lên Cấp 20 trước, sau đó đẩy những con khớp hệ lên Cấp 50 (kiểm tra quà yêu thích trước khi tặng).",
    ],
    avoid: [
      "Không cố đúc đủ bộ 5 món trang bị trung gian.",
      "Không đổi Vé Mảnh Kỹ Năng lấy chiêu T1/T2.",
    ],
  },
  {
    id: "stage-3",
    title: "Chặng 3: Cấp 82 Aqualis IX • Mở T3",
    dayRange: "Ngày 12 – 17+",
    goal: "Chạm Cấp 82 tại Aqualis IX, chuyển chức T3 và vượt mốc Phó Bản 580k → 930k+.",
    actions: [
      "Xả toàn bộ Stellatie, Covenite và Vé Mảnh Kỹ Năng đã tích trữ để lấy bộ kỹ năng T3 (như Sấm Sét Thần / Divine Wrath).",
      "Xả ngay 6 lượt Phó Bản Aqualis mới đã tích sẵn; rã sạch mảnh trang bị phó bản cũ (vì đã bị khóa giao dịch).",
      "Áp dụng mẹo tích bảo hiểm (Pity Building) khi nâng Ngọc Aqualis: đập ngọc rẻ cùng bậc lên sát 100% bảo hiểm rồi mới đập ngọc hiếm 7,5%.",
      "Tận dụng Tượng tăng sức mạnh + Thức ăn + thử lại 4–5 lần để vượt ải chênh lệch 20–25% LC.",
    ],
    avoid: [
      "Không bỏ trống 20 ô Trưng Bày Cổ Vật (+20%).",
      "Không đi Phó Bản Aqualis với bot.",
      "Không ưu tiên Đá Hắc Diệu thấp bậc hơn Hồng Ngọc cao bậc.",
    ],
  },
];

export const DAILY_CHECKLIST_ITEMS: DailyTask[] = [
  {
    id: "push-stage",
    title: "Đẩy ải vượt cấp & mở 100% Tượng Nữ Thần",
    detail: "Kết hợp Tượng tăng sức mạnh + Thức ăn + thử lại 4–5 lần để vượt ải chênh 20–25% LC.",
    tag: "Tiến độ",
  },
  {
    id: "bed-exp",
    title: "Thu hoạch EXP Giường đúng 1 lần trước reset ngày",
    detail: "Lưu ý trần tích lũy tối đa là 36 giờ — chỉ nhận khi đã đẩy ải cao nhất trong ngày.",
    tag: "EXP",
  },
  {
    id: "cart-wood-stone",
    title: "Nâng Gỗ & Đá Xe Đẩy (Cart) vượt 10–15 cấp",
    detail: "Giữ Gỗ & Đá cao hơn Cát Thời Gian, Quặng Thô & Rolla 10–15 cấp để sinh lãi kép ngoại tuyến.",
    tag: "Tài nguyên",
  },
  {
    id: "zero-stamina",
    title: "Nhặt sạch nguyên liệu 0 Thể Lực & treo Nhà Đấu Giá",
    detail: "Thu hoạch Thảo dược, Quặng, Đồ ăn không tốn thể lực và bán lấy Sao Mai (Dawnium) mỗi ngày.",
    tag: "Kinh tế",
  },
  {
    id: "daily-dungeon",
    title: "Mua 2 lượt Phó Bản Ngày (100 & 150 Dawnium)",
    detail: "Đợi cấp cao nhất trong ngày, đi đường ngắn nhất thẳng tới Boss cùng người thật/bang hội.",
    tag: "Phó bản",
  },
  {
    id: "molly-guild",
    title: "Săn Kèo Molly giảm 40–50% & Cống hiến / Boss Bang",
    detail: "Ghé shop bạn bè/bang hội (tối đa 10 lượt/tuần; mua tại nhà mình không trừ lượt), giữ quỹ Thương Nhân 4.000–4.500 Sao Mai.",
    tag: "Bang hội",
  },
];

export const SECRET_REALM_LADDERS: SecretRealmLadder[] = [
  {
    budget: "f2p",
    label: "F2P (Cày chay)",
    pattern: "2 / 2 / 2 / 2",
    detail: "Mua 2 lượt mỗi loại Bí Cảnh để giữ cân bằng Kim Cương cho quỹ dự phòng 3.000–4.500 Sao Mai và 2 lượt Phó Bản Ngày.",
  },
  {
    budget: "light",
    label: "Nạp nhẹ (Thẻ Tháng + Quỹ)",
    pattern: "4 / 2 / 2 / 4",
    detail: "Ưu tiên 4 lượt Quặng Thô (Trang bị) và 4 lượt Cát Thời Gian (Cổ Vật) để bứt tốc chỉ số nền và chạm mốc 104 Sao Nguyên Thủy.",
  },
  {
    budget: "mid",
    label: "Nạp vừa (Chiến Lệnh + Thẻ Tuần)",
    pattern: "4 / 2 / 4 / 4",
    detail: "Tối đa hóa đồng thời Quặng Thô, Rolla (nếu làm mới shop > 3 lần/ngày) và Cát Thời Gian hướng tới mốc 128 Sao Nguyên Thủy.",
  },
  {
    budget: "whale",
    label: "Top Server / Whale",
    pattern: "6 / 4 / 6 / 6",
    detail: "Mua tối đa lượt Quặng Thô, Tinh Hoa & Cát Thời Gian mỗi ngày để đẩy cường hóa +130/+160/+190 và chạm mốc 176–200 Sao Nguyên Thủy.",
  },
];
