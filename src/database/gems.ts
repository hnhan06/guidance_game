import type { GemFurnaceRate, GemGuideItem, GemRankValue } from "./types";

export const GEM_SOCKET_UNLOCK_LEVELS = [1, 130, 160, 190] as const;

function buildGemRanks(
  r12Primary: number,
  r12Secondary?: number
): GemRankValue[] {
  const factor = 1.5;
  const ranks: GemRankValue[] = [];
  for (let rank = 1; rank <= 15; rank++) {
    const scale = Math.pow(factor, rank - 12);
    const primaryValuePct = Number((r12Primary * scale).toFixed(2));
    if (r12Secondary !== undefined) {
      const secondaryScale = 1 + (rank - 1) * 0.1;
      const r12Base = r12Secondary / (1 + 11 * 0.1);
      const secondaryValuePct = Number((r12Base * secondaryScale).toFixed(2));
      ranks.push({ rank, primaryValuePct, secondaryValuePct });
    } else {
      ranks.push({ rank, primaryValuePct });
    }
  }
  return ranks;
}

export const GEM_FURNACE_RATES: GemFurnaceRate[] = [
  { targetRank: 2, baseSuccessPct: 100, pityGainPerFailPct: 0, noteVi: "Ghép 100% thành công tại Bếp Lò." },
  { targetRank: 3, baseSuccessPct: 100, pityGainPerFailPct: 0, noteVi: "Ghép 100% thành công tại Bếp Lò." },
  { targetRank: 4, baseSuccessPct: 85, pityGainPerFailPct: 25, noteVi: "Tỷ lệ cao, chưa cần mồi bảo hiểm." },
  { targetRank: 5, baseSuccessPct: 70, pityGainPerFailPct: 20, noteVi: "Bắt đầu có xác suất xịt nhẹ." },
  { targetRank: 6, baseSuccessPct: 55, pityGainPerFailPct: 18, noteVi: "Có thể dùng Thạch Anh Vàng dư để kích nhẹ thanh chúc phúc." },
  { targetRank: 7, baseSuccessPct: 45, pityGainPerFailPct: 15, noteVi: "Bắt đầu áp dụng tích chúc phúc (Pity) cho Ngọc hiếm." },
  { targetRank: 8, baseSuccessPct: 35, pityGainPerFailPct: 12, noteVi: "Đập Ngọc thường rẻ cùng bậc làm mồi trước khi đập Ngọc kép." },
  { targetRank: 9, baseSuccessPct: 28, pityGainPerFailPct: 10, noteVi: "Giữ thanh bảo hiểm ≥ 80% cho Đá Hắc Diệu / Thạch Anh Tím." },
  { targetRank: 10, baseSuccessPct: 22, pityGainPerFailPct: 8, noteVi: "Lò Cao Aqualis: bắt buộc mồi bảo hiểm bằng Ngọc Lam / Thạch Anh Vàng." },
  { targetRank: 11, baseSuccessPct: 18, pityGainPerFailPct: 7, noteVi: "Chạm ngưỡng sát 100% bảo hiểm mới đặt Hồng Ngọc / Đá Hắc Diệu vào." },
  { targetRank: 12, baseSuccessPct: 14, pityGainPerFailPct: 6, noteVi: "Mốc T12 cuối Mùa 1: Đá Hắc Diệu (+301,5% Công, +1,2% BUFF ST) nhỉnh hơn Hồng Ngọc (+307,5% Công)." },
  { targetRank: 13, baseSuccessPct: 10, pityGainPerFailPct: 5, noteVi: "Mùa 2 Xứ Rồng: ưu tiên giữ bậc cao hơn 1 cấp thay vì cố ép Ngọc kép thấp bậc." },
  { targetRank: 14, baseSuccessPct: 8, pityGainPerFailPct: 4, noteVi: "Tuyệt đối không đập chay không bảo hiểm ở Lò Cao bậc 14." },
  { targetRank: 15, baseSuccessPct: 5, pityGainPerFailPct: 3.5, noteVi: "Đỉnh R15: 100% dùng thanh bảo hiểm đầy cho viên chủ lực." },
];

