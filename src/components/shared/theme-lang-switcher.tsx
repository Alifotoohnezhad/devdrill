"use client";

import { Globe, Moon, Sun } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

export function ThemeLangSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, theme, setTheme } = useApp();

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <button
        type="button"
        onClick={() => setLocale(locale === "en" ? "fa" : "en")}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-brand/50 hover:bg-surface-alt cursor-pointer"
        aria-label={locale === "en" ? "Switch to Persian" : "تغییر به انگلیسی"}
      >
        <Globe className="h-3.5 w-3.5 text-brand" />
        <span>{locale === "en" ? "FN" : "EN"}</span>
      </button>

      <button
        type="button"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface text-foreground transition-colors hover:border-brand/50 hover:bg-surface-alt cursor-pointer"
        aria-label={
          theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        }
      >
        {theme === "dark" ? (
          <Sun className="h-4 w-4 text-amber-400" />
        ) : (
          <Moon className="h-4 w-4 text-slate-600" />
        )}
      </button>
    </div>
  );
}
