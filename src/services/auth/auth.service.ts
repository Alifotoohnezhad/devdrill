import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { getPrisma } from "@/lib/db";
import { getServerEnv } from "@/config/environment";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";
import { normalizeEmail } from "@/lib/security/sanitize";
import { recordAuditLog } from "@/services/auth/audit.service";
import {
  deletePrivateFile,
  extractSupabaseAvatarPath,
} from "@/services/storage/storage.service";
import { logger } from "@/lib/logging/logger";
import type { DomainId, Locale } from "@/types";

const BCRYPT_ROUNDS = 12;

function generateSecureToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

async function deliverAuthEmail(params: {
  to: string;
  subject: string;
  text: string;
  operation: string;
}): Promise<{ deliveredViaProvider: boolean }> {
  const env = getServerEnv();
  if (!env.RESEND_API_KEY) {
    logger.info(
      params.operation,
      "Email provider not configured; link generated for local flow",
      {
        metadata: {
          recipientDomain: params.to.split("@")[1] ?? "unknown",
          devMode: env.NODE_ENV !== "production",
        },
      },
    );
    return { deliveredViaProvider: false };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: params.to,
        subject: params.subject,
        text: params.text,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      logger.error(params.operation, "Email provider returned non-OK status", {
        metadata: {
          status: res.status,
          recipientDomain: params.to.split("@")[1] ?? "unknown",
        },
      });
      return { deliveredViaProvider: false };
    }
    return { deliveredViaProvider: true };
  } catch (error) {
    logger.error(params.operation, "Email provider request failed", {
      metadata: {
        error,
        recipientDomain: params.to.split("@")[1] ?? "unknown",
      },
    });
    return { deliveredViaProvider: false };
  }
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  primaryDomain: DomainId;
  language: Locale;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const prisma = getPrisma();
  const email = normalizeEmail(input.email);

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(
      ERROR_CODES.EMAIL_ALREADY_EXISTS,
      "An account with this email already exists.",
      409,
    );
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const rawVerificationToken = generateSecureToken();
  const tokenHash = hashToken(rawVerificationToken);
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash,
        primaryDomain: input.primaryDomain,
        language: input.language,
        theme: "dark",
        sessionVersion: 1,
      },
      select: {
        id: true,
        name: true,
        email: true,
        primaryDomain: true,
        language: true,
        theme: true,
      },
    });

    await tx.subscription.create({
      data: {
        userId: created.id,
        plan: "FREE",
        status: "ACTIVE",
      },
    });

    await tx.verificationToken.create({
      data: {
        identifier: email,
        token: tokenHash,
        type: "EMAIL_VERIFICATION",
        expires,
      },
    });

    return created;
  });

  const env = getServerEnv();
  const verifyUrl = `${env.NEXT_PUBLIC_APP_URL}/verify-email?token=${rawVerificationToken}`;

  const emailDelivery = await deliverAuthEmail({
    to: email,
    subject: "Verify your DevDrill email",
    text: `Welcome to DevDrill! Verify your email address here: ${verifyUrl}`,
    operation: "auth.register.email",
  });

  await recordAuditLog({
    action: "AUTH_REGISTER",
    userId: user.id,
    actorEmail: email,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });

  return {
    user,
    verificationRequired: true,
    ...(env.RESEND_API_KEY && !emailDelivery.deliveredViaProvider
      ? { emailDeliveryFailed: true }
      : {}),
    ...(env.NODE_ENV !== "production" && !env.RESEND_API_KEY
      ? { devVerificationUrl: verifyUrl }
      : {}),
  };
}

