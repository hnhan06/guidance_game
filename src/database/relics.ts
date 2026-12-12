import type {
  CompanionMilestone,
  GrandTreasureFloor,
  RelicItem,
  ShopRule,
} from "./types";

export const RELICS_AND_TREASURES: RelicItem[] = [
  {
    id: "lucky-statue",
    nameVi: "Tượng Thần May Mắn",
    nameEn: "Lucky Statue (Lucky Idol)",
    aliases: ["tuong than may man", "lucky statue", "lucky idol", "nhan doi ruong", "bao vat"],
    category: "special_treasure",
    rarity: "mythic",
    regionOrPhase: "Bí Bảo Đại Tác Chiến — Phase 2 (Rặng Núi Tro Tàn)",
    effect: "Cung cấp 10% – 60% tỷ lệ nhân đôi rương Phó Bản Ngày (tồn tại vĩnh viễn xuyên mùa giải).",
    priorityNote:
      "BẮT BUỘC SĂN HÀNG ĐẦU. Tích đủ ~3.240 Năng Lượng Aurodrasil để dọn trọn 5 tầng đúng kỳ có Tượng Thần May Mắn. Một bản mở khóa nền đã mang lại giá trị cực lớn cho F2P.",
  },
  {
    id: "primal-gem",
    nameVi: "Đá Nguyên Thủy",
    nameEn: "Primal Gem (Primordial Gem)",
    aliases: ["da nguyen thuy", "primal gem", "primordial gem", "tang ngoc", "bao vat"],
    category: "special_treasure",
    rarity: "mythic",
    regionOrPhase: "Bí Bảo Đại Tác Chiến — Phase 4 (Aqualis)",
    effect: "Tăng 10% – 60% lượng Ngọc nhận được từ mọi nguồn miễn phí (vĩnh viễn xuyên mùa).",
    priorityNote:
      "BẮT BUỘC SĂN THỨ HAI. Nhờ quy luật bậc Ngọc 1,5x mỗi bậc, Đá Nguyên Thủy giúp tài khoản vượt xa về chỉ số tấn công/sát thương thực ở Aqualis và Mùa 2.",
  },
  {
    id: "golden-divine-tree",
    nameVi: "Cây Thần Vàng",
    nameEn: "Golden Divine Tree",
    aliases: ["cay than vang", "golden divine tree", "mua 2", "bao vat"],
    category: "special_treasure",
    rarity: "mythic",
    regionOrPhase: "Bí Bảo Đại Tác Chiến — Vòng xoay Mùa 2 (Loong Haven)",
    effect: "Bảo vật tài nguyên đặc biệt xuất hiện trong vòng xoay các mùa sau.",
    priorityNote:
      "Chỉ cân nhắc sau khi đã mở khóa Tượng Thần May Mắn và Đá Nguyên Thủy.",
  },
  {
    id: "philosophers-stone",
    nameVi: "Đá Triết Gia",
    nameEn: "Philosopher's Stone",
    aliases: ["da triet gia", "philosopher stone", "mua 2", "bao vat"],
    category: "special_treasure",
    rarity: "mythic",
    regionOrPhase: "Bí Bảo Đại Tác Chiến — Vòng xoay Mùa 2 (Loong Haven)",
    effect: "Bảo vật tiến trình cao cấp xuất hiện ở vòng xoay giai đoạn sau.",
    priorityNote:
      "Lên kế hoạch tích năng lượng theo lịch xoay server; ưu tiên mở khóa bản nền trước khi đua sao.",
  },
  {
    id: "luminous-edict",
    nameVi: "Sắc Lệnh Ánh Sáng",
    nameEn: "Luminous Edict",
    aliases: ["luminous edict", "sac lenh anh sang", "co vat anh sang", "cinder ridge ii"],
    category: "regional_relic",
    rarity: "legendary",
    regionOrPhase: "Rặng Núi Tro Tàn II (Cinder Ridge II)",
    effect: "Mảnh Cổ Vật bộ Ánh Sáng trọng yếu giúp kích hoạt Cộng Hưởng hệ Ánh Sáng.",
    priorityNote:
      "Thuật Sĩ / Đại Pháp Sư khi thả Thám Hiểm Định Mệnh hãy soi đúng mảnh thiếu của bộ này tại Rặng Núi Tro Tàn II.",
  },
  {
    id: "crown-of-unbinding",
    nameVi: "Vương Miện Giải Trói",
    nameEn: "Crown of Unbinding",
    aliases: ["crown of unbinding", "vuong mien", "cinder ridge v", "co vat"],
    category: "regional_relic",
    rarity: "legendary",
    regionOrPhase: "Rặng Núi Tro Tàn V (Cinder Ridge V)",
    effect: "Cổ Vật chủ lực hoàn thiện bộ kích hoạt khu vực Rặng Núi Tro Tàn.",
    priorityNote:
      "Soi mảnh thiếu qua Thám Hiểm Định Mệnh tại khu V; chỉ chuyển vùng quay Cổ Vật khi đã đạt 50–70% vương quốc hiện tại.",
  },
  {
    id: "heros-codex",
    nameVi: "Sổ Tay Anh Hùng",
    nameEn: "Hero's Codex",
    aliases: ["so tay anh hung", "hero codex", "co vat nap", "cong huong"],
    category: "premium_relic",
    rarity: "mythic",
    regionOrPhase: "Gói nạp ngân sách lớn (ROI Score: 70/100)",
    effect: "Tăng tốc độ nhận EXP và +20% thưởng Cộng Hưởng Cổ Vật.",
    priorityNote:
      "Chỉ dành cho người chơi có ngân sách nạp khá sau khi đã sở hữu Thẻ Tháng và Quỹ Ảo Khế.",
  },
];

