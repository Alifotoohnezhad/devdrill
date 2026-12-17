import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { SENIORITY_META } from "@/constants";
import type { Locale, SeniorityLevel } from "@/types";

export type BadgeVariant = "emerald" | "neutral" | "warn" | "danger" | "info";

const variantStyles: Record<BadgeVariant, string> = {
  emerald:
    "bg-brand-soft text-brand-soft-foreground border-brand/30",
  neutral:
    "bg-surface-alt text-muted border-border-subtle",
  warn: "bg-warn-bg text-warn-text border-warn-text/30",
  danger: "bg-danger-bg text-danger-text border-danger-text/30",
  info: "bg-info-bg text-info-text border-info-text/30",
};

export function Badge({
  className,
  variant = "neutral",
  wrap = false,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  variant?: BadgeVariant;
  wrap?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full gap-1.5 border text-xs font-semibold",
        wrap
          ? "items-start rounded-xl px-3 py-1.5 text-start leading-relaxed whitespace-normal break-words"
          : "items-center rounded-full px-2.5 py-0.5 whitespace-nowrap",
        variantStyles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function SeniorityBadge({
  level,
  locale = "en",
  short = false,
  className,
}: {
  level: SeniorityLevel;
  locale?: Locale;
  short?: boolean;
  className?: string;
}) {
  const variant: BadgeVariant =
    level === "LEAD" ||
    level === "STAFF" ||
    level === "PRINCIPAL" ||
    level === "DISTINGUISHED"
      ? "warn"
      : level === "SENIOR" || level === "MID_LEVEL"
        ? "emerald"
        : "neutral";
  const label = short
    ? SENIORITY_META[level].shortLabel[locale]
    : SENIORITY_META[level].label[locale];
  return (
    <Badge variant={variant} className={className}>
      {label}
    </Badge>
  );
}
