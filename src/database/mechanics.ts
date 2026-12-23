import type {
  BossBenchmark,
  DamageLayer,
  ElementType,
  FoodDiminishingBracket,
  RoiPack,
  SpdBenchmark,
} from "./types";

export const DEFAULT_BASE_MASTERY_LV100 = 11000;
export const DEFAULT_BASE_HARMONY = 5500;
export const KNIGHT_ACTIVE_SHIELD_BLOCK_BONUS_PCT = 36;

export function getTargetBaseMasteryByLevel(targetLevel: number): number {
  const safeLv = Math.max(1, Math.round(targetLevel || 1));
  if (safeLv >= 100) return DEFAULT_BASE_MASTERY_LV100;
  return Math.max(1800, 110 * safeLv);
}

const ELEMENT_COUNTER_MAP: Partial<Record<ElementType, ElementType>> = {
  fire: "wind",
  wind: "water",
  water: "fire",
  light: "dark",
  dark: "light",
};

const ELEMENT_RESISTED_BY_MAP: Partial<Record<ElementType, ElementType>> = {
  wind: "fire",
  water: "wind",
  fire: "water",
};

export function getElementCounterMultiplier(
  attacker: ElementType,
  defenderBody?: ElementType
): number {
  if (
    !defenderBody ||
    attacker === "physical" ||
    attacker === "true" ||
    defenderBody === "physical" ||
    defenderBody === "true"
  ) {
    return 1.0;
  }
  if (ELEMENT_COUNTER_MAP[attacker] === defenderBody) {
    return 1.2;
  }
  if (ELEMENT_RESISTED_BY_MAP[attacker] === defenderBody) {
    return 0.8;
  }
  return 1.0;
}

export const RELIC_STAR_MULTIPLIERS = {
  main: [1, 1.2, 1.4, 1.6, 1.8, 2.0, 4.0],
  elemental: [1, 1.1, 1.2, 1.3, 1.4, 1.5, 2.0],
  displaySlotBonusPct: 20,
  displaySlotsPerElement: 4,
  elementsCount: 5,
  totalDisplaySlots: 20,
  passiveCollectionRatioPct: 100,
} as const;

export const FOOD_DIMINISHING_BRACKETS: FoodDiminishingBracket[] = [
  { minEat: 1, maxEat: 10, multiplier: 1.0 },
  { minEat: 11, maxEat: 30, multiplier: 0.5 },
  { minEat: 31, maxEat: 50, multiplier: 0.2 },
  { minEat: 51, maxEat: null, multiplier: 0.05 },
];

export function getFoodEatMultiplier(eatIndex: number): number {
  const idx = Math.max(1, Math.floor(eatIndex));
  for (const bracket of FOOD_DIMINISHING_BRACKETS) {
    if (
      idx >= bracket.minEat &&
      (bracket.maxEat === null || idx <= bracket.maxEat)
    ) {
      return bracket.multiplier;
    }
  }
  return 0.05;
}

