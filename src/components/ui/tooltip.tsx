"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  content?: string | null;
  children: ReactNode;
  side?: "top" | "bottom";
  className?: string;
}

/**
 * Sleek, accessible DevDrill tooltip matching the Emerald & Slate design system.
 * Replaces jarring native browser `title` boxes for truncated Persian/English text.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  className,
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  if (!content || !content.trim()) {
    return <>{children}</>;
  }

  return (
    <span
      className={cn("relative inline-flex max-w-full min-w-0", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      aria-describedby={open ? tooltipId : undefined}
    >
      {children}
      {open ? (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            "pointer-events-none absolute start-1/2 z-50 w-max max-w-[280px] -translate-x-1/2 rtl:translate-x-1/2",
            "rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs font-medium leading-relaxed text-foreground shadow-xl ring-1 ring-black/15",
            "whitespace-normal break-words text-start",
            side === "top" ? "bottom-full mb-2" : "top-full mt-2",
          )}
        >
          {content}
          <span
            aria-hidden="true"
            className={cn(
              "absolute start-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-border-strong bg-surface rtl:translate-x-1/2",
              side === "top"
                ? "-bottom-1 border-e border-b"
                : "-top-1 border-s border-t",
            )}
          />
        </span>
      ) : null}
    </span>
  );
}
