"use client";

import Link from "next/link";
import { MARKETING_NAV_LINKS } from "@/config/navigation";
import { ENGINEERING_DOMAINS } from "@/config/domains";
import { useApp } from "@/components/providers/app-providers";
import { BrandLogo } from "@/components/shared/brand-logo";

const POPULAR_DOMAIN_IDS = ["frontend", "backend", "fullstack", "aiml", "devops"] as const;

export function MarketingFooter({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const { locale, dict } = useApp();

  const popularDomains = POPULAR_DOMAIN_IDS.map((id) =>
    ENGINEERING_DOMAINS.find((d) => d.id === id),
  ).filter((d): d is NonNullable<typeof d> => Boolean(d));

  return (
    <footer className="relative border-t border-border-subtle bg-sidebar/90">
      {/* Subtle emerald top highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Summary */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-5">
            <BrandLogo href="/" subtitle={dict.brandSub} />
            <p className="max-w-sm text-xs leading-relaxed text-muted">
              {dict.landing.footerTagline}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {dict.landing.footerBadges.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center rounded-lg border border-border-subtle bg-surface/80 px-2.5 py-1 text-[11px] font-medium text-secondary"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Product Navigation */}
          <div className="space-y-3.5 lg:col-span-2">
            <h3 className="text-xs font-bold tracking-wide text-foreground">
              {dict.landing.footerColumns.product}
            </h3>
            <ul className="space-y-2.5 text-xs text-muted">
              {MARKETING_NAV_LINKS.map((link) => (
                <li key={link.key}>
                  <a
                    href={link.href}
                    className="transition-colors hover:text-brand"
                  >
                    {dict.nav[link.key]}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Popular Engineering Fields */}
          <div className="space-y-3.5 lg:col-span-3">
            <h3 className="text-xs font-bold tracking-wide text-foreground">
              {dict.landing.footerColumns.tracks}
            </h3>
            <ul className="space-y-2.5 text-xs text-muted">
              {popularDomains.map((domain) => (
                <li key={domain.id}>
                  <Link
                    href={`/setup?domain=${domain.id}`}
                    className="transition-colors hover:text-brand"
                  >
                    {domain.name[locale]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Workspace & Account */}
          <div className="space-y-3.5 lg:col-span-2">
            <h3 className="text-xs font-bold tracking-wide text-foreground">
              {dict.landing.footerColumns.workspace}
            </h3>
            <ul className="space-y-2.5 text-xs text-muted">
              <li>
                <Link
                  href="/dashboard"
                  className="transition-colors hover:text-brand"
                >
                  {dict.landing.footerLinks.dashboard}
                </Link>
              </li>
              <li>
                <Link
                  href="/reports"
                  className="transition-colors hover:text-brand"
                >
                  {dict.landing.footerLinks.reports}
                </Link>
              </li>
              <li>
                <Link
                  href="/settings"
                  className="transition-colors hover:text-brand"
                >
                  {dict.landing.footerLinks.settings}
                </Link>
              </li>
              {!isAuthenticated ? (
                <li>
                  <Link
                    href="/login"
                    className="font-medium text-brand transition-colors hover:text-brand-hover"
                  >
                    {dict.landing.footerLinks.signIn}
                  </Link>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Privacy Bar */}
        <div className="mt-10 flex flex-col gap-2.5 border-t border-border-subtle pt-6 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="shrink-0">
            © 2026 DevDrill. {dict.landing.footerRights}
          </p>
          <p className="max-w-xl leading-relaxed sm:text-end">
            {dict.common.privacyNotice}
          </p>
        </div>
      </div>
    </footer>
  );
}
