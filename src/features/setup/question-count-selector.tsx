"use client";

import { Clock, Lock } from "lucide-react";
import {
  ALLOWED_QUESTION_COUNTS,
  MAX_GUEST_QUESTION_COUNT,
  estimateInterviewMinutes,
} from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatLocalizedNumber } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface QuestionCountSelectorProps {
  value: number | null;
  isGuestDemo: boolean;
  onChange: (count: number) => void;
}

/**
 * Minimal, clean Question Count selector:
 * - Starts unselected (null) so the user explicitly chooses the count
 * - Only shows the estimated time dynamically in the header badge once selected
 * - Clean number boxes without redundant labels or per-box duration clutter
 */
export function QuestionCountSelector({
  value,
  isGuestDemo,
  onChange,
}: QuestionCountSelectorProps) {
  const { locale, dict } = useApp();
  const estMinutes = value !== null ? estimateInterviewMinutes(value) : null;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <CardTitle>{dict.setup.stepQuestionsTitle}</CardTitle>
          <CardDescription>
            {isGuestDemo
              ? dict.setup.guestQuestionHint
              : dict.setup.questionCountHint}
          </CardDescription>
        </div>
        {estMinutes !== null ? (
          <Badge
            variant="emerald"
            className="gap-1.5 py-1 px-3"
            data-testid="question-count-badge"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {dict.setup.estimatedDuration} ~
              {formatLocalizedNumber(estMinutes, locale)}{" "}
              {dict.setup.minutesUnit}
            </span>
          </Badge>
        ) : (
          <Badge variant="warn" data-testid="question-count-required-badge">
            {dict.common.required}
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        <div
          role="radiogroup"
          aria-label={dict.setup.questionCountLabel}
          aria-required="true"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {ALLOWED_QUESTION_COUNTS.map((count) => {
            const locked = isGuestDemo && count > MAX_GUEST_QUESTION_COUNT;
            const active = value === count;
            return (
              <button
                key={count}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={locked}
                onClick={() => onChange(count)}
                className={cn(
                  "flex h-12 items-center justify-center gap-1.5 rounded-xl border text-sm font-extrabold tabular-nums transition-all",
                  locked
                    ? "cursor-not-allowed border-border-subtle bg-surface-alt/50 text-muted/50"
                    : active
                      ? "cursor-pointer border-brand bg-brand-soft/80 text-brand-soft-foreground shadow-xs"
                      : "cursor-pointer border-border-subtle bg-canvas text-foreground hover:border-border-strong",
                )}
              >
                <span>{formatLocalizedNumber(count, locale)}</span>
                <span className="text-xs font-semibold opacity-80">
                  {dict.setup.questionsShortUnit}
                </span>
                {locked ? <Lock className="h-3.5 w-3.5" /> : null}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-muted">{dict.setup.languageAutoHint}</p>
      </CardContent>
    </Card>
  );
}
