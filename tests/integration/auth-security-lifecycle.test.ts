import "dotenv/config";
import crypto from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";

// Auth.js imports extensionless `next/server`; mock only NextAuth wrapper while testing REAL Prisma + PostgreSQL services
const mockedAuth = vi.fn<
  () => Promise<{ user: { id: string; sessionVersion?: number } } | null>
>(async () => null);

vi.mock("@/lib/auth/auth", () => ({
  auth: () => mockedAuth(),
  signIn: vi.fn(async () => undefined),
  signOut: vi.fn(async () => undefined),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({ get: () => undefined, has: () => false })),
}));

vi.mock("next/server", () => ({
  connection: vi.fn(async () => undefined),
}));

import { getPrisma } from "@/lib/db";
import {
  changeUserPassword,
  deleteUserAccount,
  exportUserData,
  logoutAllDevices,
  registerUser,
  requestPasswordReset,
  resetPasswordWithToken,
  verifyEmailWithToken,
} from "@/services/auth/auth.service";
import {
  assertResumeOwnership,
  assertSessionAccess,
  buildGuestSetCookieHeader,
  getCurrentUser,
  hashGuestToken,
  requireUser,
} from "@/lib/auth/session";
import {
  createInterviewSession,
  getInterviewSessionDetails,
} from "@/services/interview/interview.service";
import { getLocalizedEvaluationReportDetails } from "@/services/evaluation/evaluation.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { AppError } from "@/lib/utils/api-response";

const RUN_DB = process.env.RUN_DB_INTEGRATION === "1" && Boolean(process.env.DATABASE_URL);

