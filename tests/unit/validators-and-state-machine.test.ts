import { describe, expect, it } from "vitest";
import {
  aiEvaluationOutputSchema,
  aiQuestionSetSchema,
  createInterviewSchema,
  passwordPolicySchema,
  registerSchema,
} from "@/validators";
import {
  assertInterviewTransition,
  canTransitionInterviewStatus,
  isTerminalInterviewStatus,
} from "@/services/interview/state-machine";

describe("Validation Schemas", () => {
  it("enforces strong password policy", () => {
    expect(passwordPolicySchema.safeParse("weak").success).toBe(false);
    expect(passwordPolicySchema.safeParse("alllettersonly").success).toBe(false);
    expect(passwordPolicySchema.safeParse("NoSymbol123").success).toBe(false);
    expect(passwordPolicySchema.safeParse("StrongPass#2026").success).toBe(true);
  });

  it("validates registration and interview setup payloads", () => {
    expect(
      registerSchema.safeParse({
        name: "Ali Fotoohi",
        email: "ali@devdrill.dev",
        password: "StrongPass#2026",
        primaryDomain: "fullstack",
        language: "fa",
      }).success,
    ).toBe(true);

    expect(
      createInterviewSchema.safeParse({
        domain: "backend",
        techStack: ["Node.js", "PostgreSQL"],
        targetLevel: "SENIOR",
        mode: "STANDARD",
        questionCount: 5,
        language: "en",
      }).success,
    ).toBe(true);

    // Reject empty tech stack or out-of-range question count
    expect(
      createInterviewSchema.safeParse({
        domain: "backend",
        techStack: [],
        questionCount: 50,
      }).success,
    ).toBe(false);
  });

  it("rejects malformed AI structured responses", () => {
    expect(aiQuestionSetSchema.safeParse({ questions: [] }).success).toBe(false);
    expect(
      aiEvaluationOutputSchema.safeParse({
        overallScore: 150, // out of bounds
        assessedLevel: "GENIUS", // invalid enum
      }).success,
    ).toBe(false);
  });
});

describe("Interview State Machine", () => {
  it("allows valid lifecycle transitions", () => {
    expect(canTransitionInterviewStatus("CREATED", "PREPARING")).toBe(true);
    expect(canTransitionInterviewStatus("PREPARING", "IN_PROGRESS")).toBe(true);
    expect(canTransitionInterviewStatus("IN_PROGRESS", "EVALUATING")).toBe(true);
    expect(canTransitionInterviewStatus("EVALUATING", "COMPLETED")).toBe(true);
  });

  it("blocks invalid transitions and prevents restarting terminal sessions", () => {
    expect(canTransitionInterviewStatus("COMPLETED", "IN_PROGRESS")).toBe(false);
    expect(canTransitionInterviewStatus("CANCELLED", "IN_PROGRESS")).toBe(false);
    expect(canTransitionInterviewStatus("EXPIRED", "EVALUATING")).toBe(false);

    expect(() => assertInterviewTransition("COMPLETED", "IN_PROGRESS")).toThrow(
      /Cannot transition/,
    );
    expect(isTerminalInterviewStatus("COMPLETED")).toBe(true);
    expect(isTerminalInterviewStatus("IN_PROGRESS")).toBe(false);
  });
});
