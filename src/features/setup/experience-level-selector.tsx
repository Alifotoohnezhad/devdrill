"use client";

import { Check, Sparkles } from "lucide-react";
import { SENIORITY_META, SENIORITY_ORDER } from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SeniorityLevel } from "@/types";
import { cn } from "@/lib/utils";

interface ExperienceLevelSelectorProps {
  value: SeniorityLevel;
  onChange: (level: SeniorityLevel) => void;
}

/**
 * Clean, minimal 8-tier experience level selector (no noisy badges or signal bars).
 */
export function ExperienceLevelSelector({
  value,
  onChange,
}: ExperienceLevelSelectorProps) {
  const { locale, dict } = useApp();
  const activeMeta = SENIORITY_META[value];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{dict.setup.step3}</CardTitle>
        <CardDescription>{dict.setup.stepLevelDesc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          role="radiogroup"
          aria-label={dict.setup.step3}
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {SENIORITY_ORDER.map((level) => {
            const active = value === level;
            return (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChange(level)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-start text-xs font-bold transition-all",
                  active
                    ? "border-brand bg-brand-soft/75 text-brand-soft-foreground shadow-xs"
                    : "border-border-subtle bg-canvas text-foreground hover:border-border-strong",
                )}
              >
                <span className="truncate">
                  {SENIORITY_META[level].shortLabel[locale]}
                </span>
                {active ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-xs">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
          <p className="leading-relaxed text-muted">
            <span className="font-bold text-foreground">
              {dict.setup.levelFocusLead}
            </span>{" "}
            {activeMeta.criteria[locale]}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
