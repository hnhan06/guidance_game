import type {
  AstralPactMilestone,
  PrimostarUpgradeCurves,
  StaminaYieldRates,
} from "./types";

export const SEASON_STAR_COSTS = {
  S1: 100,
  S2: 27,
} as const;

export const ASTRAL_PACT_MILESTONES: AstralPactMilestone[] = [
  {
    stars: 88,
    tierLabelVi: "Mốc Cơ Bản F2P (88 Sao Nguyên Thủy)",
    recommendedSpendTier: "f2p",
    rewardSummaryVi:
      "Mở trọn thưởng nền Khế Ước Tinh Không Mùa 1, khung danh hiệu cơ bản và gói tài nguyên khởi động Mùa 2 Xứ Rồng.",
    s1StopAdviceVi:
      "F2P chạm đúng 88 sao ở Mùa 1 là DỪNG nâng vượt mốc để tích Đá Thô, Cát Thời Gian và Tinh Hoa Chiến Trận sang Mùa 2 (27 điểm/sao thay vì 100 điểm/sao).",
  },
  {
    stars: 104,
    tierLabelVi: "Mốc Chuẩn Cày Chay Tối Ưu / Thẻ Tháng (104 Sao)",
    recommendedSpendTier: "light",
    rewardSummaryVi:
      "Nhận thêm Rương Cổ Vật / Mảnh Kỹ Năng bậc cao và cộng hưởng thuộc tính khởi đầu Mùa 2 tối ưu nhất trên mỗi đơn vị tài nguyên.",
    s1StopAdviceVi:
      "Điểm dừng kinh tế nhất cho đa số tài khoản Thẻ Tháng ở cuối Mùa 1: nếu không chắc chắn chạm 128 sao trước ngày 47, tuyệt đối găm toàn bộ nguyên liệu ở mốc 104.",
  },
  {
    stars: 128,
    tierLabelVi: "Mốc Trung Cấp Chiến Lệnh (128 Sao)",
    recommendedSpendTier: "mid",
    rewardSummaryVi:
      "Mở thưởng Tinh Thể Ảo Thú, Rương Chọn Cổ Vật khu vực và lợi thế lớn khi bước vào Loong Haven Cấp 106.",
    s1StopAdviceVi:
      "Chỉ đẩy lên 128 sao ở Mùa 1 nếu lượng Cát Thời Gian & Đá Thô tích sẵn đủ chạm tròn 128; mọi sao lẻ từ 129–175 ở Mùa 1 đều lỗ ~3,7 lần so với chờ Mùa 2.",
  },
  {
    stars: 176,
    tierLabelVi: "Mốc Cao Cấp Top Server (176 Sao)",
    recommendedSpendTier: "whale",
    rewardSummaryVi:
      "Mở khóa phần thưởng danh vọng cao cấp, phôi thức tỉnh Cổ Vật và lượng lớn Vé Triệu Hồi Mùa 2.",
    s1StopAdviceVi:
      "Dành cho nhóm nạp sâu đã mua full thang Bí Cảnh; dừng ngay tại 176 nếu chưa nhắm thẳng mốc trần 200 sao.",
  },
  {
    stars: 200,
    tierLabelVi: "Mốc Trần Hoàn Mỹ (200 Sao Nguyên Thủy)",
    recommendedSpendTier: "whale",
    rewardSummaryVi:
      "Chạm trần thưởng Khế Ước Tinh Không toàn mùa, nhận ngoại trang/danh hiệu độc quyền và tối đa đặc quyền kế thừa.",
    s1StopAdviceVi:
      "Sau khi chạm 200 sao, khóa hoàn toàn việc xả thêm nguyên liệu nâng cấp lẻ để dồn 100% sang trang bị & cổ vật Mùa 2.",
  },
];

export const PRIMOSTAR_UPGRADE_CURVES: PrimostarUpgradeCurves = {
  gear: [
    {
      fromLevel: 1,
      toLevel: 60,
      pointsPerLevel: 12,
      primaryMaterialVi: "Đá Thô & Rolla",
      materialCostPerLevel: 180,
    },
    {
      fromLevel: 61,
      toLevel: 100,
      pointsPerLevel: 20,
      primaryMaterialVi: "Đá Thô & Đá Tinh Luyện",
      materialCostPerLevel: 420,
    },
    {
      fromLevel: 101,
      toLevel: 130,
      pointsPerLevel: 32,
      primaryMaterialVi: "Đá Thô, Đá Tinh Luyện & Rolla",
      materialCostPerLevel: 850,
    },
    {
      fromLevel: 131,
      toLevel: 190,
      pointsPerLevel: 48,
      primaryMaterialVi: "Đá Tinh Luyện Bậc Cao & Đá Thô",
      materialCostPerLevel: 1650,
    },
  ],
  skill: [
    {
      fromLevel: 1,
      toLevel: 40,
      pointsPerLevel: 15,
      primaryMaterialVi: "Tinh Hoa Chiến Trận",
      materialCostPerLevel: 150,
    },
    {
      fromLevel: 41,
      toLevel: 80,
      pointsPerLevel: 25,
      primaryMaterialVi: "Tinh Hoa Chiến Trận & Rolla",
      materialCostPerLevel: 380,
    },
    {
      fromLevel: 81,
      toLevel: 120,
      pointsPerLevel: 40,
      primaryMaterialVi: "Tinh Hoa Chiến Trận Cao Cấp",
      materialCostPerLevel: 920,
    },
  ],
  relic: [
    {
      fromLevel: 1,
      toLevel: 30,
      pointsPerLevel: 18,
      primaryMaterialVi: "Cát Thời Gian",
      materialCostPerLevel: 220,
    },
    {
      fromLevel: 31,
      toLevel: 60,
      pointsPerLevel: 30,
      primaryMaterialVi: "Cát Thời Gian",
      materialCostPerLevel: 540,
    },
    {
      fromLevel: 61,
      toLevel: 100,
      pointsPerLevel: 45,
      primaryMaterialVi: "Cát Thời Gian Tinh Khiết",
      materialCostPerLevel: 1180,
    },
  ],
};

export const STAMINA_YIELD_RATES: StaminaYieldRates = {
  timeSandPerStamina: 14.5,
  rawOrePerStamina: 18.0,
  refinedStonePerStamina: 1.8,
  noteVi:
    "Sản lượng trung bình mỗi điểm Thể Lực khi đào Cát Thời Gian (Cổ Vật) so với đào Quặng/Sắt (Trang bị) ở giai đoạn cuối Mùa 1 → đầu Mùa 2.",
};
