import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-brand/15 border border-brand/40 text-brand shadow-xs"
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M6 7L11 12L6 17"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 17H19"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="17.5" cy="7.5" r="2" fill="currentColor" />
      </svg>
    </span>
  );
}

export function BrandLogo({
  href = "/",
  subtitle,
  compact = false,
  className,
}: {
  href?: string;
  subtitle?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <BrandMark size={compact ? 30 : 36} />
      <div className="min-w-0 leading-tight">
        <span
          className={cn(
            "block font-extrabold tracking-tight text-foreground group-hover:text-brand transition-colors",
            compact ? "text-base" : "text-lg",
          )}
        >
          DevDrill
        </span>
        {subtitle && !compact ? (
          <span className="block truncate text-[10px] font-medium text-muted">
            {subtitle}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