export const BOSS_BENCHMARKS: BossBenchmark[] = [
  {
    id: "griffin",
    slug: "griffin",
    nameVi: "Griffin Bão Tố",
    nameEn: "Storm Griffin",
    kind: "holy_beast",
    regionVi: "Verdantglade / Thánh Thú Gió",
    recommendedLevel: 100,
    combatPower: 1_250_000,
    hp: 85_000_000,
    atk: 18500,
    def: 26400,
    spd: 14200,
    blockPct: 6.5,
    critResPct: 5.0,
    baseMastery: 11000,
    baseHarmony: 5500,
    elementBody: "wind",
    hitboxTiles: [4, 4],
    counterElement: "fire",
    mechanicNoteVi:
      "Cơ Thể Gió (hitbox 4×4) nhận +20% sát thương hệ Lửa và kháng -20% sát thương hệ Nước. BaseMastery ở mức chuẩn 11.000 giúp Tinh Thông vẫn đạt hiệu suất rất cao.",
  },
  {
    id: "flamoenix-heroic-3",
    slug: "flamoenix",
    nameVi: "Flamoenix Anh Hùng III",
    nameEn: "Flamoenix Heroic III",
    kind: "holy_beast",
    regionVi: "Rặng Núi Tro Tàn / Thánh Thú Lửa",
    recommendedLevel: 100,
    combatPower: 2_850_000,
    hp: 195_000_000,
    atk: 29800,
    def: 46500,
    spd: 21800,
    blockPct: 8.5,
    critResPct: 12.0,
    baseMastery: 34000,
    baseHarmony: 5500,
    elementBody: "fire",
    hitboxTiles: [4, 4],
    counterElement: "water",
    mechanicNoteVi:
      "Cơ Thể Lửa (hitbox 4×4) nhận +20% sát thương hệ Nước và kháng -20% hệ Gió. BaseMastery tăng lên 34.000 khiến lợi tức biên của Tinh Thông giảm đáng kể so với Tấn Công (ATK) và Hòa Hợp Nước.",
  },
  {
    id: "orochi-heroic-2",
    slug: "yamata-no-orochi-heroic-2",
    nameVi: "Yamata no Orochi Anh Hùng II",
    nameEn: "Yamata no Orochi Heroic II",
    kind: "holy_beast",
    regionVi: "Aqualis / Thánh Thú Nước",
    recommendedLevel: 100,
    combatPower: 3_100_000,
    hp: 230_000_000,
    atk: 33399,
    def: 53127,
    spd: 24432,
    blockPct: 9.1,
    critResPct: 14.0,
    baseMastery: 32000,
    baseHarmony: 5500,
    elementBody: "water",
    hitboxTiles: [5, 5],
    counterElement: "wind",
    mechanicNoteVi:
      "Hitbox khổng lồ 5×5 tối đa hóa kỹ năng đa ô (Sấm Sét Thần, Thuật Rồng Nước). Cơ Thể Nước nhận +20% sát thương hệ Gió; DEF 53.127 và BaseMastery 32.000 ưu tiên kẹp Nyxarchon (-30% Thủ) + nâng ATK.",
  },
  {
    id: "orochi-heroic-3",
    slug: "yamata-no-orochi",
    nameVi: "Yamata no Orochi Anh Hùng III",
    nameEn: "Yamata no Orochi Heroic III",
    kind: "holy_beast",
    regionVi: "Aqualis / Thánh Thú Nước",
    recommendedLevel: 105,
    combatPower: 4_600_000,
    hp: 360_000_000,
    atk: 42800,
    def: 68400,
    spd: 27600,
    blockPct: 12.5,
    critResPct: 18.0,
    baseMastery: 51000,
    baseHarmony: 5500,
    elementBody: "water",
    hitboxTiles: [5, 5],
    counterElement: "wind",
    mechanicNoteVi:
      "Điểm đảo chiều ATK vs Tinh Thông nổi tiếng của bản Funtap VN: BaseMastery 51.000 và DEF 68.400 khiến +1.000 ATK tăng tổng DPS vượt trội +1.000 Tinh Thông. Ưu tiên kỹ năng hệ Gió khắc Nước (+20%).",
  },
  {
    id: "holy-beast-transcendent",
    slug: "holy-beast-transcendent",
    nameVi: "Thánh Thú Siêu Phàm",
    nameEn: "Transcendent Holy Beast",
    kind: "holy_beast",
    regionVi: "Xứ Rồng (Mùa 2) / Đỉnh Thánh Thú",
    recommendedLevel: 116,
    combatPower: 8_500_000,
    hp: 680_000_000,
    atk: 64500,
    def: 96000,
    spd: 34500,
    blockPct: 18.0,
    critResPct: 25.0,
    baseMastery: 110000,
    baseHarmony: 5500,
    elementBody: "dark",
    hitboxTiles: [5, 5],
    counterElement: "light",
    mechanicNoteVi:
      "BaseMastery cực đại 110.000 (gấp 10 lần chuẩn Lv 100): Tinh Thông bị pha loãng rất mạnh, bắt buộc dồn tối đa Tấn Công, Chí Mạng/ST Chí Mạng, Hòa Hợp khắc hệ và xuyên Thủ Nyxarchon.",
  },
  {
    id: "underworld-pavilion-nightmare",
    slug: "underworld-pavilion-nightmare",
    nameVi: "Gác Hoàng Tuyền Ác Mộng",
    nameEn: "Underworld Pavilion Nightmare",
    kind: "dungeon_boss",
    regionVi: "Aqualis Cuối Mùa 1 / Phó Bản Trang Bị",
    recommendedLevel: 100,
    combatPower: 2_250_000,
    hp: 145_000_000,
    atk: 38200,
    def: 39500,
    spd: 19600,
    blockPct: 22.0,
    critResPct: 15.0,
    baseMastery: 11000,
    baseHarmony: 5500,
    elementBody: "dark",
    hitboxTiles: [3, 3],
    counterElement: "light",
    mechanicNoteVi:
      "Boss chặn 22% và dồn sát thương phép diện rộng: DPS cần Chính Xác ≥ 22%, trong khi Kỵ Sĩ chỉ cần ≥ 64% Chặn trên bảng + Khiên Linh Quang Hồ (+36%) là đạt 100% Chặn thực chiến PvE.",
  },
  {
    id: "arena-pvp-equal",
    slug: "arena-pvp-equal",
    nameVi: "Đấu Trường PvP Đồng Cấp",
    nameEn: "Equal-Tier PvP Arena",
    kind: "pvp_benchmark",
    regionVi: "Đấu Trường Liên Server",
    recommendedLevel: 106,
    combatPower: 3_600_000,
    hp: 48_000_000,
    atk: 58000,
    def: 44000,
    spd: 28500,
    blockPct: 38.0,
    critResPct: 24.0,
    baseMastery: 11000,
    baseHarmony: 5500,
    elementBody: "physical",
    hitboxTiles: [1, 1],
    mechanicNoteVi:
      "Mục tiêu người chơi 1×1 có Chính Xác và Kháng Chí Mạng cao: chiêu AoE nhiều ô dễ trượt tia, ưu tiên kỹ năng khóa đơn mục tiêu, cướp lượt SPD và Kỵ Sĩ phải đẩy Chặn > 125% để bù trừ Chính Xác đối thủ.",
  },
];

