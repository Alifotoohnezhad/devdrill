import "server-only";
import crypto from "node:crypto";
import { getPrisma } from "@/lib/db";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";
import type { Prisma } from "@/generated/prisma/client";

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;

function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${JSON.stringify(k)}:${canonicalize(v)}`);
  return `{${entries.join(",")}}`;
}

export function hashRequestPayload(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(canonicalize(payload ?? {}))
    .digest("hex");
}

export type IdempotencyAcquireResult =
  | { kind: "bypass" }
  | { kind: "hit"; statusCode: number; body: unknown }
  | { kind: "acquired"; lockId: string };

/**
 * Atomically acquires an idempotency lock BEFORE expensive or mutating operations.
 * - Rejects payload mismatches with 409 Conflict.
 * - Rejects concurrent in-flight duplicates with 409 Conflict.
 * - Cleans up expired keys automatically.
 */
export async function acquireIdempotencyLock(params: {
  rawKey: string | null | undefined;
  scope: string;
  userId?: string | null;
  payload: unknown;
}): Promise<IdempotencyAcquireResult> {
  if (!params.rawKey || params.rawKey.trim().length < 8) {
    return { kind: "bypass" };
  }

  const key = `${params.scope}:${params.userId ?? "anon"}:${params.rawKey.trim().slice(0, 128)}`;
  const requestHash = hashRequestPayload(params.payload);
  const prisma = getPrisma();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + DEFAULT_TTL_MS);

  try {
    const created = await prisma.idempotencyKey.create({
      data: {
        key,
        userId: params.userId ?? null,
        scope: params.scope,
        requestHash,
        inProgress: true,
        expiresAt,
      },
      select: { id: true },
    });
    return { kind: "acquired", lockId: created.id };
  } catch {
    // Unique key already exists — inspect existing record cleanly
    const existing = await prisma.idempotencyKey.findUnique({
      where: { key },
    });

    if (!existing) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        "Concurrent duplicate request detected. Please retry.",
        409,
      );
    }

    if (existing.expiresAt <= now) {
      await prisma.idempotencyKey
        .delete({ where: { id: existing.id } })
        .catch(() => undefined);
      try {
        const recreated = await prisma.idempotencyKey.create({
          data: {
            key,
            userId: params.userId ?? null,
            scope: params.scope,
            requestHash,
            inProgress: true,
            expiresAt,
          },
          select: { id: true },
        });
        return { kind: "acquired", lockId: recreated.id };
      } catch {
        throw new AppError(
          ERROR_CODES.CONFLICT,
          "Concurrent duplicate request detected. Please retry.",
          409,
        );
      }
    }

    if (existing.requestHash && existing.requestHash !== requestHash) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        "Idempotency key was already used with a different request payload.",
        409,
      );
    }

    if (existing.inProgress || existing.statusCode === null) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        "An identical request is already in progress. Please wait.",
        409,
      );
    }

    return {
      kind: "hit",
      statusCode: existing.statusCode,
      body: existing.responseBody,
    };
  }
}

export async function completeIdempotencyLock(
  lockId: string,
  statusCode: number,
  responseBody: Prisma.InputJsonValue,
): Promise<void> {
  const prisma = getPrisma();
  await prisma.idempotencyKey
    .update({
      where: { id: lockId },
      data: {
        inProgress: false,
        statusCode,
        responseBody,
      },
    })
    .catch(() => undefined);
}

export async function releaseIdempotencyLock(lockId: string): Promise<void> {
  const prisma = getPrisma();
  await prisma.idempotencyKey
    .delete({ where: { id: lockId } })
    .catch(() => undefined);
}
