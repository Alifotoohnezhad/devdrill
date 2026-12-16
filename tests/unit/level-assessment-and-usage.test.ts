import { describe, expect, it } from "vitest";
import {
  calibrateLevelAssessment,
  computeWeightedRubricScore,
} from "@/services/evaluation/level-assessment.service";
import { estimateCostUsd } from "@/services/usage/usage.service";

describe("Level Assessment Calibration", () => {
  it("computes weighted 4-pillar rubric score accurately", () => {
    const score = computeWeightedRubricScore({
      technicalAccuracy: 90,
      problemSolving: 80,
      codeQuality: 85,
      communication: 70,
    });
    // 90*0.35 + 80*0.30 + 85*0.20 + 70*0.15 = 31.5 + 24 + 17 + 10.5 = 83
    expect(score).toBe(83);
  });

  it("refuses STAFF level if session was assisted with hints or lacks multi-question evidence", () => {
    const assistedResult = calibrateLevelAssessment({
      proposedLevel: "STAFF",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 95,
        problemSolving: 92,
        codeQuality: 90,
        communication: 90,
      },
      answeredQuestionsCount: 5,
      totalQuestionsCount: 5,
      evidenceCount: 4,
      assistedWithHints: true,
      hintsUsedCount: 2,
    });

    expect(assistedResult.assessedLevel).toBe("SENIOR");
    expect(assistedResult.confidence).toBe("MEDIUM");
    expect(assistedResult.calibrationNotes.length).toBeGreaterThan(0);
  });

  it("grants STAFF only when all unassisted multi-question criteria are met", () => {
    const result = calibrateLevelAssessment({
      proposedLevel: "STAFF",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 92,
        problemSolving: 91,
        codeQuality: 88,
        communication: 90,
      },
      answeredQuestionsCount: 5,
      totalQuestionsCount: 5,
      evidenceCount: 3,
      assistedWithHints: false,
      hintsUsedCount: 0,
    });

    expect(result.assessedLevel).toBe("STAFF");
    expect(result.confidence).toBe("HIGH");
    expect(result.overallScore).toBeGreaterThanOrEqual(88);
  });

  it("caps level to JUNIOR with LOW confidence when answer coverage is very low", () => {
    const result = calibrateLevelAssessment({
      proposedLevel: "SENIOR",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 80,
        problemSolving: 80,
        codeQuality: 80,
        communication: 80,
      },
      answeredQuestionsCount: 1,
      totalQuestionsCount: 5,
      evidenceCount: 1,
      assistedWithHints: false,
      hintsUsedCount: 0,
    });

    expect(result.assessedLevel).toBe("JUNIOR");
    expect(result.confidence).toBe("LOW");
  });
});

describe("Usage Cost Estimation", () => {
  it("calculates estimated USD cost from server-tracked token counts", () => {
    const cost = estimateCostUsd("gemini-2.5-flash", 10_000, 2_000);
    // (10000/1e6)*0.15 + (2000/1e6)*0.60 = 0.0015 + 0.0012 = 0.0027
    expect(cost).toBeCloseTo(0.0027, 6);
  });
});
