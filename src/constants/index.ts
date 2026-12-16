import type {
  InterviewSessionStatus,
  SeniorityLevel,
  UsageOperation,
} from "@/types";

export const SENIORITY_ORDER: readonly SeniorityLevel[] = [
  "JUNIOR",
  "MID_LEVEL",
  "SENIOR",
  "STAFF",
] as const;

export const SENIORITY_META: Record<
  SeniorityLevel,
  {
    minScoreHint: number;
    label: { en: string; fa: string };
    shortLabel: { en: string; fa: string };
    criteria: { en: string; fa: string };
  }
> = {
  JUNIOR: {
    minScoreHint: 0,
    label: { en: "Junior Engineer", fa: "مهندس جونیور (Junior)" },
    shortLabel: { en: "Junior", fa: "جونیور" },
    criteria: {
      en: "Solid core syntax, basic debugging, and guided feature implementation.",
      fa: "تسلط بر مفاهیم پایه، دیباگ اولیه و پیاده‌سازی قابلیت‌ها با راهنمایی.",
    },
  },
  MID_LEVEL: {
    minScoreHint: 60,
    label: { en: "Mid-Level Engineer", fa: "مهندس میدلول (Mid-Level)" },
    shortLabel: { en: "Mid-Level", fa: "میدلول" },
    criteria: {
      en: "Independent feature ownership, clean async & state handling, testing, and API modeling.",
      fa: "مالکیت مستقل قابلیت‌ها، مدیریت تمیز همزمانی و State، تست‌نویسی و طراحی API.",
    },
  },
  SENIOR: {
    minScoreHint: 78,
    label: { en: "Senior Engineer", fa: "مهندس سینیور (Senior)" },
    shortLabel: { en: "Senior", fa: "سینیور" },
    criteria: {
      en: "Strong architectural trade-offs, scalability, security-first design, observability, and mentorship.",
      fa: "تحلیل دقیق Trade-offهای معماری، مقیاس‌پذیری، امنیت، مانیتورینگ و راهنمایی تیم.",
    },
  },
  STAFF: {
    minScoreHint: 90,
    label: { en: "Staff / Lead Engineer", fa: "مهندس Staff / لید" },
    shortLabel: { en: "Staff", fa: "لید / Staff" },
    criteria: {
      en: "Org-wide systems architecture, multi-team technical strategy, risk mitigation, and deep trade-off clarity.",
      fa: "معماری سیستم در مقیاس سازمانی، استراتژی فنی بین‌تیمی، مدیریت ریسک و عمق استدلال مهندسی.",
    },
  },
};

/**
 * Valid interview session state machine transitions (enforced server-side).
 */
export const INTERVIEW_STATE_TRANSITIONS: Record<
  InterviewSessionStatus,
  readonly InterviewSessionStatus[]
> = {
  CREATED: ["PREPARING", "CANCELLED", "EXPIRED", "FAILED"],
  PREPARING: ["READY", "IN_PROGRESS", "FAILED", "CANCELLED"],
  READY: ["IN_PROGRESS", "CANCELLED", "EXPIRED"],
  IN_PROGRESS: ["EVALUATING", "CANCELLED", "EXPIRED", "FAILED"],
  EVALUATING: ["COMPLETED", "FAILED", "IN_PROGRESS"],
  COMPLETED: [],
  FAILED: ["PREPARING", "CANCELLED"],
  CANCELLED: [],
  EXPIRED: [],
};

/**
 * Configurable estimated USD cost per 1M tokens (input / output).
 * Values are estimates for internal budget & quota control.
 */
export const AI_MODEL_PRICING_USD_PER_1M: Record<
  string,
  { input: number; output: number }
> = {
  "gemini-3.5-flash-lite": { input: 0.1, output: 0.4 },
  "gemini-3.5-flash": { input: 0.15, output: 0.6 },
  "gemini-2.5-flash": { input: 0.15, output: 0.6 },
  "gemini-2.0-flash": { input: 0.1, output: 0.4 },
  "openai/gpt-oss-120b": { input: 0.15, output: 0.6 },
  "qwen/qwen3.8-27b": { input: 0.2, output: 0.6 },
  "llama-3.3-70b-versatile": { input: 0.59, output: 0.79 },
  "llama-3.1-8b-instant": { input: 0.05, output: 0.08 },
};

export const OPERATION_TOKEN_CAPS: Record<UsageOperation, number> = {
  INTERVIEW_GENERATION: 2048,
  FOLLOW_UP: 1024,
  HINT: 384,
  RESUME_ANALYSIS: 2048,
  ATS_EVALUATION: 2048,
  INTERVIEW_EVALUATION: 4096,
  WEAK_TOPIC_GENERATION: 2048,
};

export const EVALUATION_RUBRIC_VERSION = "v1.0.0";

export const ALLOWED_QUESTION_COUNTS = [3, 5, 7, 10] as const;
export const MIN_QUESTION_COUNT = 3;
export const MAX_QUESTION_COUNT = 10;
export const MAX_GUEST_QUESTION_COUNT = 5;

export const ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "RATE_LIMITED",
  QUOTA_EXCEEDED: "QUOTA_EXCEEDED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  EMAIL_ALREADY_EXISTS: "EMAIL_ALREADY_EXISTS",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  INVALID_TOKEN: "INVALID_TOKEN",
  PASSWORD_TOO_WEAK: "PASSWORD_TOO_WEAK",
  PASSWORDS_DO_NOT_MATCH: "PASSWORDS_DO_NOT_MATCH",
  CURRENT_PASSWORD_REQUIRED: "CURRENT_PASSWORD_REQUIRED",
  CURRENT_PASSWORD_INCORRECT: "CURRENT_PASSWORD_INCORRECT",
  INVALID_EMAIL: "INVALID_EMAIL",
  NAME_TOO_SHORT: "NAME_TOO_SHORT",
  QUESTION_COUNT_INVALID: "QUESTION_COUNT_INVALID",
  GUEST_QUESTION_LIMIT: "GUEST_QUESTION_LIMIT",
  RESUME_REQUIRED: "RESUME_REQUIRED",
  RESUME_NOT_PROCESSED: "RESUME_NOT_PROCESSED",
  RESUME_INVALID_PDF: "RESUME_INVALID_PDF",
  RESUME_TOO_LARGE: "RESUME_TOO_LARGE",
  RESUME_TOO_MANY_PAGES: "RESUME_TOO_MANY_PAGES",
  RESUME_EMPTY_TEXT: "RESUME_EMPTY_TEXT",
  RESUME_PARSE_TIMEOUT: "RESUME_PARSE_TIMEOUT",
  AVATAR_INVALID_FORMAT: "AVATAR_INVALID_FORMAT",
  AVATAR_TOO_LARGE: "AVATAR_TOO_LARGE",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  CONCURRENT_REQUEST: "CONCURRENT_REQUEST",
  INVALID_STATE_TRANSITION: "INVALID_STATE_TRANSITION",
  AI_PROVIDER_NOT_CONFIGURED: "AI_PROVIDER_NOT_CONFIGURED",
  AI_PROVIDER_ERROR: "AI_PROVIDER_ERROR",
  AI_INVALID_OUTPUT: "AI_INVALID_OUTPUT",
  STORAGE_ERROR: "STORAGE_ERROR",
  FILE_VALIDATION_ERROR: "FILE_VALIDATION_ERROR",
  DATABASE_UNAVAILABLE: "DATABASE_UNAVAILABLE",
  DATABASE_ERROR: "DATABASE_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