export const GEMS: GemGuideItem[] = [
  {
    id: "ruby",
    slug: "hong-ngoc",
    nameVi: "Hồng Ngọc",
    nameEn: "Ruby",
    aliases: ["hong ngoc", "ruby", "ngoc do", "ngoc cong"],
    category: "standard",
    dropWeightPct: 17.5,
    gameRarity: "SSR",
    element: "fire",
    primaryStatLabel: "Tấn Công %",
    ranks: buildGemRanks(307.5),
    recommendedClasses: ["sorcerer", "sage", "duelist"],
    pityTipVi:
      "Một viên Hồng Ngọc cao hơn 1 bậc luôn mạnh hơn ~1,5 lần Đá Hắc Diệu thấp bậc. Dùng Ngọc Lam/Thạch Anh Vàng tích bảo hiểm trước khi ép Hồng Ngọc R9+.",
    summaryVi:
      "Ngọc tấn công đơn dòng tiêu chuẩn (tỷ lệ rơi 17,5%), nguồn cung Tấn Công % ổn định và dễ lên bậc cao nhất cho mọi hệ DPS.",
    verificationTag: "tested",
  },
  {
    id: "emerald",
    slug: "ngoc-luc-bao",
    nameVi: "Ngọc Lục Bảo",
    nameEn: "Emerald",
    aliases: ["ngoc luc bao", "emerald", "ngoc mau", "ngoc xanh la"],
    category: "standard",
    dropWeightPct: 17.5,
    gameRarity: "SSR",
    element: "wind",
    primaryStatLabel: "HP %",
    ranks: buildGemRanks(307.5),
    recommendedClasses: ["knight", "sage"],
    pityTipVi:
      "Giữ đủ bậc cho Kỵ Sĩ và Hiền Triết Hồi Máu; với DPS thuần có thể dùng viên dư bậc cao để mồi thanh bảo hiểm Lò Cao.",
    summaryVi:
      "Ngọc tăng HP % tiêu chuẩn (tỷ lệ rơi 17,5%), gia cố lượng máu nền và độ dày khiên cho tuyến trước hoặc Healer.",
    verificationTag: "tested",
  },
  {
    id: "sapphire",
    slug: "ngoc-lam",
    nameVi: "Ngọc Lam",
    nameEn: "Sapphire",
    aliases: ["ngoc lam", "sapphire", "ngoc thu", "ngoc xanh duong"],
    category: "standard",
    dropWeightPct: 17.5,
    gameRarity: "SSR",
    element: "water",
    primaryStatLabel: "Phòng Thủ %",
    ranks: buildGemRanks(307.5),
    recommendedClasses: ["knight"],
    pityTipVi:
      "Nguyên liệu mồi bảo hiểm (Pity Building) kinh tế nhất cho các nhánh DPS trước khi chốt đập Hồng Ngọc hoặc Đá Hắc Diệu cùng bậc.",
    summaryVi:
      "Ngọc tăng Phòng Thủ % tiêu chuẩn (tỷ lệ rơi 17,5%), hữu ích cho Kỵ Sĩ phản đòn và là phôi tích bảo hiểm chủ lực của DPS.",
    verificationTag: "tested",
  },
  {
    id: "citrine",
    slug: "thach-anh-vang",
    nameVi: "Thạch Anh Vàng",
    nameEn: "Citrine",
    aliases: ["thach anh vang", "citrine", "ngoc toc do", "ngoc vang"],
    category: "standard",
    dropWeightPct: 17.5,
    gameRarity: "SSR",
    element: "light",
    primaryStatLabel: "Tốc Độ %",
    ranks: buildGemRanks(246.0),
    recommendedClasses: ["sage", "duelist"],
    pityTipVi:
      "Tránh nhồi quá nhiều Thạch Anh Vàng gây Lực Chiến ảo khi SPD đã vượt 1,9x Boss; ưu tiên tận dụng phần dư để mồi Lò Cao.",
    summaryVi:
      "Ngọc tăng Tốc Độ % tiêu chuẩn (tỷ lệ rơi 17,5%), chỉ lắp vừa đủ ngưỡng cướp lượt PvP hoặc mốc 1,1x–1,9x SPD Boss.",
    verificationTag: "tested",
  },
  {
    id: "obsidian",
    slug: "da-hac-dieu",
    nameVi: "Đá Hắc Diệu",
    nameEn: "Obsidian",
    aliases: ["da hac dieu", "da hac dien", "obsidian", "ngoc den", "ngoc kep cong"],
    category: "rare_dual",
    dropWeightPct: 7.5,
    gameRarity: "UR",
    element: "dark",
    primaryStatLabel: "Tấn Công %",
    secondaryStatLabel: "BUFF ST %",
    ranks: buildGemRanks(301.5, 1.2),
    recommendedClasses: ["sorcerer", "sage", "duelist"],
    pityTipVi:
      "Tỷ lệ rơi chỉ 7,5% — TUYỆT ĐỐI chỉ đặt Đá Hắc Diệu vào Lò Cao khi thanh bảo hiểm đã được mồi sát 100%.",
    summaryVi:
      "Ngọc hiếm hai dòng (7,5%) cộng đồng thời Tấn Công % và BUFF ST %; khi bằng bậc sẽ vượt Hồng Ngọc ở giai đoạn cuối game.",
    verificationTag: "tested",
  },
  {
    id: "amethyst",
    slug: "thach-anh-tim",
    nameVi: "Thạch Anh Tím",
    nameEn: "Amethyst",
    aliases: ["thach anh tim", "amethyst", "ngoc tim", "ngoc chi mang"],
    category: "rare_dual",
    dropWeightPct: 7.5,
    gameRarity: "UR",
    element: "dark",
    primaryStatLabel: "Tấn Công %",
    secondaryStatLabel: "Tỷ Lệ Chí Mạng %",
    ranks: buildGemRanks(298.0, 1.5),
    recommendedClasses: ["duelist", "sorcerer", "sage"],
    pityTipVi:
      "Bảo vật cho Đấu Sĩ và Pháp Sư thiếu ngưỡng Chí Mạng trước Boss Kháng Chí Mạng cao; luôn bảo vệ bằng mẹo mồi bảo hiểm 100%.",
    summaryVi:
      "Ngọc hiếm hai dòng (7,5%) kết hợp Tấn Công % và Tỷ Lệ Chí Mạng %, cực mạnh để bù Chí Mạng thực chiến ở Xứ Rồng.",
    verificationTag: "data_matched",
  },
  {
    id: "moonstone",
    slug: "da-mat-trang",
    nameVi: "Đá Mặt Trăng",
    nameEn: "Moonstone",
    aliases: ["da mat trang", "moonstone", "ngoc chan", "ngoc ky si"],
    category: "rare_dual",
    dropWeightPct: 7.5,
    gameRarity: "UR",
    element: "water",
    primaryStatLabel: "Phòng Thủ %",
    secondaryStatLabel: "Tỷ Lệ Chặn %",
    ranks: buildGemRanks(298.0, 1.6),
    recommendedClasses: ["knight"],
    pityTipVi:
      "Viên ngọc trấn phái của Kỵ Sĩ Vệ Binh giúp chạm ngưỡng 64% Chặn bảng (100% PvE) và >125% Chặn PvP; ưu tiên bảo hiểm tối đa cho Kỵ Sĩ.",
    summaryVi:
      "Ngọc hiếm hai dòng (7,5%) tăng Phòng Thủ % kèm Tỷ Lệ Chặn %, lựa chọn tối thượng cho Kỵ Sĩ ở Gác Hoàng Tuyền & PvP.",
    verificationTag: "tested",
  },
  {
    id: "amber",
    slug: "ho-phach",
    nameVi: "Hổ Phách",
    nameEn: "Amber",
    aliases: ["ho phach", "amber", "ngoc khang st", "ngoc sinh ton"],
    category: "rare_dual",
    dropWeightPct: 7.5,
    gameRarity: "UR",
    element: "light",
    primaryStatLabel: "HP %",
    secondaryStatLabel: "Kháng ST %",
    ranks: buildGemRanks(298.0, 1.2),
    recommendedClasses: ["knight", "sage", "duelist"],
    pityTipVi:
      "Rất giá trị ở ô cường hóa +130/+160/+190 khi leo phó bản Ác Mộng / Thánh Thú Siêu Phàm để chống chết sốc.",
    summaryVi:
      "Ngọc hiếm hai dòng (7,5%) cộng HP % và Kháng ST %, lá chắn sinh tồn quan trọng cho tuyến đầu và đấu trường Mùa 2.",
    verificationTag: "data_matched",
  },
];
