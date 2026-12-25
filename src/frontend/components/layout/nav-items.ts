export interface MainNavItem {
  href: string;
  label: string;
  mobileLabel: string;
  cta?: boolean;
}

export const MAIN_NAV_ITEMS: MainNavItem[] = [
  { href: "/", label: "Tổng quan", mobileLabel: "Tổng quan" },
  { href: "/classes", label: "Hệ phái", mobileLabel: "Hệ phái" },
  { href: "/database", label: "Bách khoa Wiki", mobileLabel: "Bách khoa" },
  { href: "/qa", label: "Hỏi Đáp AI", mobileLabel: "Hỏi Đáp" },
  { href: "/agent", label: "Tối Ưu Sức Mạnh ML", mobileLabel: "Tối Ưu ML", cta: true },
];
