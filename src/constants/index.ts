import type {
  InterviewSessionStatus,
  SeniorityLevel,
  UsageOperation,
} from "@/types";

export const SENIORITY_ORDER: readonly SeniorityLevel[] = [
  "INTERN",
  "JUNIOR",
  "MID_LEVEL",
  "SENIOR",
  "LEAD",
  "STAFF",
  "PRINCIPAL",
  "DISTINGUISHED",
] as const;

export const CORE_SENIORITY_LADDER: readonly SeniorityLevel[] = [
  "JUNIOR",
  "MID_LEVEL",
  "SENIOR",
  "STAFF",
] as const;

/**
 * Returns a clean 4-tier window around the assessed seniority level for compact
 * report cards & PDF steppers without overflowing horizontally.
 */
export function getSeniorityStepperWindow(
  assessedLevel: SeniorityLevel,
): SeniorityLevel[] {
  if (assessedLevel === "INTERN") {
    return ["INTERN", "JUNIOR", "MID_LEVEL", "SENIOR"];
  }
  if (
    assessedLevel === "LEAD" ||
    assessedLevel === "PRINCIPAL" ||
    assessedLevel === "DISTINGUISHED"
  ) {
    return ["LEAD", "STAFF", "PRINCIPAL", "DISTINGUISHED"];
  }
  return ["JUNIOR", "MID_LEVEL", "SENIOR", "STAFF"];
}

export const SENIORITY_META: Record<
  SeniorityLevel,
  {
    minScoreHint: number;
    label: { en: string; fa: string };
    shortLabel: { en: string; fa: string };
    criteria: { en: string; fa: string };
  }
> = {
  INTERN: {
    minScoreHint: 0,
    label: { en: "Intern Engineer", fa: "کارآموز مهندسی (Intern)" },
    shortLabel: { en: "Intern", fa: "کارآموز" },
    criteria: {
      en: "Core programming fundamentals, clean syntax, basic debugging, and willingness to reason step by step.",
      fa: "تسلط بر مبانی برنامه‌نویسی، ساختار کد تمیز، دیباگ ساده و استدلال گام‌به‌گام.",
    },
  },
  JUNIOR: {
    minScoreHint: 35,
    label: { en: "Junior Engineer", fa: "مهندس جونیور (Junior)" },
    shortLabel: { en: "Junior", fa: "جونیور" },
    criteria: {
      en: "Solid core syntax, guided feature implementation, practical debugging, and foundational tool fluency.",
      fa: "پیاده‌سازی درست فیچرها، تسلط بر ابزارهای اصلی حوزه و رفع باگ‌های رایج.",
    },
  },
  MID_LEVEL: {
    minScoreHint: 55,
    label: { en: "Mid-Level Engineer", fa: "مهندس میدلول (Mid-Level)" },
    shortLabel: { en: "Mid-Level", fa: "میدلول" },
    criteria: {
      en: "Independent feature ownership, edge-case handling, clean async & state modeling, testing, and production debugging.",
      fa: "مالکیت مستقل قابلیت‌ها، مدیریت Edge Caseها، تست‌نویسی و دیباگ مطمئن در پروداکشن.",
    },
  },
  SENIOR: {
    minScoreHint: 74,
    label: { en: "Senior Engineer", fa: "مهندس سنیور (Senior)" },
    shortLabel: { en: "Senior", fa: "سنیور" },
    criteria: {
      en: "Strong architectural trade-offs, scalability, security-first design, observability, performance tuning, and mentorship.",
      fa: "تحلیل دقیق Trade-offهای معماری، مقیاس‌پذیری، امنیت، کارایی و هدایت کیفیت کد تیم.",
    },
  },
  LEAD: {
    minScoreHint: 82,
    label: { en: "Lead Engineer", fa: "تیم‌لید فنی (Lead)" },
    shortLabel: { en: "Lead", fa: "تیم‌لید" },
    criteria: {
      en: "End-to-end team technical leadership, delivery reliability, technical debt strategy, standards, and mentoring.",
      fa: "هدایت فنی پروژه و تیم، مدیریت بدهی فنی، استانداردسازی مهندسی و منتورینگ.",
    },
  },
  STAFF: {
    minScoreHint: 88,
    label: { en: "Staff Engineer", fa: "مهندس استف (Staff)" },
    shortLabel: { en: "Staff", fa: "استف" },
    criteria: {
      en: "Cross-team systems architecture, RFCs/ADRs, risk mitigation, distributed trade-offs, and multi-team technical leverage.",
      fa: "طراحی سیستم‌های بین‌تیمی، نوشتن RFC/ADR، مدیریت ریسک و حل چالش‌های پیچیده مقیاس.",
    },
  },
  PRINCIPAL: {
    minScoreHint: 93,
    label: { en: "Principal Engineer", fa: "مهندس پرینسیپال (Principal)" },
    shortLabel: { en: "Principal", fa: "پرینسیپال" },
    criteria: {
      en: "Organization-wide platform architecture, long-term technical bets, critical resilience, and cross-org alignment.",
      fa: "معماری کلان پلتفرم در سطح سازمان، تصمیمات راهبردی فناوری و پایداری سیستم‌های حیاتی.",
    },
  },
  DISTINGUISHED: {
    minScoreHint: 96,
    label: { en: "Distinguished Engineer", fa: "مهندس برجسته (Distinguished)" },
    shortLabel: { en: "Distinguished", fa: "برجسته" },
    criteria: {
      en: "Multi-year technical vision, industry-grade architecture, foundational systems innovation, and executive engineering leadership.",
      fa: "چشم‌انداز چندساله فناوری، معماری‌های پیشرو در مقیاس کلان و استانداردسازی سطح صنعت.",
    },
  },
};

export const QUESTION_ESTIMATED_MINUTES: Record<number, number> = {
  3: 10,
  5: 20,
  7: 30,
  10: 45,
};

export function estimateInterviewMinutes(questionCount: number): number {
  if (QUESTION_ESTIMATED_MINUTES[questionCount]) {
    return QUESTION_ESTIMATED_MINUTES[questionCount];
  }
  return Math.max(8, Math.round(questionCount * 4));
}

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
  INTERVIEW_GENERATION: 2560,
  FOLLOW_UP: 1024,
  HINT: 1024,
  RESUME_ANALYSIS: 2560,
  ATS_EVALUATION: 2560,
  INTERVIEW_EVALUATION: 4096,
  WEAK_TOPIC_GENERATION: 2560,
};

export const EVALUATION_RUBRIC_VERSION = "v2.0.0";

export const ALLOWED_QUESTION_COUNTS = [3, 5, 7, 10] as const;
export const MIN_QUESTION_COUNT = 3;
export const MAX_QUESTION_COUNT = 10;
export const MAX_GUEST_QUESTION_COUNT = 5;
export const MAX_SELECTED_SKILLS = 30;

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
