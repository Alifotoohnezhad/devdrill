import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import localFont from "next/font/local";
import { siteConfig } from "@/config/site";
import { getDirection } from "@/lib/i18n";
import { AppProviders } from "@/components/providers/app-providers";
import type { Locale, ThemeMode } from "@/types";
import "./globals.css";

const iranSans = localFont({
  variable: "--font-iransans",
  display: "swap",
  fallback: ["Tahoma", "sans-serif"],
  src: [
    {
      path: "../../public/font/iransans/IRANSansWeb_UltraLight.woff2",
      weight: "200",
      style: "normal",
    },
    {
      path: "../../public/font/iransans/IRANSansWeb_Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/font/iransans/IRANSansWeb.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/font/iransans/IRANSansWeb_Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/font/iransans/IRANSansWeb_Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/font/iransans/IRANSansWeb_Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
});

const appBaseUrl =
  process.env.NEXT_PUBLIC_APP_URL &&
  process.env.NEXT_PUBLIC_APP_URL.startsWith("http")
    ? process.env.NEXT_PUBLIC_APP_URL
    : "https://devdrill-one.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    type: "website",
    url: appBaseUrl,
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [
      {
        url: "/images/showcase/social-preview.png",
        width: 1280,
        height: 640,
        alt: "DevDrill — AI Technical Interview & Seniority Assessment Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: ["/images/showcase/social-preview.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get("devdrill_locale")?.value;
  const rawTheme = cookieStore.get("devdrill_theme")?.value;

  const initialLocale: Locale = rawLocale === "fa" ? "fa" : "en";
  const initialTheme: ThemeMode = rawTheme === "light" ? "light" : "dark";
  const dir = getDirection(initialLocale);

  return (
    <html
      lang={initialLocale}
      dir={dir}
      data-theme={initialTheme}
      suppressHydrationWarning
      className={`${iranSans.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-canvas text-foreground"
      >
        <AppProviders
          initialLocale={initialLocale}
          initialTheme={initialTheme}
        >
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