export async function resendEmailVerification(params: {
  email: string;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const prisma = getPrisma();
  const email = normalizeEmail(params.email);

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, emailVerified: true },
  });

  // Generic response prevents account enumeration
  if (!user || user.emailVerified) {
    return { sent: true };
  }

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.deleteMany({
      where: {
        identifier: email,
        type: "EMAIL_VERIFICATION",
        usedAt: null,
      },
    });
    await tx.verificationToken.create({
      data: {
        identifier: email,
        token: tokenHash,
        type: "EMAIL_VERIFICATION",
        expires,
      },
    });
  });

  const env = getServerEnv();
  const verifyUrl = `${env.NEXT_PUBLIC_APP_URL}/verify-email?token=${rawToken}`;

  await deliverAuthEmail({
    to: email,
    subject: "Verify your DevDrill email",
    text: `Verify your DevDrill email using this single-use link (valid for 24 hours): ${verifyUrl}`,
    operation: "auth.resend-verification.email",
  });

  await recordAuditLog({
    action: "AUTH_VERIFICATION_RESENT",
    userId: user.id,
    actorEmail: email,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return {
    sent: true,
    ...(env.NODE_ENV !== "production" && !env.RESEND_API_KEY
      ? { devVerificationUrl: verifyUrl }
      : {}),
  };
}

export async function verifyEmailWithToken(rawToken: string) {
  const prisma = getPrisma();
  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const record = await prisma.verificationToken.findUnique({
    where: { token: tokenHash },
  });

  if (
    !record ||
    record.type !== "EMAIL_VERIFICATION" ||
    record.expires <= now
  ) {
    throw new AppError(
      ERROR_CODES.INVALID_TOKEN,
      "Verification token is invalid or expired.",
      400,
    );
  }

  // Handle safe idempotent double-click / React Strict Mode retry within 2 minutes of verification
  if (record.usedAt !== null) {
    const recentlyUsed = now.getTime() - record.usedAt.getTime() < 2 * 60 * 1000;
    if (recentlyUsed) {
      const existingUser = await prisma.user.findUnique({
        where: { email: record.identifier },
        select: { emailVerified: true },
      });
      if (existingUser?.emailVerified) {
        return { verified: true, alreadyVerified: true };
      }
    }
    throw new AppError(
      ERROR_CODES.INVALID_TOKEN,
      "Verification token is invalid or expired.",
      400,
    );
  }

  const user = await prisma.$transaction(async (tx) => {
    // Atomic single-use claim prevents TOCTOU concurrent replay
    const claimed = await tx.verificationToken.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        expires: { gt: now },
      },
      data: { usedAt: now },
    });

    if (claimed.count !== 1) {
      throw new AppError(
        ERROR_CODES.INVALID_TOKEN,
        "Verification token is invalid or expired.",
        400,
      );
    }

    return tx.user.update({
      where: { email: record.identifier },
      data: { emailVerified: now },
      select: { id: true, email: true },
    });
  });

  await recordAuditLog({
    action: "AUTH_EMAIL_VERIFIED",
    userId: user.id,
    actorEmail: user.email,
  });

  return { verified: true };
}

export async function requestPasswordReset(params: {
  email: string;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const prisma = getPrisma();
  const email = normalizeEmail(params.email);

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true },
  });

  if (!user) {
    return { requested: true };
  }

  const rawToken = generateSecureToken();
  const tokenHash = hashToken(rawToken);
  const expires = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.deleteMany({
      where: {
        identifier: email,
        type: "PASSWORD_RESET",
        usedAt: null,
      },
    });
    await tx.verificationToken.create({
      data: {
        identifier: email,
        token: tokenHash,
        type: "PASSWORD_RESET",
        expires,
      },
    });
  });

  const env = getServerEnv();
  const resetUrl = `${env.NEXT_PUBLIC_APP_URL}/forgot-password?token=${rawToken}`;

  await deliverAuthEmail({
    to: email,
    subject: "Reset your DevDrill password",
    text: `Use this single-use link (valid for 1 hour) to reset your DevDrill password: ${resetUrl}`,
    operation: "auth.forgot-password.email",
  });

  await recordAuditLog({
    action: "AUTH_PASSWORD_RESET_REQUESTED",
    userId: user.id,
    actorEmail: email,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
  });

  return {
    requested: true,
    ...(env.NODE_ENV !== "production" && !env.RESEND_API_KEY
      ? { devResetUrl: resetUrl }
      : {}),
  };
}

