export interface NavItem {
  key: "dashboard" | "setup" | "reports" | "settings";
  href: string;
  labelKey: "dashboard" | "newDrill" | "reports" | "profile";
  icon: "layout-dashboard" | "sparkles" | "bar-chart-3" | "user";
}

export const APP_NAV_ITEMS: readonly NavItem[] = [
  {
    key: "dashboard",
    href: "/dashboard",
    labelKey: "dashboard",
    icon: "layout-dashboard",
  },
  {
    key: "setup",
    href: "/setup",
    labelKey: "newDrill",
    icon: "sparkles",
  },
  {
    key: "reports",
    href: "/reports",
    labelKey: "reports",
    icon: "bar-chart-3",
  },
] as const;

export const MOBILE_NAV_ITEMS: readonly NavItem[] = [
  ...APP_NAV_ITEMS,
  {
    key: "settings",
    href: "/settings",
    labelKey: "profile",
    icon: "user",
  },
] as const;

export const MARKETING_NAV_LINKS = [
  { key: "features", href: "#features" },
  { key: "howItWorks", href: "#how-it-works" },
  { key: "domains", href: "#domains" },
  { key: "sampleReport", href: "#sample-report" },
] as const;