export const COMPANION_MILESTONES: CompanionMilestone[] = [
  {
    level: 20,
    scope: "Toàn bộ Đồng Hành",
    unlockBenefit: "Mở chỉ số Tăng Sát Thương & Giảm Sát Thương toàn tài khoản.",
    rule: "Bắt buộc nâng TẤT CẢ Đồng Hành lên Cấp 20 trước tiên — kiểm tra quà yêu thích trước khi tặng để tối ưu điểm hảo cảm.",
  },
  {
    level: 50,
    scope: "Đồng Hành khớp hệ nghề",
    unlockBenefit: "Mở các chỉ số cốt lõi: Tỷ Lệ Chí Mạng / Chính Xác / Tỷ Lệ Chặn.",
    rule: "Hiền Triết ưu tiên Chính Xác trước Chí Mạng; Đấu Sĩ ưu tiên Chí Mạng > Chính Xác; Kỵ Sĩ ưu tiên Chặn.",
  },
  {
    level: 60,
    scope: "Cảnh báo Ngoại Trang (Skin)",
    unlockBenefit: "Mở Ngoại Trang Đồng Hành (cộng 0% chỉ số chiến đấu — ROI 5/100).",
    rule: "TUYỆT ĐỐI KHÔNG dùng quà tặng quý ép Đồng Hành không khớp hệ từ Lv 50 lên Lv 60 chỉ để lấy skin.",
  },
  {
    level: 70,
    scope: "Đồng Hành khớp hệ chủ lực",
    unlockBenefit: "Mốc tăng trưởng chỉ số trung – hậu kỳ (Aqualis).",
    rule: "Tiếp tục đẩy sau khi đã xong toàn bộ nhóm khớp hệ ở mốc Lv 50.",
  },
  {
    level: 100,
    scope: "Đồng Hành khớp hệ Endgame",
    unlockBenefit: "Tối đa hóa chỉ số cộng hưởng giai đoạn T3–T4.",
    rule: "Mục tiêu dài hạn giai đoạn Hậu Aqualis & Loong Haven.",
  },
];

export const GRAND_TREASURE_FLOORS: GrandTreasureFloor[] = [
  {
    floor: 1,
    bestPick: "Thức Ăn Pet cơ bản (Basic Pet Food)",
    reason: "Duy trì nhịp nâng đều Top 4 Ảo Thú để kéo cấp toàn bộ dàn thú dự bị (hưởng 20% chỉ số thụ động).",
  },
  {
    floor: 2,
    bestPick: "Quà Đồng Hành (Companion Gifts)",
    reason: "Đẩy nhanh mốc Lv 20 cho toàn bộ Đồng Hành và mốc Lv 50 cho nhóm khớp hệ.",
  },
  {
    floor: 3,
    bestPick: "Gỗ & Đá (Wood / Stone)",
    reason: "Giữ Xe Đẩy Gỗ/Đá luôn vượt 10–15 cấp so với các hạng mục khác, sinh lãi kép tài nguyên ngoại tuyến.",
  },
  {
    floor: 4,
    bestPick: "Huy Hiệu Cổ Vật Truyền Thuyết (hoặc Dây Kết Duyên)",
    reason: "Chọn Dây Kết Duyên nếu đang gom 60–120 Tinh Thể đổi Nyxarchon.",
    warning: "TUYỆT ĐỐI KHÔNG đổi Đá Ước Nguyện (Stellatie) ở Tầng 4.",
  },
  {
    floor: 5,
    bestPick: "Ô Trái Cùng > Ô Phải Cùng > Ô Giữa",
    reason: "Đích đến tối thượng chứa Bảo Vật độc quyền xuyên mùa (nhắm đúng kỳ Tượng Thần May Mắn hoặc Đá Nguyên Thủy).",
  },
];

export const SHOP_RULES: ShopRule[] = [
  {
    id: "chaos-shop",
    nameVi: "Shop Hỗn Độn",
    nameEn: "Chaos Shop",
    mustBuy: "Chỉ mua duy nhất Lò Rèn Nguyên Thủy lên bậc Bất Tử.",
    avoid: "Không mua đồ phụ hay tài nguyên lẻ trong Shop Hỗn Độn.",
    budgetRule: "Giữ toàn bộ điểm Shop Hỗn Độn dồn cho Lò Rèn Nguyên Thủy.",
  },
  {
    id: "molly-deal",
    nameVi: "Kèo Molly (Cửa hàng Bạn bè / Bang hội)",
    nameEn: "Molly's Deal",
    mustBuy: "Săn các món giảm giá sâu 40–50% tại nhà bạn bè / thành viên bang hội.",
    avoid: "Không tiêu cạn quỹ Dawnium khiến lúc gặp kèo giảm 50% không đủ tiền mua.",
    budgetRule: "Luôn giữ quỹ dự phòng ≥ 3.000 Dawnium. Tối đa 10 lượt/tuần ở nhà bạn bè (mua tại nhà mình không bị trừ lượt).",
  },
  {
    id: "auction-house",
    nameVi: "Nhà Đấu Giá",
    nameEn: "Auction House",
    mustBuy: "Ngoại trang miễn phí bằng tiền in-game hoặc mảnh còn thiếu khi cần gấp.",
    avoid: "Đừng ôm mảnh trang bị phó bản trung gian tới lúc mở phó bản mới (sẽ bị khóa giao dịch, chỉ rã được nguyên liệu).",
    budgetRule: "Treo bán nguyên liệu 0 Thể Lực & mảnh trang bị dư mỗi ngày để nuôi quỹ Dawnium.",
  },
];
