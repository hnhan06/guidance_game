import type { Metadata } from "next";
import { Baloo_2, Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/frontend/components/layout/AppShell";
import { ThemeProvider } from "@/frontend/components/ui/ThemeProvider";

const baloo = Baloo_2({
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800"],
  variable: "--font-baloo",
  display: "swap",
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sword x Staff Wiki & Tối Ưu Sức Mạnh ML (T1–T4)",
  description:
    "Bách khoa Sword x Staff (Funtap VN): hơn 870 mục Kỹ năng, Cổ vật, Thánh Thú, Món ăn, Đồng hành, Fantomon, Hệ phái T1–T4 và công cụ Tối Ưu Sức Mạnh ML so sánh Boss & Top Server.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      data-theme="light"
      suppressHydrationWarning
      className={`${baloo.variable} ${beVietnam.variable} ${jetbrains.variable}`}
    >
      <body className="antialiased">
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
