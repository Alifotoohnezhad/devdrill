export type Locale = "en" | "fa";
export type ThemeMode = "dark" | "light";

export type DomainId =
  | "frontend"
  | "backend"
  | "fullstack"
  | "mobile"
  | "devops"
  | "aiml"
  | "security"
  | "qa"
  | "gamedev";

export type SeniorityLevel = "JUNIOR" | "MID_LEVEL" | "SENIOR" | "STAFF";

export type InterviewMode = "STANDARD" | "WEAK_TOPICS" | "RESUME_BASED";

export type InterviewStatus = "IN_PROGRESS" | "COMPLETED" | "ABANDONED";

export interface EngineeringDomain {
  id: DomainId;
  name: Record<Locale, string>;
  description: Record<Locale, string>;
  stacks: string[];
  defaultStacks: string[];
}

export interface EvaluationRubric {
  technicalAccuracy: number;
  problemSolving: number;
  codeQuality: number;
  communication: number;
}

export interface QuestionFeedback {
  questionIndex: number;
  question: string;
  userAnswer: string;
  idealAnswer: string;
  critique: string[];
  score: number; // 0 - 10
}

export interface EvaluationResult {
  overallScore: number; // 0 - 100
  assessedLevel: SeniorityLevel;
  levelSummary: string;
  nextLevelAdvice: string;
  rubric: EvaluationRubric;
  strengths: string[];
  weakTopics: string[];
  questionReviews: QuestionFeedback[];
}
