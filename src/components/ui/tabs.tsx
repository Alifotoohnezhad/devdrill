"use client";

import { cn } from "@/lib/utils";

export interface TabOption<T extends string = string> {
  value: T;
  label: string;
}

export function SegmentedTabs<T extends string = string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly TabOption<T>[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "grid gap-1 rounded-xl border border-border-subtle bg-surface-alt p-1",
        className,
      )}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer truncate",
              active
                ? "bg-surface text-foreground shadow-xs border border-border-subtle"
                : "text-muted hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