export const DAMAGE_LAYERS: DamageLayer[] = [
  {
    layer: 1,
    title: "Tầng 1: Kiểm Tra Đỡ Đòn (Block Check)",
    subtitle: "Chính Xác vs Tỷ Lệ Chặn",
    mechanism:
      "Tỷ lệ bị chặn = Tỷ Lệ Chặn mục tiêu − Chính Xác của bạn. Hệ thống luôn xét Đỡ Đòn TRƯỚC Chí Mạng. Nếu bị chặn, sát thương giảm còn 50% và MẤT HOÀN TOÀN Chí Mạng.",
    rule: "Mọi hệ DPS bắt buộc giữ đủ Chính Xác (Accuracy) để không bị Boss chặn đòn. Kỵ Sĩ có Khiên Linh Quang Hồ / Vòng Bảo Hộ (+36% Chặn trong trận) nên 64% Chặn bảng đã đạt 100% Chặn trước Boss PvE 0% Chính Xác (riêng PvP ép >120%).",
  },
  {
    layer: 2,
    title: "Tầng 2: Phương Trình ATK vs Tinh Thông & Chí Mạng",
    subtitle: "ATK²/(ATK+DEF) × (1 + Hòa Hợp/5.500 + Tinh Thông/BaseMastery)",
    mechanism:
      "Ở quái chuẩn Lv 100 & Griffin Bão Tố (BaseMastery = 11.000), Tinh Thông tăng sát thương cực mạnh. Nhưng ở Thánh Thú bậc cao (Flamoenix Anh Hùng III: 34.000, Orochi Anh Hùng III: 51.000, Siêu Phàm: 110.000), hiệu suất Tinh Thông giảm sâu trong khi Tấn Công (ATK) ăn hệ số bậc hai vượt DEF Boss.",
    rule: "Đi map & phó bản giữ dòng nền Tinh Thông; khi đua top Thánh Thú Anh Hùng III+ / Siêu Phàm hãy tráo sang Tấn Công, Chí Mạng và kỹ năng khắc hệ Cơ Thể (+20%).",
  },
  {
    layer: 3,
    title: "Tầng 3: Ô Lưới Boss Lớn & 20 Ô Trưng Bày Cổ Vật",
    subtitle: "Multi-hit Hitbox (4×4, 5×5) & 5 Hệ × 4 Ô Trưng Bày (+20%)",
    mechanism:
      "Với Boss lớn 4×4 hoặc 5×5 (như Orochi), kỹ năng đa ô (Sấm Sét Thần / Divine Wrath, Thuật Rồng Nước) kích hoạt multi-hit trên cùng một mục tiêu. Tủ Cổ Vật gồm 5 hệ × 4 ô = 20 ô Trưng Bày cộng thêm +20% chỉ số (mọi Cổ Vật sở hữu còn lại vẫn cộng 100% thụ động; thức tỉnh 6★ nhân 4,0× dòng chính và 2,0× Hòa Hợp).",
    rule: "Ưu tiên lấp 20 ô Trưng Bày bằng các Cổ Vật bậc sao/chỉ số cao nhất và dồn thức tỉnh 6★ cho Cổ Vật hệ chính của nghề.",
  },
  {
    layer: 4,
    title: "Tầng 4: Bậc Ngọc 1,5x & Tẩy / Kế Thừa Micaela",
    subtitle: "8 Loại Ngọc R1–R15 (+1/+130/+160/+190) & Chuyển Dòng",
    mechanism:
      "Mỗi bậc Ngọc từ R1–R15 tăng sức mạnh xấp xỉ 1,5 lần bậc trước (ô khảm mở ở cường hóa +1, +130, +160, +190). Ở R12, Đá Hắc Diệu (+301,5% Công, +1,2% BUFF ST) nhỉnh hơn Hồng Ngọc (+307,5% Công) khi cùng bậc. Tẩy dòng tốn 100 / 300 / 1.200 / 3.200 Đá; kế thừa Mùa 2 tốn 300 / 1.200 / 3.200 / 8.000 Đá.",
    rule: "1 viên Hồng Ngọc cao hơn 1 bậc LUÔN vượt trội Đá Hắc Diệu thấp bậc. Luôn mồi bảo hiểm bằng Ngọc thường cùng bậc tại Lò Cao trước khi ép Ngọc hiếm 7,5%.",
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
    advice: "Toàn bộ ngân sách chỉ số còn lại dồn tối đa cho Tinh Thông / Tấn Công & Chí Mạng.",
  },
  {
    range: "2,0x SPD Boss",
    label: "Mốc đột phá 1",
    impact: "Nhận thêm ~+17% lượt hành động.",
    advice: "Chỉ hướng tới nếu KHÔNG phải đánh đổi Tinh Thông hay Chí Mạng.",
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
    impact: "Cấp tới 176 vé triệu hồi Ảo Thú — con đường tiết kiệm nhất tích đủ 120 mảnh ghép tổng hợp UR Nyxarchon (-30% Thủ Boss).",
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
    impact: "Mang lại Cổ Vật SSR/UR, vật phẩm tăng tốc EXP, chìa mở map và nhiều nguyên liệu bồi dưỡng.",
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
  "Ưu Đãi Hằng Ngày (18 CNY/ngày): Dù mua 10 ngày cho Cổ Vật UR, Chiến Lệnh Tuần Lễ vẫn thực dụng hơn nhiều ở giai đoạn đầu.",
  "Ngân sách lớn có thể bổ sung Cổ Vật Sổ Tay Anh Hùng (ROI 70/100) giúp tăng EXP và +20% thưởng Trưng Bày Cổ Vật.",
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
    detail: "Nhận qua mốc hảo cảm Đồng Hành (Lv 40/60), rơi từ Thánh Thú / Boss và mua bằng tiền tệ in-game trên Nhà Đấu Giá.",
  },
];
