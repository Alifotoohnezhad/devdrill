"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  LayoutDashboard,
  LogOut,
  Sparkles,
  User,
} from "lucide-react";
import { APP_NAV_ITEMS, MOBILE_NAV_ITEMS } from "@/config/navigation";
import { useApp } from "@/components/providers/app-providers";
import { BrandLogo } from "@/components/shared/brand-logo";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Tooltip } from "@/components/ui/tooltip";
import type { UserProfileDTO } from "@/types";
import { cn } from "@/lib/utils";

function NavIcon({
  name,
  className,
}: {
  name: "layout-dashboard" | "sparkles" | "bar-chart-3" | "user";
  className?: string;
}) {
  switch (name) {
    case "layout-dashboard":
      return <LayoutDashboard className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "bar-chart-3":
      return <BarChart3 className={className} />;
    case "user":
      return <User className={className} />;
  }
}

export function AppShell({
  children,
  initialUser,
  isGuest = false,
}: {
  children: ReactNode;
  initialUser: UserProfileDTO | null;
  isGuest?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { dict, user, setUser, toast } = useApp();

  useEffect(() => {
    if (initialUser) {
      setUser(initialUser);
    }
  }, [initialUser, setUser]);

  const activeUser = user ?? initialUser;
  const isLiveInterview = pathname.startsWith("/interview/");

  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      router.push("/login");
      router.refresh();
    } catch {
      toast({
        title: dict.errors.generic,
        variant: "error",
      });
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-foreground flex flex-col lg:flex-row">
      {/* Desktop 1440px+ Fixed Sidebar (264px) — matches Figma Design System */}
      <aside className="no-print hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:justify-between lg:sticky lg:top-0 lg:h-screen border-e border-border-subtle bg-sidebar p-5">
        <div className="space-y-7">
          <BrandLogo href="/dashboard" subtitle={dict.brandSub} />

          <nav aria-label="Main navigation" className="space-y-1.5">
            {APP_NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-brand-soft text-brand-soft-foreground font-semibold"
                      : "text-muted hover:bg-surface-alt hover:text-foreground",
                  )}
                >
                  <NavIcon
                    name={item.icon}
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-brand" : "text-muted",
                    )}
                  />
                  <span>{dict.nav[item.labelKey]}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Profile Card (links to /settings) + Logout Button */}
        <div className="space-y-3 border-t border-border-subtle pt-4">
          {activeUser ? (
            <div className="flex items-center gap-2">
              <Link
                href="/settings"
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border p-2.5 transition-colors",
                  pathname === "/settings"
                    ? "border-brand bg-brand-soft"
                    : "border-border-subtle bg-surface-alt hover:border-border-strong",
                )}
              >
                <UserAvatar
                  name={activeUser.name}
                  image={activeUser.image}
                  size={36}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-foreground">
                    {activeUser.name}
                  </p>
                  <p className="truncate text-[11px] text-muted">
                    {activeUser.email}
                  </p>
                </div>
              </Link>
              <Tooltip content={dict.nav.signOut}>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label={dict.nav.signOut}
                  className="flex h-12 w-10 shrink-0 items-center justify-center rounded-xl border border-danger-text/25 bg-danger-bg/60 text-danger-text transition-colors hover:bg-danger-bg cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </Tooltip>
            </div>
          ) : (
            <div className="rounded-xl border border-brand/30 bg-brand-soft/60 p-3 space-y-2">
              <p className="text-xs font-semibold text-brand-soft-foreground">
                {isGuest ? dict.common.guestMode : dict.nav.signIn}
              </p>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brand-foreground hover:bg-brand-hover transition-colors"
              >
                {dict.nav.signIn}
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Tablet (md..lg) Compact Header */}
      <header className="no-print hidden md:flex lg:hidden items-center justify-between gap-4 border-b border-border-subtle bg-sidebar px-5 py-3 sticky top-0 z-30">
        <BrandLogo href="/dashboard" compact />
        <nav className="flex items-center gap-1.5">
          {APP_NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                  isActive
                    ? "bg-brand-soft text-brand-soft-foreground"
                    : "text-muted hover:bg-surface-alt hover:text-foreground",
                )}
              >
                <NavIcon
                  name={item.icon}
                  className={cn("h-3.5 w-3.5", isActive ? "text-brand" : "text-muted")}
                />
                <span>{dict.nav[item.labelKey]}</span>
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          {activeUser ? (
            <>
              <Link href="/settings" aria-label={dict.nav.profile}>
                <UserAvatar
                  name={activeUser.name}
                  image={activeUser.image}
                  size={34}
                />
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={dict.nav.signOut}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-danger-text/25 bg-danger-bg/60 text-danger-text cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground"
            >
              {dict.nav.signIn}
            </Link>
          )}
        </div>
      </header>

      {/* Mobile (<md) Top Header */}
      {!isLiveInterview ? (
        <header className="no-print flex md:hidden items-center justify-between border-b border-border-subtle bg-sidebar px-4 py-3 sticky top-0 z-30">
          <BrandLogo href="/dashboard" compact />
          {activeUser ? (
            <Link href="/settings" aria-label={dict.nav.profile}>
              <UserAvatar
                name={activeUser.name}
                image={activeUser.image}
                size={32}
              />
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground"
            >
              {dict.nav.signIn}
            </Link>
          )}
        </header>
      ) : null}

      {/* Main Content Area */}
      <main
        className={cn(
          "flex-1 min-w-0",
          isLiveInterview
            ? "px-3 py-3 sm:px-6 sm:py-5"
            : "px-4 py-6 pb-24 md:px-7 md:py-7 md:pb-8 lg:px-10 lg:py-8",
        )}
      >
        <div className={cn("mx-auto w-full", isLiveInterview ? "max-w-7xl" : "max-w-6xl")}>
          {children}
        </div>
      </main>

      {/* Mobile (<md) Sticky Bottom Navigation (Hidden during live interviews) */}
      {!isLiveInterview ? (
        <nav
          aria-label="Mobile navigation"
          className="no-print fixed bottom-0 inset-x-0 z-30 flex md:hidden items-center justify-around border-t border-border-subtle bg-sidebar/95 backdrop-blur-md px-2 py-2"
        >
          {MOBILE_NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-semibold transition-colors",
                  isActive ? "text-brand" : "text-muted",
                )}
              >
                <NavIcon name={item.icon} className="h-5 w-5" />
                <span>{dict.nav[item.labelKey]}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
