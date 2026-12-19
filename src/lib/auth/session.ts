import "server-only";
import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { auth } from "@/lib/auth/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";
import { isDomainId } from "@/config/domains";
import { recordAuditLog } from "@/services/auth/audit.service";
import { resolveUserAvatarUrl } from "@/services/storage/storage.service";
import type { DomainId, UserProfileDTO } from "@/types";

const GUEST_COOKIE_NAME = "devdrill_guest_id";

export interface AuthenticatedActor {
  kind: "user";
  userId: string;
  email: string;
  user: UserProfileDTO;
}

export interface GuestActor {
  kind: "guest";
  guestTokenHash: string;
}

export type RequestActor = AuthenticatedActor | GuestActor;

export function hashGuestToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export const getCurrentUser = cache(
  async (): Promise<UserProfileDTO | null> => {
    if (!process.env.VITEST) {
      await connection();
    }
    if (!isDatabaseConfigured()) return null;

    // Fast path: skip Auth.js + PostgreSQL entirely when no auth cookie is present
    if (!process.env.VITEST) {
      const cookieStore = await cookies();
      const hasSessionCookie =
        cookieStore.has("authjs.session-token") ||
        cookieStore.has("__Secure-authjs.session-token") ||
        cookieStore.has("next-auth.session-token") ||
        cookieStore.has("__Secure-next-auth.session-token");
      if (!hasSessionCookie) return null;
    }

    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return null;

    const prisma = getPrisma();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        primaryDomain: true,
        language: true,
        theme: true,
        emailVerified: true,
        passwordHash: true,
        sessionVersion: true,
        accounts: {
          select: { provider: true },
        },
        subscription: {
          select: { plan: true },
        },
      },
    });

    if (!user) return null;

    // Fail-closed: reject JWTs missing sessionVersion or whose sessionVersion no longer matches PostgreSQL
    if (
      typeof session.user.sessionVersion !== "number" ||
      session.user.sessionVersion !== user.sessionVersion
    ) {
      return null;
    }

    const primaryDomain: DomainId = isDomainId(user.primaryDomain)
      ? user.primaryDomain
      : "fullstack";

    const resolvedImage = await resolveUserAvatarUrl(user.id, user.image);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: resolvedImage,
      primaryDomain,
      language: user.language,
      theme: user.theme,
      emailVerified: user.emailVerified ? user.emailVerified.toISOString() : null,
      hasPassword: Boolean(user.passwordHash),
      connectedProviders: user.accounts.map((a) => a.provider),
      plan: user.subscription?.plan ?? "FREE",
    };
  },
);

export async function requireUser(): Promise<UserProfileDTO> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError(
      ERROR_CODES.UNAUTHORIZED,
      "Authentication required.",
      401,
    );
  }
  return user;
}

export async function getGuestTokenHash(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  if (!raw || raw.length < 16) return null;
  return hashGuestToken(raw);
}

export async function getOrCreateGuestCookie(): Promise<{
  rawToken: string;
  guestTokenHash: string;
  isNew: boolean;
}> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  if (existing && existing.length >= 24) {
    return {
      rawToken: existing,
      guestTokenHash: hashGuestToken(existing),
      isNew: false,
    };
  }
  const rawToken = crypto.randomBytes(24).toString("hex");
  return {
    rawToken,
    guestTokenHash: hashGuestToken(rawToken),
    isNew: true,
  };
}

export function buildGuestSetCookieHeader(rawToken: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${GUEST_COOKIE_NAME}=${rawToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}${secure}`;
}

export async function resolveActor(allowGuest = false): Promise<RequestActor> {
  const user = await getCurrentUser();
  if (user) {
    return {
      kind: "user",
      userId: user.id,
      email: user.email,
      user,
    };
  }

  if (allowGuest) {
    const guestHash = await getGuestTokenHash();
    if (guestHash) {
      return { kind: "guest", guestTokenHash: guestHash };
    }
  }

  throw new AppError(ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401);
}

/**
 * Centralized resource ownership check for interview sessions.
 * Prevents IDOR/BOLA across both registered users and isolated guest sessions.
 */
export async function assertSessionAccess(
  sessionId: string,
  actor: RequestActor,
) {
  const prisma = getPrisma();
  const session = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      userId: true,
      guestTokenHash: true,
      status: true,
      domain: true,
      secondaryDomains: true,
      selectedSkillsByDomain: true,
      domainWeights: true,
      techStack: true,
      targetLevel: true,
      assessedLevel: true,
      mode: true,
      language: true,
      questionCount: true,
      currentQuestionIndex: true,
      assistedWithHints: true,
      hintsUsedCount: true,
      durationSeconds: true,
      focusTopics: true,
      resumeId: true,
      parentSessionId: true,
      startedAt: true,
      completedAt: true,
      expiresAt: true,
      activeStreamLockUntil: true,
      createdAt: true,
    },
  });

  if (!session) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "Interview session not found.",
      404,
    );
  }

  const isOwner =
    actor.kind === "user"
      ? session.userId !== null && session.userId === actor.userId
      : session.guestTokenHash !== null &&
        session.guestTokenHash === actor.guestTokenHash;

  if (!isOwner) {
    await recordAuditLog({
      action: "SECURITY_UNAUTHORIZED_ACCESS",
      userId: actor.kind === "user" ? actor.userId : null,
      actorEmail: actor.kind === "user" ? actor.email : null,
      metadata: { resourceType: "InterviewSession", resourceId: sessionId },
    });
    throw new AppError(
      ERROR_CODES.FORBIDDEN,
      "You do not have access to this interview session.",
      403,
    );
  }

  return session;
}

export async function assertResumeOwnership(resumeId: string, userId: string) {
  const prisma = getPrisma();
  const resume = await prisma.resume.findUnique({
    where: { id: resumeId },
  });

  if (!resume) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Resume not found.", 404);
  }

  if (resume.userId !== userId) {
    await recordAuditLog({
      action: "SECURITY_UNAUTHORIZED_ACCESS",
      userId,
      metadata: { resourceType: "Resume", resourceId: resumeId },
    });
    throw new AppError(
      ERROR_CODES.FORBIDDEN,
      "You do not have access to this resume.",
      403,
    );
  }

  return resume;
}
