import { getDomainRubric } from "@/config/domains";
import type {
  AssessmentConfidence,
  DomainId,
  EvaluationRubric,
  Locale,
  SeniorityLevel,
} from "@/types";

export interface LevelCalibrationInput {
  proposedLevel: SeniorityLevel;
  proposedConfidence: AssessmentConfidence;
  rubric: EvaluationRubric;
  domainId?: DomainId;
  answeredQuestionsCount: number;
  totalQuestionsCount: number;
  evidenceCount: number;
  assistedWithHints: boolean;
  hintsUsedCount: number;
  locale?: Locale;
}

export interface CalibratedAssessment {
  overallScore: number;
  assessedLevel: SeniorityLevel;
  confidence: AssessmentConfidence;
  calibrationNotes: string[];
}

export function clampScore(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Computes domain-aware weighted 4-pillar rubric score (falls back to 35/30/20/15).
 */
export function computeWeightedRubricScore(
  rubric: EvaluationRubric,
  domainId?: DomainId,
): number {
  const weights = domainId
    ? getDomainRubric(domainId).weights
    : {
        technicalAccuracy: 0.35,
        problemSolving: 0.3,
        codeQuality: 0.2,
        communication: 0.15,
      };

  const weighted =
    rubric.technicalAccuracy * weights.technicalAccuracy +
    rubric.problemSolving * weights.problemSolving +
    rubric.codeQuality * weights.codeQuality +
    rubric.communication * weights.communication;
  return clampScore(weighted);
}

/**
 * Enforces transparent, evidence-based seniority level guardrails across all 8 levels:
 * - STAFF / PRINCIPAL / DISTINGUISHED require unassisted architectural depth, multi-question
 *   evidence, and high technical + problem-solving scores.
 * - Low answer coverage automatically caps level and lowers assessment confidence.
 */
export function calibrateLevelAssessment(
  input: LevelCalibrationInput,
): CalibratedAssessment {
  const overallScore = computeWeightedRubricScore(input.rubric, input.domainId);
  const notes: string[] = [];
  const isFa = input.locale === "fa";

  const coverageRatio =
    input.totalQuestionsCount > 0
      ? input.answeredQuestionsCount / input.totalQuestionsCount
      : 0;

  let assessedLevel: SeniorityLevel = input.proposedLevel;
  let confidence: AssessmentConfidence = input.proposedConfidence;

  // Enforce DISTINGUISHED / PRINCIPAL gate
  if (assessedLevel === "DISTINGUISHED" || assessedLevel === "PRINCIPAL") {
    const meetsPrincipalCriteria =
      overallScore >= 93 &&
      input.rubric.technicalAccuracy >= 90 &&
      input.rubric.problemSolving >= 90 &&
      input.answeredQuestionsCount >= 4 &&
      input.evidenceCount >= 3 &&
      !input.assistedWithHints;

    if (!meetsPrincipalCriteria) {
      assessedLevel = "STAFF";
    }
  }

  // Enforce strict STAFF gate
  if (assessedLevel === "STAFF") {
    const meetsStaffCriteria =
      overallScore >= 88 &&
      input.rubric.technicalAccuracy >= 85 &&
      input.rubric.problemSolving >= 85 &&
      input.answeredQuestionsCount >= 3 &&
      input.evidenceCount >= 2 &&
      !input.assistedWithHints;

    if (!meetsStaffCriteria) {
      assessedLevel = "SENIOR";
      notes.push(
        isFa
          ? "سطح پیشنهادی به دلیل نیاز به شواهد عمیق‌تر معماری و پاسخ‌دهی مستقل در سطح سینیور تنظیم شد."
          : "Adjusted from Staff+ to Senior based on independent multi-question architectural depth.",
      );
    }
  }

  // Enforce LEAD gate
  if (assessedLevel === "LEAD") {
    const meetsLeadCriteria =
      overallScore >= 82 &&
      input.rubric.technicalAccuracy >= 78 &&
      input.rubric.problemSolving >= 78 &&
      input.answeredQuestionsCount >= 3;

    if (!meetsLeadCriteria) {
      assessedLevel = "SENIOR";
    }
  }

  // Enforce SENIOR gate
  if (assessedLevel === "SENIOR") {
    const meetsSeniorCriteria =
      overallScore >= 75 &&
      input.rubric.technicalAccuracy >= 72 &&
      input.rubric.problemSolving >= 72 &&
      input.answeredQuestionsCount >= 2;

    if (!meetsSeniorCriteria) {
      assessedLevel = "MID_LEVEL";
      notes.push(
        isFa
          ? "سطح پیشنهادی با توجه به پوشش سؤالات و امتیاز کلی در سطح میدلول تنظیم شد."
          : "Adjusted to Mid-Level based on overall performance and question coverage.",
      );
    }
  }

  // Enforce MID_LEVEL gate
  if (assessedLevel === "MID_LEVEL" && overallScore < 55) {
    assessedLevel = "JUNIOR";
    notes.push(
      isFa
        ? "با توجه به امتیاز کلی زیر ۵۵، سطح نهایی در رده جونیور تنظیم شد."
        : "Adjusted to Junior based on an overall score below 55.",
    );
  }

  // Coverage & hint-assistance confidence calibration
  if (input.answeredQuestionsCount === 0 || coverageRatio < 0.4) {
    confidence = "LOW";
    if (assessedLevel !== "JUNIOR" && assessedLevel !== "INTERN") {
      assessedLevel = "JUNIOR";
    }
    notes.push(
      isFa
        ? "تعداد کم پاسخ‌های ثبت‌شده باعث کاهش سطح اطمینان این ارزیابی شده است."
        : "Limited answer coverage lowers confidence in this assessment.",
    );
  } else if (coverageRatio < 0.75 || input.assistedWithHints) {
    if (confidence === "HIGH") {
      confidence = "MEDIUM";
    }
    if (input.assistedWithHints) {
      notes.push(
        isFa
          ? `در این جلسه از ${input.hintsUsedCount} راهنمای زنده استفاده شده است.`
          : `This session used ${input.hintsUsedCount} live hint(s).`,
      );
    }
  }

  return {
    overallScore,
    assessedLevel,
    confidence,
    calibrationNotes: notes,
  };
}