describe.runIf(RUN_DB)(
  "Real PostgreSQL Integration: Auth, Token Lifecycle, IDOR & Atomic Rate Limits",
  () => {
    const runId = crypto.randomBytes(6).toString("hex");
    const emailA = `audit-a-${runId}@devdrill-audit.invalid`;
    const emailB = `audit-b-${runId}@devdrill-audit.invalid`;
    const initialPass = "AuditPass!2026";
    const resetPass = "ResetPass!2026";
    const changedPass = "ChangedPass!2026";
    const rlKey = `audit-rl-${runId}`;

    let userAId = "";
    let userBId = "";
    let sessionAId = "";

    afterAll(async () => {
      const prisma = getPrisma();
      await prisma.rateLimitBucket
        .deleteMany({ where: { id: { contains: runId } } })
        .catch(() => undefined);
      await prisma.verificationToken
        .deleteMany({ where: { identifier: { in: [emailA, emailB] } } })
        .catch(() => undefined);
      await prisma.user
        .deleteMany({ where: { email: { in: [emailA, emailB] } } })
        .catch(() => undefined);
      await prisma.auditLog
        .deleteMany({
          where: {
            OR: [
              { actorEmail: { in: [emailA, emailB] } },
              ...(userAId ? [{ userId: userAId }] : []),
              ...(userBId ? [{ userId: userBId }] : []),
            ],
          },
        })
        .catch(() => undefined);
    });

    it("registers user with hashed password and rejects case-insensitive duplicate email", async () => {
      const reg = await registerUser({
        name: "Audit User A",
        email: `  ${emailA.toUpperCase()}  `,
        password: initialPass,
        primaryDomain: "backend",
        language: "en",
      });
      userAId = reg.user.id;
      expect(reg.user.email).toBe(emailA);

      const prisma = getPrisma();
      const dbUser = await prisma.user.findUnique({ where: { id: userAId } });
      expect(dbUser?.passwordHash).toBeTruthy();
      expect(dbUser?.passwordHash).not.toBe(initialPass);
      expect(dbUser?.passwordHash?.startsWith("$2")).toBe(true);
      expect(dbUser?.sessionVersion).toBe(1);

      // Duplicate case-variant email must fail with 409 EMAIL_ALREADY_EXISTS
      await expect(
        registerUser({
          name: "Duplicate",
          email: emailA.toUpperCase(),
          password: initialPass,
          primaryDomain: "backend",
          language: "en",
        }),
      ).rejects.toMatchObject({ statusCode: 409, errorCode: "EMAIL_ALREADY_EXISTS" });

      // Token stored in DB must be SHA-256 hash, not raw token
      const rawToken = reg.devVerificationUrl
        ? new URL(reg.devVerificationUrl).searchParams.get("token")
        : null;
      if (rawToken) {
        const rawLookup = await prisma.verificationToken.findUnique({
          where: { token: rawToken },
        });
        expect(rawLookup).toBeNull();

        const verified = await verifyEmailWithToken(rawToken);
        expect(verified.verified).toBe(true);
      }
    });

    it("invalidates previous reset tokens, blocks concurrent reset replay, and increments sessionVersion", async () => {
      const req1 = await requestPasswordReset({ email: emailA });
      const req2 = await requestPasswordReset({ email: emailA });

      const token1 = req1.devResetUrl
        ? new URL(req1.devResetUrl).searchParams.get("token")
        : null;
      const token2 = req2.devResetUrl
        ? new URL(req2.devResetUrl).searchParams.get("token")
        : null;

      expect(token1).toBeTruthy();
      expect(token2).toBeTruthy();

      // Old token1 must be invalidated once token2 was issued
      await expect(
        resetPasswordWithToken({ token: token1!, newPassword: resetPass }),
      ).rejects.toMatchObject({ statusCode: 400, errorCode: "INVALID_TOKEN" });

      // Concurrent replay of token2: EXACTLY ONE succeeds and ONE fails atomically
      const [r1, r2] = await Promise.allSettled([
        resetPasswordWithToken({ token: token2!, newPassword: resetPass }),
        resetPasswordWithToken({ token: token2!, newPassword: resetPass }),
      ]);
      const fulfilled = [r1, r2].filter((r) => r.status === "fulfilled");
      const rejected = [r1, r2].filter((r) => r.status === "rejected");
      expect(fulfilled).toHaveLength(1);
      expect(rejected).toHaveLength(1);

      const prisma = getPrisma();
      const afterReset = await prisma.user.findUnique({
        where: { id: userAId },
        select: { sessionVersion: true },
      });
      expect(afterReset?.sessionVersion).toBe(2);

      // Reusing old session (version 1) MUST be rejected by getCurrentUser & requireUser
      mockedAuth.mockResolvedValueOnce({
        user: { id: userAId, sessionVersion: 1 },
      });
      expect(await getCurrentUser()).toBeNull();

      mockedAuth.mockResolvedValueOnce({
        user: { id: userAId, sessionVersion: 1 },
      });
      await expect(requireUser()).rejects.toMatchObject({ statusCode: 401 });

      // Missing sessionVersion claim MUST fail-closed (never allowed)
      mockedAuth.mockResolvedValueOnce({
        user: { id: userAId },
      });
      expect(await getCurrentUser()).toBeNull();

      // Current session (version 2) MUST succeed
      mockedAuth.mockResolvedValueOnce({
        user: { id: userAId, sessionVersion: 2 },
      });
      const current = await getCurrentUser();
      expect(current?.id).toBe(userAId);
    });

    it("verifies current password and increments sessionVersion on password change and logout-all", async () => {
      await expect(
        changeUserPassword({
          userId: userAId,
          currentPassword: "WrongPassword!99",
          newPassword: changedPass,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        errorCode: "CURRENT_PASSWORD_INCORRECT",
      });

      const changed = await changeUserPassword({
        userId: userAId,
        currentPassword: resetPass,
        newPassword: changedPass,
      });
      expect(changed.updated).toBe(true);

      const prisma = getPrisma();
      const afterChange = await prisma.user.findUnique({
        where: { id: userAId },
        select: { sessionVersion: true },
      });
      expect(afterChange?.sessionVersion).toBe(3);

      // Old session (version 2) rejected immediately after password change
      mockedAuth.mockResolvedValueOnce({
        user: { id: userAId, sessionVersion: 2 },
      });
      expect(await getCurrentUser()).toBeNull();

      // Logout-all bumps sessionVersion from 3 -> 4 and invalidates version 3
      const revoked = await logoutAllDevices({
        userId: userAId,
        actorEmail: emailA,
      });
      expect(revoked.sessionVersion).toBe(4);

      mockedAuth.mockResolvedValueOnce({
        user: { id: userAId, sessionVersion: 3 },
      });
      await expect(requireUser()).rejects.toMatchObject({ statusCode: 401 });

      mockedAuth.mockResolvedValueOnce({
        user: { id: userAId, sessionVersion: 4 },
      });
      expect((await getCurrentUser())?.id).toBe(userAId);
    });

    it("blocks cross-user IDOR and strips expectedConcepts & guestTokenHash from active session details", async () => {
      const regB = await registerUser({
        name: "Audit User B",
        email: emailB,
        password: initialPass,
        primaryDomain: "frontend",
        language: "en",
      });
      userBId = regB.user.id;

      const prisma = getPrisma();
      const createdSession = await prisma.interviewSession.create({
        data: {
          userId: userAId,
          domain: "backend",
          techStack: ["Node.js", "PostgreSQL"],
          targetLevel: "SENIOR",
          mode: "STANDARD",
          status: "IN_PROGRESS",
          language: "en",
          questionCount: 1,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          questions: {
            create: {
              questionText: "Explain MVCC in PostgreSQL.",
              questionType: "TECHNICAL",
              difficulty: "SENIOR",
              topic: "MVCC",
              expectedConcepts: ["SECRET_RUBRIC_CONCEPT_SNAPSHOT_ISOLATION"],
              orderIndex: 0,
            },
          },
        },
      });
      sessionAId = createdSession.id;

      const actorA = {
        kind: "user" as const,
        userId: userAId,
        email: emailA,
        user: {
          id: userAId,
          name: "Audit User A",
          email: emailA,
          image: null,
          primaryDomain: "backend" as const,
          language: "en" as const,
          theme: "dark" as const,
          emailVerified: null,
          hasPassword: true,
          connectedProviders: [],
          plan: "FREE" as const,
        },
      };
      const actorB = {
        ...actorA,
        userId: userBId,
        email: emailB,
        user: { ...actorA.user, id: userBId, email: emailB },
      };

      // User B attempting to access User A's session MUST receive 403 FORBIDDEN
      await expect(assertSessionAccess(sessionAId, actorB)).rejects.toMatchObject({
        statusCode: 403,
        errorCode: "FORBIDDEN",
      });

      // User A fetching session details MUST NOT see expectedConcepts or guestTokenHash
      const details = await getInterviewSessionDetails(sessionAId, actorA);
      const serialized = JSON.stringify(details);
      expect(serialized).not.toContain("SECRET_RUBRIC_CONCEPT_SNAPSHOT_ISOLATION");
      expect(serialized).not.toContain("guestTokenHash");
      expect(serialized).not.toContain("activeStreamLockUntil");

      // Cross-user Resume IDOR (both direct ownership and via POST /api/interview body resumeId)
      const resumeA = await prisma.resume.create({
        data: {
          userId: userAId,
          filePath: `${userAId}/audit-resume.pdf`,
          originalFileName: "audit.pdf",
          mimeType: "application/pdf",
          fileSize: 2048,
          extractedText:
            "Senior backend engineer experienced in PostgreSQL, Node.js, TypeScript, and distributed systems.",
          detectedSkills: ["PostgreSQL", "Node.js"],
          processingStatus: "COMPLETED",
        },
      });

      await expect(assertResumeOwnership(resumeA.id, userBId)).rejects.toMatchObject({
        statusCode: 403,
        errorCode: "FORBIDDEN",
      });

      await expect(
        createInterviewSession({
          actor: actorB,
          requestId: "req-idor-resume",
          domain: "backend",
          techStack: ["Node.js"],
          targetLevel: "SENIOR",
          mode: "RESUME_BASED",
          questionCount: 3,
          language: "en",
          resumeId: resumeA.id,
        }),
      ).rejects.toMatchObject({ statusCode: 403, errorCode: "FORBIDDEN" });

      // Cross-user parentSessionId IDOR in body
      await expect(
        createInterviewSession({
          actor: actorB,
          requestId: "req-idor-parent",
          domain: "backend",
          techStack: ["Node.js"],
          targetLevel: "SENIOR",
          mode: "WEAK_TOPICS",
          questionCount: 3,
          language: "en",
          parentSessionId: sessionAId,
        }),
      ).rejects.toMatchObject({ statusCode: 403, errorCode: "FORBIDDEN" });

      // Cross-user EvaluationReport IDOR
      await prisma.evaluationReport.create({
        data: {
          sessionId: sessionAId,
          overallScore: 84,
          assessedLevel: "SENIOR",
          confidence: "HIGH",
          levelSummary: "Strong systems knowledge.",
          nextLevelAdvice: "Explore multi-region failover.",
          technicalAccuracy: 85,
          problemSolving: 82,
          codeQuality: 84,
          communication: 85,
          strengths: ["MVCC"],
          weakTopics: ["Sharding"],
          evidence: ["Explained snapshots"],
          recommendedNextSkills: ["Vitess"],
          practiceRecommendations: ["Practice partitioning"],
          questionReviews: [],
        },
      });

      await expect(
        getLocalizedEvaluationReportDetails(sessionAId, actorB, "en", "req-idor-eval"),
      ).rejects.toMatchObject({ statusCode: 403, errorCode: "FORBIDDEN" });

      // Guest isolation: Guest cannot access User A's session or another Guest's session
      const guestCookie = buildGuestSetCookieHeader("0123456789abcdef0123456789abcdef");
      expect(guestCookie).toContain("HttpOnly");
      expect(guestCookie).toContain("SameSite=Lax");
      expect(guestCookie).toContain("Path=/");
      expect(guestCookie).toContain("Max-Age=604800");

      const guestActor = {
        kind: "guest" as const,
        guestTokenHash: hashGuestToken("0123456789abcdef0123456789abcdef"),
      };
      await expect(assertSessionAccess(sessionAId, guestActor)).rejects.toMatchObject({
        statusCode: 403,
        errorCode: "FORBIDDEN",
      });

      // Export User A data MUST NOT leak expectedConcepts, passwordHash, or User B's data
      const exported = await exportUserData(userAId);
      const exportStr = JSON.stringify(exported);
      expect(exportStr).not.toContain("SECRET_RUBRIC_CONCEPT_SNAPSHOT_ISOLATION");
      expect(exportStr).not.toContain("passwordHash");
      expect(exportStr).not.toContain(emailB);
    });

    it("enforces atomic PostgreSQL rate limiting under concurrency with zero P2002 races", async () => {
      // auth:register limit is 5/hour -> firing 6 concurrent calls must allow exactly 5 and reject 1
      const results = await Promise.allSettled(
        Array.from({ length: 6 }, () => enforceRateLimit("auth:register", rlKey)),
      );
      const allowed = results.filter((r) => r.status === "fulfilled");
      const blocked = results.filter((r) => r.status === "rejected");

      expect(allowed).toHaveLength(5);
      expect(blocked).toHaveLength(1);
      const err = (blocked[0] as PromiseRejectedResult).reason;
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(429);
    });

    it("deletes account, cascades owned data, and scrubs AuditLog actorEmail PII", async () => {
      const deleted = await deleteUserAccount({
        userId: userAId,
        password: changedPass,
      });
      expect(deleted.deleted).toBe(true);

      const prisma = getPrisma();
      const userCheck = await prisma.user.findUnique({ where: { id: userAId } });
      expect(userCheck).toBeNull();

      const sessionCheck = await prisma.interviewSession.findUnique({
        where: { id: sessionAId },
      });
      expect(sessionCheck).toBeNull();

      const remainingEmailLogs = await prisma.auditLog.count({
        where: { actorEmail: emailA },
      });
      expect(remainingEmailLogs).toBe(0);
    });
  },
);
