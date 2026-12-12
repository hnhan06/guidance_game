import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { ThemeProvider } from "@/frontend/components/ui/ThemeProvider";

export const metadata: Metadata = {
  title: "Sword x Staff Wiki & Cố Vấn AI (T1–T4)",
  description:
    "Cẩm nang tra cứu toàn diện Sword x Staff (Funtap VN & Quốc tế): Lộ trình T1–T4, Nghề & Build Combo kỳ cựu, Ảo Thú, Cổ Vật, 4 tầng sát thương thực, ROI gói nạp & Kiểm tra Sức Mạnh AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" data-theme="default" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
