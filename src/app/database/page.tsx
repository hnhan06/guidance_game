import { Suspense } from "react";
import { EncyclopediaExplorer } from "@/frontend/components/database/EncyclopediaExplorer";

export const metadata = {
  title: "Bách Khoa Toàn Thư Sword x Staff (879+ Mục) | Wiki VN",
  description:
    "Tra cứu toàn bộ 342 Kỹ năng, 261 Cổ vật, 108 Quái & Thánh Thú, 97 Món ăn, 32 Đồng hành, 18 Fantomon, 8 Ngọc R1–R15 và Giftcode Funtap VN.",
};

export default function DatabasePage() {
  return (
    <Suspense
      fallback={
        <div className="sxs-card p-6 text-sm text-[var(--text-muted)]">
          Đang tải Bách khoa Sword x Staff...
        </div>
      }
    >
      <EncyclopediaExplorer />
    </Suspense>
  );
}