export async function resetPasswordWithToken(params: {
  token: string;
  newPassword: string;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const prisma = getPrisma();
  const tokenHash = hashToken(params.token);
  const now = new Date();

  const record = await prisma.verificationToken.findUnique({
    where: { token: tokenHash },
  });

  if (
    !record ||
    record.type !== "PASSWORD_RESET" ||
    record.usedAt !== null ||
    record.expires <= now
  ) {
    throw new AppError(
      ERROR_CODES.INVALID_TOKEN,
      "Password recovery link is invalid or has expired.",
      400,
    );
  }

  const passwordHash = await bcrypt.hash(params.newPassword, BCRYPT_ROUNDS);

  const user = await prisma.$transaction(async (tx) => {
    // Atomic single-use claim prevents concurrent password-reset token replay
    const claimed = await tx.verificationToken.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        expires: { gt: now },
      },
      data: { usedAt: now },
    });

    if (claimed.count !== 1) {
      throw new AppError(
        ERROR_CODES.INVALID_TOKEN,
        "Password recovery link is invalid or has expired.",
        400,
      );
    }

    // Increment sessionVersion so ALL existing JWT cookies are invalidated immediately
    const updated = await tx.user.update({
      where: { email: record.identifier },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
      select: { id: true, email: true, sessionVersion: true },
    });

    await tx.session.deleteMany({ where: { userId: updated.id } });

    return updated;
  });

  await recordAuditLog({
    action: "AUTH_PASSWORD_RESET_COMPLETED",
    userId: user.id,
    actorEmail: user.email,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
    metadata: { invalidatedAllJwtSessions: true, sessionVersion: user.sessionVersion },
  });

  return { updated: true };
}

export async function changeUserPassword(params: {
  userId: string;
  currentPassword?: string;
  newPassword: string;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!user) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "User not found.", 404);
  }

  if (user.passwordHash) {
    if (!params.currentPassword) {
      throw new AppError(
        ERROR_CODES.CURRENT_PASSWORD_REQUIRED,
        "Current password is required.",
        400,
      );
    }
    const matches = await bcrypt.compare(
      params.currentPassword,
      user.passwordHash,
    );
    if (!matches) {
      throw new AppError(
        ERROR_CODES.CURRENT_PASSWORD_INCORRECT,
        "Current password is incorrect.",
        400,
      );
    }
  }

  const nextHash = await bcrypt.hash(params.newPassword, BCRYPT_ROUNDS);

  const updated = await prisma.$transaction(async (tx) => {
    // Increment sessionVersion so ALL previously issued JWT sessions across devices are revoked
    const nextUser = await tx.user.update({
      where: { id: user.id },
      data: {
        passwordHash: nextHash,
        sessionVersion: { increment: 1 },
      },
      select: { sessionVersion: true },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
    return nextUser;
  });

  await recordAuditLog({
    action: "AUTH_PASSWORD_CHANGED",
    userId: user.id,
    actorEmail: user.email,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
    metadata: { invalidatedAllJwtSessions: true, sessionVersion: updated.sessionVersion },
  });

  return { updated: true, reauthenticationRequired: true };
}

export async function logoutAllDevices(params: {
  userId: string;
  actorEmail: string;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const prisma = getPrisma();

  const updated = await prisma.$transaction(async (tx) => {
    const nextUser = await tx.user.update({
      where: { id: params.userId },
      data: { sessionVersion: { increment: 1 } },
      select: { sessionVersion: true },
    });
    await tx.session.deleteMany({ where: { userId: params.userId } });
    return nextUser;
  });

  await recordAuditLog({
    action: "AUTH_LOGOUT_ALL_DEVICES",
    userId: params.userId,
    actorEmail: params.actorEmail,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
    metadata: { sessionVersion: updated.sessionVersion },
  });

  return { revokedAllSessions: true, sessionVersion: updated.sessionVersion };
}

export async function exportUserData(userId: string) {
  const prisma = getPrisma();

  const [user, resumes, interviews, usageSummary] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        primaryDomain: true,
        language: true,
        theme: true,
        createdAt: true,
        updatedAt: true,
        subscription: { select: { plan: true, status: true } },
        accounts: { select: { provider: true, createdAt: true } },
      },
    }),
    prisma.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        originalFileName: true,
        mimeType: true,
        fileSize: true,
        detectedSkills: true,
        detectedProjects: true,
        atsScore: true,
        atsSuggestions: true,
        processingStatus: true,
        createdAt: true,
      },
    }),
    prisma.interviewSession.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        domain: true,
        secondaryDomains: true,
        techStack: true,
        targetLevel: true,
        assessedLevel: true,
        mode: true,
        status: true,
        language: true,
        questionCount: true,
        durationSeconds: true,
        assistedWithHints: true,
        hintsUsedCount: true,
        focusTopics: true,
        startedAt: true,
        completedAt: true,
        createdAt: true,
        questions: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            questionText: true,
            questionType: true,
            difficulty: true,
            topic: true,
            orderIndex: true,
            createdAt: true,
          },
        },
        messages: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            role: true,
            content: true,
            codeSnippet: true,
            orderIndex: true,
            createdAt: true,
          },
        },
        report: {
          select: {
            id: true,
            overallScore: true,
            assessedLevel: true,
            confidence: true,
            levelSummary: true,
            nextLevelAdvice: true,
            technicalAccuracy: true,
            problemSolving: true,
            codeQuality: true,
            communication: true,
            strengths: true,
            weakTopics: true,
            evidence: true,
            recommendedNextSkills: true,
            practiceRecommendations: true,
            questionReviews: true,
            assistedWithHints: true,
            evaluationVersion: true,
            createdAt: true,
            questionEvaluations: { orderBy: { questionIndex: "asc" } },
          },
        },
      },
    }),
    prisma.usageLedger.aggregate({
      where: { userId },
      _count: { id: true },
      _sum: { inputTokens: true, outputTokens: true, estimatedCostUsd: true },
    }),
  ]);

  if (!user) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "User not found.", 404);
  }

  await recordAuditLog({
    action: "USER_DATA_EXPORTED",
    userId,
    actorEmail: user.email,
  });

  return {
    exportedAt: new Date().toISOString(),
    schemaVersion: "1.0",
    profile: user,
    resumes,
    interviews,
    usageSummary: {
      totalOperations: usageSummary._count.id,
      totalInputTokens: usageSummary._sum.inputTokens ?? 0,
      totalOutputTokens: usageSummary._sum.outputTokens ?? 0,
      estimatedCostUsd: usageSummary._sum.estimatedCostUsd ?? 0,
    },
  };
}

