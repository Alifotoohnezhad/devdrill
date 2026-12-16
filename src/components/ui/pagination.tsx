"use client";

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";
import { formatLocalizedNumber } from "@/lib/i18n";
import type { Locale } from "@/types";
import { cn } from "@/lib/utils";

type PageToken = number | "ellipsis-left" | "ellipsis-right";

export function buildPaginationTokens(
  currentPage: number,
  totalPages: number,
): PageToken[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];

  if (currentPage <= 3) {
    tokens.push(2, 3);
    if (currentPage === 3 && totalPages > 4) {
      tokens.push(4);
    }
    tokens.push("ellipsis-right", totalPages);
    return tokens;
  }

  if (currentPage >= totalPages - 2) {
    tokens.push("ellipsis-left");
    if (currentPage === totalPages - 2 && totalPages > 4) {
      tokens.push(totalPages - 3);
    }
    tokens.push(totalPages - 2, totalPages - 1, totalPages);
    return tokens;
  }

  tokens.push(
    "ellipsis-left",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-right",
    totalPages,
  );
  return tokens;
}

export function Pagination({
  currentPage,
  totalPages,
  locale,
  dir,
  previousLabel,
  nextLabel,
  disabled = false,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  locale: Locale;
  dir: "ltr" | "rtl";
  previousLabel: string;
  nextLabel: string;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const tokens = buildPaginationTokens(currentPage, totalPages);
  const PrevIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5"
    >
      {/* Previous */}
      <button
        type="button"
        disabled={disabled || currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors",
          disabled || currentPage <= 1
            ? "cursor-not-allowed text-muted/45"
            : "cursor-pointer text-secondary hover:bg-surface-alt hover:text-foreground",
        )}
      >
        <PrevIcon className="h-4 w-4 shrink-0" />
        <span>{previousLabel}</span>
      </button>

      {/* Page Numbers & Ellipsis */}
      <div className="flex items-center gap-1">
        {tokens.map((token) => {
          if (typeof token !== "number") {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="inline-flex h-9 w-8 items-center justify-center text-muted"
              >
                <MoreHorizontal className="h-4 w-4" />
              </span>
            );
          }

          const isActive = token === currentPage;
          return (
            <button
              key={token}
              type="button"
              disabled={disabled || isActive}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onPageChange(token)}
              className={cn(
                "inline-flex h-9 min-w-9 items-center justify-center rounded-xl border px-2.5 text-xs font-semibold tabular-nums transition-all",
                isActive
                  ? "border-brand/50 bg-brand-soft/65 text-brand-soft-foreground font-bold shadow-xs cursor-default"
                  : "border-transparent text-secondary hover:border-border-subtle hover:bg-surface-alt hover:text-foreground cursor-pointer",
                disabled && !isActive && "pointer-events-none opacity-60",
              )}
            >
              {formatLocalizedNumber(token, locale)}
            </button>
          );
        })}
      </div>

      {/* Next */}
      <button
        type="button"
        disabled={disabled || currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors",
          disabled || currentPage >= totalPages
            ? "cursor-not-allowed text-muted/45"
            : "cursor-pointer text-secondary hover:bg-surface-alt hover:text-foreground",
        )}
      >
        <span>{nextLabel}</span>
        <NextIcon className="h-4 w-4 shrink-0" />
      </button>
    </nav>
  );
}
