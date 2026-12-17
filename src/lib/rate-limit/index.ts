import "server-only";
import { getServerEnv } from "@/config/environment";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { logger } from "@/lib/logging/logger";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export type RateLimitScope =
  | "auth:login"
  | "auth:register"
  | "auth:forgot-password"
  | "auth:resend-verification"
  | "auth:logout-all"
  | "resume:upload"
  | "resume:ats"
  | "interview:create"
  | "interview:followup"
  | "interview:hint"
  | "interview:sync"
  | "evaluation:run"
  | "evaluation:pdf"
  | "practice:create"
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
  "auth:forgot-password": { limit: 5, windowSeconds: 60 * 60 },
  "auth:resend-verification": { limit: 3, windowSeconds: 60 * 60 },
  "auth:logout-all": { limit: 10, windowSeconds: 60 * 60 },
  "resume:upload": { limit: 10, windowSeconds: 60 * 60 },
  "resume:ats": { limit: 15, windowSeconds: 60 * 60 },
  "interview:create": { limit: 15, windowSeconds: 60 * 60 },
  "interview:followup": { limit: 60, windowSeconds: 60 * 60 },
  "interview:hint": { limit: 30, windowSeconds: 60 * 60 },
  "interview:sync": { limit: 600, windowSeconds: 60 * 60 },
  "evaluation:run": { limit: 15, windowSeconds: 60 * 60 },
  "evaluation:pdf": { limit: 30, windowSeconds: 60 * 60 },
  "practice:create": { limit: 15, windowSeconds: 60 * 60 },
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

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.rateLimitBucket.findUnique({
      where: { id: bucketKey },
    });

    if (!existing || existing.resetAt <= now) {
      const updated = await tx.rateLimitBucket.upsert({
        where: { id: bucketKey },
        create: {
          id: bucketKey,
          count: 1,
          resetAt: nextReset,
        },
        update: {
          count: 1,
          resetAt: nextReset,
        },
      });
      return updated;
    }

    return tx.rateLimitBucket.update({
      where: { id: bucketKey },
      data: { count: { increment: 1 } },
    });
  });

  return {
    allowed: result.count <= rule.limit,
    remaining: Math.max(0, rule.limit - result.count),
    resetAt: result.resetAt,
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

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
