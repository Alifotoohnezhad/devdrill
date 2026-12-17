"use client";

import type { ReactNode } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeLangSwitcher } from "@/components/shared/theme-lang-switcher";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function AuthFrame({ children }: { children: ReactNode }) {
  const { dict } = useApp();

  return (
    <div className="min-h-screen bg-canvas text-foreground flex flex-col">
      <header className="flex items-center justify-between px-4 py-4 sm:px-8">
        <BrandLogo href="/" subtitle={dict.brandSub} />
        <ThemeLangSwitcher />
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-10 px-4 py-6 sm:px-8 lg:grid-cols-12">
        {/* Form Slot */}
        <div className="lg:col-span-6">{children}</div>

        {/* Clean, Professional Value Panel (No fake personal scores or internal details) */}
        <div className="hidden lg:block lg:col-span-6 space-y-6">
          <Badge variant="emerald" className="py-1 px-3">
            <Sparkles className="h-3.5 w-3.5" />
            {dict.auth.sideBadge}
          </Badge>

          <h2 className="text-3xl font-extrabold tracking-tight leading-tight text-foreground">
            {dict.auth.sideHeadline}
          </h2>

          <p className="text-sm leading-relaxed text-muted">
            {dict.auth.sideSub}
          </p>

          <ul className="space-y-3.5 pt-2">
            {dict.auth.sideBullets.map((bullet) => (
              <li
                key={bullet}
                className="flex items-start gap-2.5 text-sm text-secondary"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <AuthFrame>
      <Card className="p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-xs leading-relaxed text-muted sm:text-sm">
            {subtitle}
          </p>
        </div>
        <div className="mt-6">{children}</div>
      </Card>
    </AuthFrame>
  );
}
