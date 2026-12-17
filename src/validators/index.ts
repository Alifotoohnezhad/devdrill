import { z } from "zod";
import { ENGINEERING_DOMAINS } from "@/config/domains";
import {
  ERROR_CODES,
  MAX_QUESTION_COUNT,
  MAX_SELECTED_SKILLS,
  MIN_QUESTION_COUNT,
} from "@/constants";
import type { DomainId } from "@/types";

const domainIds = ENGINEERING_DOMAINS.map((d) => d.id) as [
  DomainId,
  ...DomainId[],
];

export const domainIdSchema = z.enum(domainIds);

export const seniorityLevelSchema = z.enum([
  "INTERN",
  "JUNIOR",
  "MID_LEVEL",
  "SENIOR",
  "LEAD",
  "STAFF",
  "PRINCIPAL",
  "DISTINGUISHED",
]);

export const interviewModeSchema = z.enum([
  "STANDARD",
  "WEAK_TOPICS",
  "RESUME_BASED",
]);

export const localeSchema = z.enum(["en", "fa"]);
export const themeSchema = z.enum(["dark", "light"]);

export const passwordPolicySchema = z
  .string()
  .min(8, ERROR_CODES.PASSWORD_TOO_WEAK)
  .max(128, ERROR_CODES.PASSWORD_TOO_WEAK)
  .regex(/[A-Za-z]/, ERROR_CODES.PASSWORD_TOO_WEAK)
  .regex(/[0-9]/, ERROR_CODES.PASSWORD_TOO_WEAK)
  .regex(/[^A-Za-z0-9]/, ERROR_CODES.PASSWORD_TOO_WEAK);

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, ERROR_CODES.NAME_TOO_SHORT)
    .max(80, ERROR_CODES.VALIDATION_ERROR),
  email: z
    .string()
    .trim()
    .email(ERROR_CODES.INVALID_EMAIL)
    .max(254, ERROR_CODES.INVALID_EMAIL),
  password: passwordPolicySchema,
  primaryDomain: domainIdSchema.default("fullstack"),
  language: localeSchema.default("en"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email(ERROR_CODES.INVALID_EMAIL)
    .max(254, ERROR_CODES.INVALID_EMAIL),
  password: z.string().min(1, ERROR_CODES.INVALID_CREDENTIALS).max(128),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email(ERROR_CODES.INVALID_EMAIL)
    .max(254, ERROR_CODES.INVALID_EMAIL),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, ERROR_CODES.INVALID_TOKEN).max(256),
  password: passwordPolicySchema,
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16, ERROR_CODES.INVALID_TOKEN).max(256),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, ERROR_CODES.NAME_TOO_SHORT).max(80).optional(),
  primaryDomain: domainIdSchema.optional(),
  language: localeSchema.optional(),
  theme: themeSchema.optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128).optional(),
    newPassword: passwordPolicySchema,
    confirmPassword: z.string().min(1).max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: ERROR_CODES.PASSWORDS_DO_NOT_MATCH,
    path: ["confirmPassword"],
  });

export const createInterviewSchema = z
  .object({
    domain: domainIdSchema,
    secondaryDomains: z.array(domainIdSchema).max(12).optional().default([]),
    selectedSpecializationSlug: z.string().trim().max(80).optional().nullable(),
    selectedLanguages: z
      .array(z.string().trim().min(1).max(40))
      .max(20)
      .optional()
      .default([]),
    selectedSkillsByDomain: z
      .record(
        z.string().trim().min(1).max(40),
        z.array(z.string().trim().min(1).max(80)).min(1).max(MAX_SELECTED_SKILLS),
      )
      .optional(),
    techStack: z
      .array(z.string().trim().min(1).max(80))
      .min(1)
      .max(MAX_SELECTED_SKILLS),
    targetLevel: seniorityLevelSchema.default("MID_LEVEL"),
    mode: interviewModeSchema.default("STANDARD"),
    questionCount: z.coerce
      .number()
      .int(ERROR_CODES.QUESTION_COUNT_INVALID)
      .min(MIN_QUESTION_COUNT, ERROR_CODES.QUESTION_COUNT_INVALID)
      .max(MAX_QUESTION_COUNT, ERROR_CODES.QUESTION_COUNT_INVALID),
    resumeId: z.string().cuid().optional().nullable(),
    parentSessionId: z.string().cuid().optional().nullable(),
    focusTopics: z.array(z.string().trim().min(1).max(120)).max(8).optional(),
    language: localeSchema.default("en"),
    guestDemo: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.mode === "RESUME_BASED" && !data.resumeId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["resumeId"],
        message: ERROR_CODES.RESUME_REQUIRED,
      });
    }
  });

