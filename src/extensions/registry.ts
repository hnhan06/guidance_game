export interface ExtensionMeta {
  id: string;
  nameVi: string;
  description: string;
  tabKey: "power-audit" | "thresholds" | "daily" | "calculators";
}

export const EXTENSION_REGISTRY: ExtensionMeta[] = [
  {
    id: "power-audit",
    nameVi: "Kiểm Tra Sức Mạnh & Cố Vấn AI",
    description: "Phân tích LC thực vs LC ảo, lộ trình đi map/cày đồ, lịch Gacha & phán quyết đồ thừa (Dùng hay Để dành) bằng Rule Engine & ML nội bộ.",
    tabKey: "power-audit",
  },
  {
    id: "account-checker",
    nameVi: "Tự Kiểm Tra 6 Ngưỡng T2 → T3",
    description: "Chấm điểm nhanh 6 ngưỡng sống còn trước khi chuyển chức T3 tại Aqualis IX.",
    tabKey: "thresholds",
  },
  {
    id: "daily-checklist",
    nameVi: "Checklist Ngày & EXP Giường 36h",
    description: "Theo dõi 6 đầu việc bắt buộc hằng ngày (tự reset theo ngày) và cảnh báo trần 36 giờ EXP Giường.",
    tabKey: "daily",
  },
  {
    id: "spd-treasure-calculators",
    nameVi: "Máy Tính SPD/CT & Tích Trữ Bí Bảo",
    description: "Tính tỷ lệ SPD so với Boss (mốc CT/50 hiệp) và tiến độ tích 3.240 Năng Lượng Aurodrasil.",
    tabKey: "calculators",
  },
];

export * from "./power-audit";
export * from "./account-checker";
export * from "./spd-calculator";
export * from "./treasure-tracker";
export * from "./ml-power-optimizer";
export * from "./outlier-gate";
export * from "./primostar-calculator";
export * from "./share-codec";
