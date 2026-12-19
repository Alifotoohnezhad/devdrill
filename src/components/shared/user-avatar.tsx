"use client";

import { cn } from "@/lib/utils";
import { getSafeAvatarImageUrl } from "@/lib/security/sanitize";

function getInitials(name?: string | null): string {
  if (!name) return "DD";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function UserAvatar({
  name,
  image,
  size = 36,
  className,
}: {
  name?: string | null;
  image?: string | null;
  size?: number;
  className?: string;
}) {
  const safeImage = getSafeAvatarImageUrl(image);
  if (safeImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={safeImage}
        alt={name ?? "User avatar"}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={cn(
          "shrink-0 rounded-full border border-brand/35 object-cover bg-surface-alt",
          className,
        )}
      />
    );
  }

  return (
    <span
      style={{ width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.36)) }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-brand/35 bg-brand-soft font-bold text-brand-soft-foreground select-none",
        className,
      )}
      aria-label={name ?? "User"}
    >
      {getInitials(name)}
    </span>
  );
}
