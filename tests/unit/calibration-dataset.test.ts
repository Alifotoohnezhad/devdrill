import { describe, expect, it } from "vitest";
import {
  calibrateLevelAssessment,
  type LevelCalibrationInput,
} from "@/services/evaluation/level-assessment.service";
import type { AssessmentConfidence, SeniorityLevel } from "@/types";

interface CalibrationCase {
  name: string;
  domain: string;
  input: LevelCalibrationInput;
  expectedLevel: SeniorityLevel;
  expectedMinScore: number;
  expectedMaxScore: number;
  expectedConfidence: AssessmentConfidence;
}

const CALIBRATION_DATASET: CalibrationCase[] = [
  {
    name: "Junior Frontend — basic React hooks, misses AbortController & memoization trade-offs",
    domain: "frontend",
    input: {
      proposedLevel: "MID_LEVEL",
      proposedConfidence: "MEDIUM",
      rubric: {
        technicalAccuracy: 48,
        problemSolving: 45,
        codeQuality: 52,
        communication: 60,
      },
      answeredQuestionsCount: 4,
      totalQuestionsCount: 5,
      evidenceCount: 3,
      assistedWithHints: false,
      hintsUsedCount: 0,
    },
    expectedLevel: "JUNIOR",
    expectedMinScore: 40,
    expectedMaxScore: 54,
    expectedConfidence: "MEDIUM",
  },
  {
    name: "Mid-Level Full-Stack — solid Next.js SSR & Zod, misses compound index selectivity",
    domain: "fullstack",
    input: {
      proposedLevel: "MID_LEVEL",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 74,
        problemSolving: 70,
        codeQuality: 76,
        communication: 80,
      },
      answeredQuestionsCount: 5,
      totalQuestionsCount: 5,
      evidenceCount: 4,
      assistedWithHints: false,
      hintsUsedCount: 0,
    },
    expectedLevel: "MID_LEVEL",
    expectedMinScore: 70,
    expectedMaxScore: 78,
    expectedConfidence: "HIGH",
  },
  {
    name: "Senior Backend — strong PostgreSQL isolation, idempotency, distributed rate limiting",
    domain: "backend",
    input: {
      proposedLevel: "SENIOR",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 85,
        problemSolving: 84,
        codeQuality: 82,
        communication: 86,
      },
      answeredQuestionsCount: 5,
      totalQuestionsCount: 5,
      evidenceCount: 4,
      assistedWithHints: false,
      hintsUsedCount: 0,
    },
    expectedLevel: "SENIOR",
    expectedMinScore: 80,
    expectedMaxScore: 88,
    expectedConfidence: "HIGH",
  },
  {
    name: "Staff DevOps/Systems — unassisted multi-region failover, zero-downtime migration & org trade-offs",
    domain: "devops",
    input: {
      proposedLevel: "STAFF",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 94,
        problemSolving: 92,
        codeQuality: 89,
        communication: 92,
      },
      answeredQuestionsCount: 5,
      totalQuestionsCount: 5,
      evidenceCount: 5,
      assistedWithHints: false,
      hintsUsedCount: 0,
    },
    expectedLevel: "STAFF",
    expectedMinScore: 90,
    expectedMaxScore: 96,
    expectedConfidence: "HIGH",
  },
  {
    name: "Hint-Assisted High Score — must NOT receive Staff level or High unassisted confidence",
    domain: "security",
    input: {
      proposedLevel: "STAFF",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 93,
        problemSolving: 91,
        codeQuality: 90,
        communication: 88,
      },
      answeredQuestionsCount: 5,
      totalQuestionsCount: 5,
      evidenceCount: 4,
      assistedWithHints: true,
      hintsUsedCount: 2,
    },
    expectedLevel: "SENIOR",
    expectedMinScore: 88,
    expectedMaxScore: 95,
    expectedConfidence: "MEDIUM",
  },
  {
    name: "Insufficient Evidence Staff Attempt — high scores but only 1 evidence citation",
    domain: "aiml",
    input: {
      proposedLevel: "STAFF",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 91,
        problemSolving: 90,
        codeQuality: 88,
        communication: 88,
      },
      answeredQuestionsCount: 4,
      totalQuestionsCount: 5,
      evidenceCount: 1,
      assistedWithHints: false,
      hintsUsedCount: 0,
    },
    expectedLevel: "SENIOR",
    expectedMinScore: 88,
    expectedMaxScore: 93,
    expectedConfidence: "HIGH",
  },
  {
    name: "Abandoned / Sparse Coverage — 1 of 5 answers must cap to JUNIOR + LOW confidence",
    domain: "gamedev",
    input: {
      proposedLevel: "SENIOR",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 82,
        problemSolving: 80,
        codeQuality: 78,
        communication: 80,
      },
      answeredQuestionsCount: 1,
      totalQuestionsCount: 5,
      evidenceCount: 1,
      assistedWithHints: false,
      hintsUsedCount: 0,
    },
    expectedLevel: "JUNIOR",
    expectedMinScore: 78,
    expectedMaxScore: 84,
    expectedConfidence: "LOW",
  },
];

describe("AI Level Assessment Calibration Dataset (4 Tiers x Multi-Domain)", () => {
  for (const tc of CALIBRATION_DATASET) {
    it(`${tc.name} [${tc.domain}]`, () => {
      const result = calibrateLevelAssessment(tc.input);
      expect(result.assessedLevel).toBe(tc.expectedLevel);
      expect(result.confidence).toBe(tc.expectedConfidence);
      expect(result.overallScore).toBeGreaterThanOrEqual(tc.expectedMinScore);
      expect(result.overallScore).toBeLessThanOrEqual(tc.expectedMaxScore);
    });
  }
});
