import { describe, expect, it, vi, beforeEach } from "vitest";
import { ERROR_CODES } from "@/constants";
import {
  createInterviewSchema,
  resolveValidationErrorCode,
} from "@/validators";
import { getDictionary } from "@/lib/i18n";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import { isDatabaseConnectivityError } from "@/lib/utils/api-response";

const mockFindResume = vi.fn();
const mockCreateSession = vi.fn();
const mockUpdateSession = vi.fn();
const mockAuditCreate = vi.fn();

vi.mock("@/lib/db", () => ({
  isDatabaseConfigured: () => true,
  getPrisma: () => ({
    resume: { findUnique: mockFindResume },
    interviewSession: {
      create: mockCreateSession,
      update: mockUpdateSession,
    },
    auditLog: { create: mockAuditCreate },
  }),
}));

vi.mock("@/lib/auth/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/services/ai/interview-ai.service", () => ({
  runInterviewQuestionGeneration: vi.fn(),
  runLiveHintGeneration: vi.fn(),
}));

import { createInterviewSession } from "@/services/interview/interview.service";

const fakeUserActor = {
  kind: "user" as const,
  userId: "user_1",
  email: "user1@example.com",
  user: {
    id: "user_1",
    name: "Test Engineer",
    email: "user1@example.com",
    image: null,
    primaryDomain: "fullstack" as const,
    language: "fa" as const,
    theme: "dark" as const,
    emailVerified: null,
    hasPassword: true,
    connectedProviders: [],
    plan: "FREE" as const,
  },
};

describe("Part 28 — Question Count & Standard vs Resume-Based Validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("accepts valid question counts (3..10) and rejects invalid counts with QUESTION_COUNT_INVALID", () => {
    for (const count of [3, 5, 7, 10]) {
      const ok = createInterviewSchema.safeParse({
        domain: "frontend",
        techStack: ["React"],
        mode: "STANDARD",
        questionCount: count,
      });
      expect(ok.success).toBe(true);
      if (ok.success) expect(ok.data.questionCount).toBe(count);
    }

    for (const bad of [0, 2, 11, 99]) {
      const res = createInterviewSchema.safeParse({
        domain: "frontend",
        techStack: ["React"],
        mode: "STANDARD",
        questionCount: bad,
      });
      expect(res.success).toBe(false);
      if (!res.success) {
        expect(resolveValidationErrorCode(res.error)).toBe(
          ERROR_CODES.QUESTION_COUNT_INVALID,
        );
      }
    }
  });

  it("allows STANDARD interview without resumeId, while requiring resumeId for RESUME_BASED", () => {
    const standardNoResume = createInterviewSchema.safeParse({
      domain: "backend",
      techStack: ["Node.js"],
      mode: "STANDARD",
      questionCount: 5,
      resumeId: null,
    });
    expect(standardNoResume.success).toBe(true);

    const resumeBasedMissing = createInterviewSchema.safeParse({
      domain: "backend",
      techStack: ["Node.js"],
      mode: "RESUME_BASED",
      questionCount: 5,
      resumeId: null,
    });
    expect(resumeBasedMissing.success).toBe(false);
    if (!resumeBasedMissing.success) {
      expect(resolveValidationErrorCode(resumeBasedMissing.error)).toBe(
        ERROR_CODES.RESUME_REQUIRED,
      );
    }
  });

  it("rejects RESUME_BASED session on server when resumeId is missing or unprocessed or owned by another user", async () => {
    // 1. Missing resumeId
    await expect(
      createInterviewSession({
        actor: fakeUserActor,
        requestId: "req-1",
        domain: "fullstack",
        techStack: ["React"],
        targetLevel: "MID_LEVEL",
        mode: "RESUME_BASED",
        questionCount: 5,
        language: "fa",
        resumeId: null,
      }),
    ).rejects.toMatchObject({ errorCode: ERROR_CODES.RESUME_REQUIRED });

    // 2. Unprocessed / failed resume
    mockFindResume.mockResolvedValueOnce({
      id: "cm12345678901234567890123",
      userId: "user_1",
      processingStatus: "FAILED",
      extractedText: "",
    });
    await expect(
      createInterviewSession({
        actor: fakeUserActor,
        requestId: "req-2",
        domain: "fullstack",
        techStack: ["React"],
        targetLevel: "MID_LEVEL",
        mode: "RESUME_BASED",
        questionCount: 5,
        language: "fa",
        resumeId: "cm12345678901234567890123",
      }),
    ).rejects.toMatchObject({ errorCode: ERROR_CODES.RESUME_NOT_PROCESSED });

    // 3. Another user's resume
    mockFindResume.mockResolvedValueOnce({
      id: "cm99999999999999999999999",
      userId: "user_other",
      processingStatus: "COMPLETED",
      extractedText: "Valid resume text with projects and skills over forty chars.",
    });
    await expect(
      createInterviewSession({
        actor: fakeUserActor,
        requestId: "req-3",
        domain: "fullstack",
        techStack: ["React"],
        targetLevel: "MID_LEVEL",
        mode: "RESUME_BASED",
        questionCount: 5,
        language: "fa",
        resumeId: "cm99999999999999999999999",
      }),
    ).rejects.toMatchObject({ errorCode: ERROR_CODES.FORBIDDEN });
  });
});

describe("Part 28 — Centralized Language-Aware Error Catalog & Clean UX Copy", () => {
  it("translates every ErrorCode cleanly in both English and Persian without leaking internal env vars", () => {
    const en = getDictionary("en");
    const fa = getDictionary("fa");

    for (const code of Object.values(ERROR_CODES)) {
      const enMsg = getLocalizedErrorMessage(code, en);
      const faMsg = getLocalizedErrorMessage(code, fa);

      expect(enMsg.length).toBeGreaterThan(8);
      expect(faMsg.length).toBeGreaterThan(8);
      // Persian error catalog must actually be written in Persian script
      expect(/[\u0600-\u06FF]/.test(faMsg)).toBe(true);
      // Never expose internal API keys or backend config names in user-facing alerts
      expect(enMsg).not.toMatch(/GEMINI_API_KEY|GROQ_API_KEY|RESEND_API_KEY/i);
      expect(faMsg).not.toMatch(/GEMINI_API_KEY|GROQ_API_KEY|RESEND_API_KEY/i);
    }

    // Auth.js built-in codes map cleanly
    expect(getLocalizedErrorMessage("CredentialsSignin", fa)).toBe(
      fa.errors.INVALID_CREDENTIALS,
    );
    expect(getLocalizedErrorMessage("CredentialsSignin", en)).toBe(
      en.errors.INVALID_CREDENTIALS,
    );
  });

  it("classifies PostgreSQL/Prisma connectivity errors cleanly as DATABASE_UNAVAILABLE", () => {
    expect(isDatabaseConnectivityError({ code: "P1001" })).toBe(true);
    expect(
      isDatabaseConnectivityError({ message: "Connection timeout expired" }),
    ).toBe(true);
    expect(isDatabaseConnectivityError({ message: "Normal validation" })).toBe(
      false,
    );
  });
});