export async function deleteUserAccount(params: {
  userId: string;
  password?: string;
  ipAddress?: string;
  userAgent?: string | null;
}) {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: {
      id: true,
      email: true,
      image: true,
      passwordHash: true,
      resumes: { select: { filePath: true } },
    },
  });

  if (!user) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "User not found.", 404);
  }

  if (user.passwordHash) {
    if (!params.password) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Password confirmation is required to delete your account.",
        400,
      );
    }
    const matches = await bcrypt.compare(params.password, user.passwordHash);
    if (!matches) {
      throw new AppError(
        ERROR_CODES.UNAUTHORIZED,
        "Password confirmation failed.",
        401,
      );
    }
  }

  // Delete all private resume files and private avatar object from storage first
  for (const resume of user.resumes) {
    await deletePrivateFile({
      bucket: "resumes",
      userId: user.id,
      filePath: resume.filePath,
    });
  }
  const avatarPath = extractSupabaseAvatarPath(user.image);
  if (avatarPath) {
    await deletePrivateFile({
      bucket: "avatars",
      userId: user.id,
      filePath: avatarPath,
    });
  }

  await prisma.$transaction(async (tx) => {
    await tx.verificationToken.deleteMany({
      where: { identifier: user.email },
    });
    await tx.idempotencyKey.deleteMany({
      where: { userId: user.id },
    });
    // Scrub personal email PII from historical audit records while keeping anonymous security telemetry
    await tx.auditLog.updateMany({
      where: { OR: [{ userId: user.id }, { actorEmail: user.email }] },
      data: { actorEmail: null },
    });
    await tx.user.delete({
      where: { id: user.id },
    });
  });

  await recordAuditLog({
    action: "USER_ACCOUNT_DELETED",
    userId: null,
    actorEmail: null,
    ipAddress: params.ipAddress,
    userAgent: params.userAgent,
    metadata: { deletedResumesCount: user.resumes.length },
  });

  return { deleted: true };
}
