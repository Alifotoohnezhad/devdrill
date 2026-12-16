"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { MARKETING_NAV_LINKS } from "@/config/navigation";
import { useApp } from "@/components/providers/app-providers";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeLangSwitcher } from "@/components/shared/theme-lang-switcher";
import { Button } from "@/components/ui/button";

export function MarketingNavbar({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const { dict } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <BrandLogo href="/" subtitle={dict.brandSub} />

        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {MARKETING_NAV_LINKS.map((link) => (
            <a
              key={link.key}
              href={link.href}
              className="text-sm font-medium text-muted transition-colors hover:text-foreground"
            >
              {dict.nav[link.key]}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <ThemeLangSwitcher />
          {isAuthenticated ? (
            <Link href="/dashboard">
              <Button size="sm">{dict.nav.dashboard}</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  {dict.nav.signIn}
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">{dict.nav.signUp}</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeLangSwitcher />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-foreground cursor-pointer"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="md:hidden border-t border-border-subtle bg-surface px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2">
            {MARKETING_NAV_LINKS.map((link) => (
              <a
                key={link.key}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-alt"
              >
                {dict.nav[link.key]}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-border-subtle pt-3">
            {isAuthenticated ? (
              <Link href="/dashboard" className="flex-1">
                <Button className="w-full" size="sm">
                  {dict.nav.dashboard}
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login" className="flex-1">
                  <Button variant="outline" className="w-full" size="sm">
                    {dict.nav.signIn}
                  </Button>
                </Link>
                <Link href="/register" className="flex-1">
                  <Button className="w-full" size="sm">
                    {dict.nav.signUp}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
