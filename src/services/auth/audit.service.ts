import "server-only";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { logger } from "@/lib/logging/logger";
import type { Prisma } from "@/generated/prisma/client";

export type AuditAction =
  | "AUTH_REGISTER"
  | "AUTH_LOGIN_SUCCESS"
  | "AUTH_LOGIN_FAILURE"
  | "AUTH_OAUTH_SIGNIN"
  | "AUTH_EMAIL_VERIFIED"
  | "AUTH_PASSWORD_RESET_REQUESTED"
  | "AUTH_PASSWORD_RESET_COMPLETED"
  | "AUTH_PASSWORD_CHANGED"
  | "AUTH_LOGOUT"
  | "AUTH_LOGOUT_ALL_DEVICES"
  | "AUTH_VERIFICATION_RESENT"
  | "USER_DATA_EXPORTED"
  | "USER_ACCOUNT_DELETED"
  | "SECURITY_UNAUTHORIZED_ACCESS"
  | "SECURITY_PROMPT_INJECTION_DETECTED"
  | "RESUME_DELETED"
  | "PROFILE_UPDATED";

export async function recordAuditLog(params: {
  action: AuditAction;
  userId?: string | null;
  actorEmail?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Prisma.InputJsonValue;
}): Promise<void> {
  if (!isDatabaseConfigured()) return;

  try {
    const prisma = getPrisma();
    await prisma.auditLog.create({
      data: {
        action: params.action,
        userId: params.userId ?? null,
        actorEmail: params.actorEmail ?? null,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent?.slice(0, 250) ?? null,
        metadata: params.metadata,
      },
    });
  } catch (error) {
    logger.warn("audit.record", "Failed to persist audit log entry", {
      userId: params.userId ?? undefined,
      metadata: { action: params.action, error },
    });
  }
}
