export type Locale = "en" | "fa";
export type ThemeMode = "dark" | "light";

export type DomainId =
  | "frontend"
  | "backend"
  | "fullstack"
  | "mobile"
  | "desktop"
  | "database"
  | "qa"
  | "devops"
  | "security"
  | "data_engineering"
  | "data_science"
  | "aiml"
  | "algorithms"
  | "architecture"
  | "networking"
  | "embedded"
  | "gamedev"
  | "web3"
  | "compiler"
  | "enterprise"
  | "automation"
  | "performance"
  | "ux_accessibility"
  | "leadership"
  | "developer_tools";

export type SeniorityLevel =
  | "INTERN"
  | "JUNIOR"
  | "MID_LEVEL"
  | "SENIOR"
  | "LEAD"
  | "STAFF"
  | "PRINCIPAL"
  | "DISTINGUISHED";

export type InterviewMode = "STANDARD" | "WEAK_TOPICS" | "RESUME_BASED";

export type InterviewSessionStatus =
  | "CREATED"
  | "PREPARING"
  | "READY"
  | "IN_PROGRESS"
  | "EVALUATING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED";

export type ResumeProcessingStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export type UsageOperation =
  | "INTERVIEW_GENERATION"
  | "FOLLOW_UP"
  | "HINT"
  | "RESUME_ANALYSIS"
  | "ATS_EVALUATION"
  | "INTERVIEW_EVALUATION"
  | "WEAK_TOPIC_GENERATION";

export type SubscriptionPlan = "FREE" | "PRO" | "TEAM";

export type AssessmentConfidence = "LOW" | "MEDIUM" | "HIGH";

export type TechnologyCategoryType =
  | "LANGUAGE"
  | "FRAMEWORK"
  | "LIBRARY"
  | "PLATFORM"
  | "DATABASE"
  | "TOOL"
  | "INFRASTRUCTURE"
  | "CONCEPT"
  | "STANDARD";

export type TechnologyLifecycle =
  | "ACTIVE"
  | "EMERGING"
  | "LEGACY"
  | "DEPRECATED";

export interface DomainRubricConfig {
  weights: {
    technicalAccuracy: number;
    problemSolving: number;
    codeQuality: number;
    communication: number;
  };
  coreDimensions: string[];
  seniorSignals: string[];
  staffSignals: string[];
}

export interface EngineeringDomain {
  id: DomainId;
  code: string;
  categorySlug: string;
  isFeatured: boolean;
  name: Record<Locale, string>;
  shortName: Record<Locale, string>;
  description: Record<Locale, string>;
  stacks: string[];
  defaultStacks: string[];
  aliases: string[];
  interviewerPersona: Record<Locale, string>;
  evaluationFocus: Record<Locale, string[]>;
  rubric: DomainRubricConfig;
}

export interface EvaluationRubric {
  technicalAccuracy: number;
  problemSolving: number;
  codeQuality: number;
  communication: number;
}

export interface DomainScoreBreakdown {
  domainId: string;
  score: number; // 0 - 100
  questionCount: number;
  skillsCovered: string[];
}

export interface QuestionFeedback {
  questionIndex: number;
  questionId?: string;
  domainId?: string;
  topic: string;
  question: string;
  userAnswer: string;
  idealAnswer: string;
  critique: string[];
  evidenceReferences: string[];
  improvementSuggestions: string[];
  score: number; // 0 - 10
  technicalCorrectness: number; // 0 - 10
  reasoning: number; // 0 - 10
  completeness: number; // 0 - 10
  codeQuality: number; // 0 - 10
  communication: number; // 0 - 10
}

export interface EvaluationResult {
  overallScore: number; // 0 - 100
  assessedLevel: SeniorityLevel;
  confidence: AssessmentConfidence;
  levelSummary: string;
  nextLevelAdvice: string;
  rubric: EvaluationRubric;
  domainScores?: DomainScoreBreakdown[];
  strengths: string[];
  weakTopics: string[];
  evidence: string[];
  recommendedNextSkills: string[];
  practiceRecommendations: string[];
  questionReviews: QuestionFeedback[];
  assistedWithHints: boolean;
  evaluationVersion: string;
}

export interface UserProfileDTO {
  id: string;
  name: string;
  email: string;
  image: string | null;
  primaryDomain: DomainId;
  language: Locale;
  theme: ThemeMode;
  emailVerified: string | null;
  hasPassword: boolean;
  connectedProviders: string[];
  plan: SubscriptionPlan;
}
