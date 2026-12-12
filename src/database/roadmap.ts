import type {
  DailyTask,
  LcBenchmark,
  RoadmapPhase,
  SecretRealmLadder,
  T2T3Stage,
} from "./types";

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
      "Chỉ tập trung nâng 4 kỹ năng chủ động + 4 kỹ năng bị động phối hợp ăn ý với nhau thay vì nâng đều mọi chiêu.",
      "Chọn trang bị có Dòng Nền (dòng ngay dưới chỉ số chính) chuẩn hệ nghề thay vì chạy theo phẩm màu cao lệch dòng.",
      "Nâng cấp Xe Đẩy (Cart) đều đặn và nhặt sạch nguyên liệu 0 Thể Lực đem bán Nhà Đấu Giá kiếm Dawnium.",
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
      "Giai đoạn quyết định xem bạn có bứt tốc lên T3 mượt mà hay kẹt tài nguyên. Mở hệ thống Ảo Thú ở Cấp 50, Bí Bảo Đại Tác Chiến từ Ngày 8, và phải chốt cứng Tổng cấp nghề 48 + Cấp nghề T2 đạt 16.",
    unlockConditions: [
      "Đạt Cấp 44 để chọn 1 trong 4 nghề T2 (Thuật Sĩ, Hiền Triết, Đấu Sĩ, Kỵ Sĩ).",
      "Đạt Cấp 50 mở khóa hệ thống Ảo Thú (Fantomon) tại cây đại thụ trang viên.",
    ],
    topPriorities: [
      "Khám phá 100% bản đồ & mở toàn bộ Tượng Nữ Thần tăng EXP vĩnh viễn.",
      "Giữ Gỗ & Đá Xe Đẩy luôn cao hơn các hạng mục khác 10–15 cấp (~20–30%).",
      "Chạm đúng Tổng cấp nghề 48 & Cấp nghề T2 đạt 16 là DỪNG XẢ Đá Ước Nguyện (Stellatie) ngay.",
      "Tích trữ Năng Lượng Bí Bảo Đại Tác Chiến hướng tới mốc ~3.240 (không xả lẻ) để săn Tượng Thần May Mắn.",
      "Giữ sẵn quỹ ≥ 3.000 Dawnium săn Kèo Molly giảm 40–50% và tích 200–300 Trái Định Mệnh cho Lucky Bingo.",
    ],
    criticalMistakes: [
      "Cố đúc đủ bộ 5 món trang bị trung gian (khi mở hầm ngục mới mảnh cũ bị khóa giao dịch).",
      "Xả lẻ Năng Lượng Bí Bảo Đại Tác Chiến từng tuần khi chưa đủ ~3.240.",
      "Đổi Vé Mảnh Kỹ Năng lấy chiêu T1/T2 thay vì giữ cho chiêu T3.",
    ],
    tips: [
      "Khi kẹt tường lực chiến (ví dụ Cinder Ridge 5), kết hợp Tượng tăng sức mạnh + Thức ăn + thử lại 4–5 lần để vượt ải chênh lệch 20–25% LC.",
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
      "Cột mốc bùng nổ sức mạnh: chuyển chức T3 (Đại Pháp Sư, Bí Thuật Sư, Cuồng Chiến, Thánh Kỵ Sĩ), xả toàn bộ kho Stellatie/Covenite/Vé Kỹ Năng đã tích và bắt đầu đúc bộ cuối mùa (3 Vàng + 2 Đỏ).",
    unlockConditions: [
      "Cấp độ nhân vật đạt 82 (mở server từ Ngày 12; F2P/nạp nhẹ thực tế đạt vào Ngày 14–17).",
      "Tổng cấp nghề đạt 48.",
      "Cấp nghề T2 đạt 16.",
    ],
    topPriorities: [
      "Xả toàn bộ Stellatie, Covenite & Vé Mảnh Kỹ Năng để lấy bộ chiêu T3 (như Divine Wrath cho Đại Pháp Sư — giữ meta ~300 ngày).",
      "Xả ngay 6 lượt Phó Bản Aqualis mới đã tích từ ngày hôm trước; rã sạch mảnh cũ bị khóa giao dịch.",
      "Áp dụng mẹo Tích Bảo Hiểm (Pity Building) khi nâng Ngọc Aqualis: đập ngọc rẻ cùng bậc lên sát 100% bảo hiểm rồi mới đập ngọc đắt.",
      "Săn Bảo Vật Đá Nguyên Thủy (Primal Gem — Phase 4 Aqualis) để tăng 10–60% lượng Ngọc miễn phí.",
    ],
    criticalMistakes: [
      "Đi Phó Bản Aqualis với bot thay vì người chơi thật/bang hội.",
      "Hiền Triết mang kỹ năng triệu hồi khi gặp Boss tầng S Aqualis có cơ chế hút máu diện rộng.",
      "Nâng dàn trải Cổ Vật 2 nguyên tố hoặc ưu tiên Đá Hắc Diện thấp bậc hơn Hồng Ngọc cao bậc.",
    ],
    tips: [
      "Từ Cấp 100 bạn có thể sử dụng tính năng chuyển đổi nghề linh hoạt nếu muốn đổi sang nhánh khác chuẩn bị cho Mùa 2.",
    ],
  },
  {
    tier: "T4",
    titleVi: "Giai Đoạn T4 — Loong Haven (Mùa 2)",
    titleEn: "Loong Haven / Season 2 (Endgame)",
    dayRange: "Từ ~Ngày 47+",
    levelRange: "Cấp 106+",
    regionVi: "Loong Haven",
    regionEn: "Loong Haven",
    summary:
      "Bản cập nhật Mùa 2 mở Chuyển Chức Bậc 4 (Hủy Diệt, Khống Chế, Chinh Phạt, Hộ Vệ), mở rộng thêm ô Ngọc, Ảo Thú trưởng thành và phó bản độ khó cao (Nightmare/Purgatory).",
    unlockConditions: [
      "Đạt Cấp 106 và mở khóa khu vực Loong Haven (~47 ngày tuổi server).",
      "Hoàn thiện nền tảng Cổ Vật 1 nguyên tố, Ngọc bậc cao và bộ trang bị cuối mùa T3.",
    ],
    topPriorities: [
      "Định hình đội hình Ảo Thú Thần Thoại endgame: Nyxarchon (xuyên thủ), Pandarial (giảm hồi chiêu Kỹ Thuật) và Aegiswing (sinh tồn ải khó).",
      "Tận dụng các ô Ngọc mở rộng mới theo quy luật hệ số 1,5x mỗi bậc.",
      "Theo dõi vòng xoay Bí Bảo Mùa 2 (Cây Thần Vàng / Đá Triết Gia) và Rương chọn Cổ Vật Loong Haven.",
    ],
    criticalMistakes: [
      "Đầu tư dàn trải Tinh Thể triệu hồi sang quá nhiều Ảo Thú Thần Thoại cùng lúc (mỗi con cần 60 Tinh Thể đổi + bản sao nâng mốc cấp 108).",
      "Bỏ qua chỉ số sinh tồn/Chặn khi leo các ải độ khó Nightmare/Purgatory.",
    ],
    tips: [
      "Lưu ý dữ liệu cộng đồng: Ngưỡng LC chi tiết từng tầng T4 biến động theo bản cập nhật server — hãy bám sát quy tắc Dòng Nền, Chính Xác/Chặn và Bậc Ngọc thay vì chạy theo LC ảo.",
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
    dayLabel: "Hậu T3 (Aqualis Sâu)",
    minLevel: 92,
    targetLc: 1450000,
    targetLcLabel: "1.450.000 – 2.050.000 LC",
    tier: "T3",
    note: "Đúc đủ bộ trang bị cuối mùa (3 Vàng + 2 Đỏ)",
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
      "Xả toàn bộ Stellatie, Covenite và Vé Mảnh Kỹ Năng đã tích trữ để lấy bộ kỹ năng T3 (như Divine Wrath).",
      "Xả ngay 6 lượt Phó Bản Aqualis mới đã tích sẵn; rã sạch mảnh trang bị phó bản cũ (vì đã bị khóa giao dịch).",
      "Áp dụng mẹo tích bảo hiểm (Pity Building) khi nâng Ngọc Aqualis: đập ngọc rẻ cùng bậc lên sát 100% bảo hiểm rồi mới đập ngọc đắt.",
      "Tận dụng Tượng tăng sức mạnh + Thức ăn + thử lại 4–5 lần để vượt ải chênh lệch 20–25% LC.",
    ],
    avoid: [
      "Không nâng dàn trải Cổ Vật 2 nguyên tố.",
      "Không đi Phó Bản Aqualis với bot.",
      "Không ưu tiên Đá Hắc Diện thấp bậc hơn Hồng Ngọc cao bậc.",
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
    detail: "Thu hoạch Thảo dược, Quặng, Đồ ăn không tốn thể lực và bán lấy Dawnium mỗi ngày.",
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
    detail: "Ghé shop bạn bè/bang hội (tối đa 10 lượt/tuần; mua tại nhà mình không trừ lượt).",
    tag: "Bang hội",
  },
];

export const SECRET_REALM_LADDERS: SecretRealmLadder[] = [
  {
    budget: "f2p",
    label: "F2P (Cày chay)",
    pattern: "2 / 2 / 2 / 2",
    detail: "Mua 2 lượt mỗi loại Bí Cảnh để giữ cân bằng Kim Cương cho quỹ dự phòng 3.000 Dawnium và 2 lượt Phó Bản Ngày.",
  },
  {
    budget: "light",
    label: "Nạp nhẹ (Thẻ Tháng + Quỹ)",
    pattern: "4 / 2 / 2 / 4",
    detail: "Ưu tiên 4 lượt Quặng Thô (Trang bị) và 4 lượt Cát Thời Gian (Cổ Vật) để bứt tốc chỉ số nền trước mốc Aqualis.",
  },
  {
    budget: "mid",
    label: "Nạp vừa",
    pattern: "4 / 2 / 4 / 4",
    detail: "Tối đa hóa đồng thời Quặng Thô, Rolla (nếu làm mới shop > 3 lần/ngày) và Cát Thời Gian.",
  },
];