export const submitAnswerSchema = z.object({
  content: z.string().trim().min(1).max(8000),
  codeSnippet: z.string().max(12000).optional().nullable(),
  durationSeconds: z.coerce.number().int().min(0).max(14400).optional(),
  clientMessageId: z.string().min(8).max(128).optional(),
  requestFollowUp: z.boolean().optional().default(true),
});

export const requestHintSchema = z.object({
  questionId: z.string().cuid().optional(),
});

export const evaluateSessionSchema = z.object({
  durationSeconds: z.coerce.number().int().min(0).max(14400).optional(),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  domain: domainIdSchema.optional(),
});

// Structured AI output validation schemas
export const aiGeneratedQuestionSchema = z.object({
  questionText: z.string().min(10).max(2200),
  questionType: z
    .enum(["TECHNICAL", "SYSTEM_DESIGN", "CODING", "DEBUGGING", "BEHAVIORAL"])
    .default("TECHNICAL"),
  difficulty: seniorityLevelSchema,
  domainId: z.string().min(2).max(40).optional(),
  topic: z.string().min(2).max(120),
  expectedConcepts: z.array(z.string().min(2).max(140)).min(1).max(8),
});

export const aiQuestionSetSchema = z.object({
  questions: z.array(aiGeneratedQuestionSchema).min(1).max(12),
});

export const aiFollowUpSchema = z.object({
  shouldFollowUp: z.boolean(),
  followUpQuestion: z.string().max(1500).optional().default(""),
  acknowledgment: z.string().min(3).max(500),
  focusConcept: z.string().max(120).optional().default(""),
});

export const aiHintSchema = z.object({
  hint: z.string().min(10).max(600),
  keyConceptsToMention: z.array(z.string().min(2).max(80)).min(1).max(4),
});

export const aiResumeAnalysisSchema = z.object({
  detectedSkills: z.array(z.string().min(1).max(80)).max(50),
  detectedProjects: z
    .array(
      z.object({
        name: z.string().min(1).max(140),
        summary: z.string().min(1).max(500),
        technologies: z.array(z.string().min(1).max(60)).max(15),
      }),
    )
    .max(15),
  atsScore: z.number().int().min(0).max(100),
  atsSuggestions: z.array(z.string().min(4).max(350)).min(1).max(10),
  atsBreakdown: z.object({
    technicalSkills: z.number().int().min(0).max(100),
    projectEvidence: z.number().int().min(0).max(100),
    clarityAndStructure: z.number().int().min(0).max(100),
    roleAlignment: z.number().int().min(0).max(100),
    missingKeywords: z.array(z.string().min(1).max(60)).max(12),
  }),
});

export const aiQuestionEvaluationSchema = z.object({
  questionIndex: z.number().int().min(0),
  domainId: z.string().min(2).max(40).optional(),
  topic: z.string().min(2).max(120),
  score: z.number().int().min(0).max(10),
  technicalCorrectness: z.number().int().min(0).max(10),
  reasoning: z.number().int().min(0).max(10),
  completeness: z.number().int().min(0).max(10),
  codeQuality: z.number().int().min(0).max(10),
  communication: z.number().int().min(0).max(10),
  evidenceReferences: z.array(z.string().min(2).max(300)).max(6),
  critique: z.array(z.string().min(3).max(300)).max(6),
  improvementSuggestions: z.array(z.string().min(3).max(300)).max(5),
  idealAnswer: z.string().min(10).max(3000),
});

export const aiEvaluationOutputSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  assessedLevel: seniorityLevelSchema,
  confidence: z.enum(["LOW", "MEDIUM", "HIGH"]),
  levelSummary: z.string().min(10).max(1500),
  nextLevelAdvice: z.string().min(10).max(1500),
  rubric: z.object({
    technicalAccuracy: z.number().int().min(0).max(100),
    problemSolving: z.number().int().min(0).max(100),
    codeQuality: z.number().int().min(0).max(100),
    communication: z.number().int().min(0).max(100),
  }),
  strengths: z.array(z.string().min(3).max(250)).max(6),
  weakTopics: z.array(z.string().min(2).max(150)).max(8),
  evidence: z.array(z.string().min(4).max(300)).max(8),
  recommendedNextSkills: z.array(z.string().min(2).max(150)).max(8),
  practiceRecommendations: z.array(z.string().min(5).max(300)).max(6),
  questionReviews: z.array(aiQuestionEvaluationSchema).min(1).max(12),
});

/**
 * Extracts a typed ErrorCode from a Zod validation failure so APIs always return
 * a deterministic, translatable errorCode instead of an English-only string.
 */
export function resolveValidationErrorCode(error: z.ZodError): string {
  const firstMsg = error.issues[0]?.message;
  if (
    firstMsg &&
    Object.values(ERROR_CODES).includes(
      firstMsg as (typeof ERROR_CODES)[keyof typeof ERROR_CODES],
    )
  ) {
    return firstMsg;
  }
  return ERROR_CODES.VALIDATION_ERROR;
}
