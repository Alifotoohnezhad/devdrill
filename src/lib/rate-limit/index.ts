import "server-only";
import { getServerEnv } from "@/config/environment";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { logger } from "@/lib/logging/logger";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export type RateLimitScope =
  | "auth:login"
  | "auth:register"
  | "auth:verify-email"
  | "auth:forgot-password"
  | "auth:resend-verification"
  | "auth:logout"
  | "auth:logout-all"
  | "auth:password-change"
  | "resume:upload"
  | "resume:delete"
  | "interview:create"
  | "interview:followup"
  | "interview:hint"
  | "interview:sync"
  | "interview:delete"
  | "evaluation:run"
  | "evaluation:read"
  | "evaluation:pdf"
  | "practice:create"
  | "dashboard:read"
  | "profile:update"
  | "user:export"
  | "user:delete";

export interface RateLimitRule {
  limit: number;
  windowSeconds: number;
}

export const RATE_LIMIT_RULES: Record<RateLimitScope, RateLimitRule> = {
  "auth:login": { limit: 10, windowSeconds: 15 * 60 },
  "auth:register": { limit: 5, windowSeconds: 60 * 60 },
  "auth:verify-email": { limit: 15, windowSeconds: 15 * 60 },
  "auth:forgot-password": { limit: 5, windowSeconds: 60 * 60 },
  "auth:resend-verification": { limit: 3, windowSeconds: 60 * 60 },
  "auth:logout": { limit: 30, windowSeconds: 15 * 60 },
  "auth:logout-all": { limit: 10, windowSeconds: 60 * 60 },
  "auth:password-change": { limit: 10, windowSeconds: 15 * 60 },
  "resume:upload": { limit: 10, windowSeconds: 60 * 60 },
  "resume:delete": { limit: 30, windowSeconds: 60 * 60 },
  "interview:create": { limit: 15, windowSeconds: 60 * 60 },
  "interview:followup": { limit: 60, windowSeconds: 60 * 60 },
  "interview:hint": { limit: 30, windowSeconds: 60 * 60 },
  "interview:sync": { limit: 600, windowSeconds: 60 * 60 },
  "interview:delete": { limit: 30, windowSeconds: 60 * 60 },
  "evaluation:run": { limit: 15, windowSeconds: 60 * 60 },
  "evaluation:read": { limit: 60, windowSeconds: 15 * 60 },
  "evaluation:pdf": { limit: 30, windowSeconds: 60 * 60 },
  "practice:create": { limit: 15, windowSeconds: 60 * 60 },
  "dashboard:read": { limit: 120, windowSeconds: 15 * 60 },
  "profile:update": { limit: 30, windowSeconds: 15 * 60 },
  "user:export": { limit: 5, windowSeconds: 60 * 60 },
  "user:delete": { limit: 3, windowSeconds: 60 * 60 },
};

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

async function checkUpstashRateLimit(
  bucketKey: string,
  rule: RateLimitRule,
): Promise<RateLimitResult | null> {
  const env = getServerEnv();
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return null;
  }

  try {
    const res = await fetch(`${env.UPSTASH_REDIS_REST_URL}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", bucketKey],
        ["EXPIRE", bucketKey, rule.windowSeconds, "NX"],
        ["TTL", bucketKey],
      ]),
      signal: AbortSignal.timeout(3000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result: number }>;
    const count = Number(data[0]?.result ?? 1);
    const ttl = Math.max(1, Number(data[2]?.result ?? rule.windowSeconds));

    return {
      allowed: count <= rule.limit,
      remaining: Math.max(0, rule.limit - count),
      resetAt: new Date(Date.now() + ttl * 1000),
    };
  } catch (error) {
    logger.warn("rate-limit.upstash", "Falling back to PostgreSQL rate limit", {
      metadata: { error },
    });
    return null;
  }
}

async function checkPostgresRateLimit(
  bucketKey: string,
  rule: RateLimitRule,
): Promise<RateLimitResult> {
  if (!isDatabaseConfigured()) {
    return {
      allowed: true,
      remaining: rule.limit,
      resetAt: new Date(Date.now() + rule.windowSeconds * 1000),
    };
  }

  const prisma = getPrisma();
  const now = new Date();
  const nextReset = new Date(now.getTime() + rule.windowSeconds * 1000);

  // Atomic PostgreSQL upsert eliminates Read Committed TOCTOU race conditions
  const rows = await prisma.$queryRaw<Array<{ count: number; resetAt: Date }>>`
    INSERT INTO "RateLimitBucket" ("id", "count", "resetAt", "updatedAt")
    VALUES (${bucketKey}, 1, ${nextReset}, ${now})
    ON CONFLICT ("id") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1
        ELSE "RateLimitBucket"."count" + 1
      END,
      "resetAt" = CASE
        WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${nextReset}
        ELSE "RateLimitBucket"."resetAt"
      END,
      "updatedAt" = ${now}
    RETURNING "count", "resetAt"
  `;

  const row = rows[0];
  const count = Number(row?.count ?? 1);
  const resetAt = row?.resetAt ? new Date(row.resetAt) : nextReset;

  return {
    allowed: count <= rule.limit,
    remaining: Math.max(0, rule.limit - count),
    resetAt,
  };
}

export async function enforceRateLimit(
  scope: RateLimitScope,
  identifier: string,
): Promise<RateLimitResult> {
  const rule = RATE_LIMIT_RULES[scope];
  const bucketKey = `rl:${scope}:${identifier}`;

  const redisResult = await checkUpstashRateLimit(bucketKey, rule);
  const result = redisResult ?? (await checkPostgresRateLimit(bucketKey, rule));

  if (!result.allowed) {
    throw new AppError(
      ERROR_CODES.RATE_LIMITED,
      "Rate limit exceeded. Please try again later.",
      429,
      { resetAt: result.resetAt.toISOString() },
    );
  }

  return result;
}

/**
 * Extracts client IP safely, prioritizing platform-verified edge headers over spoofable leftmost XFF values.
 */
export function getClientIp(request: Request): string {
  const platformIp =
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim() ||
    request.headers.get("x-real-ip")?.trim();
  if (platformIp) {
    return platformIp.slice(0, 64);
  }

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean);
    // Use rightmost proxy-appended hop to resist client-injected XFF spoofing
    const ip = hops[hops.length - 1];
    if (ip) return ip.slice(0, 64);
  }
  return "unknown";
}
