import { describe, expect, it } from "vitest";
import {
  ENGINEERING_DOMAINS,
  FEATURED_LANDING_DOMAINS,
  getDomainById,
  getDomainRubric,
  isDomainId,
} from "@/config/domains";
import {
  PROGRAMMING_LANGUAGES,
  TAXONOMY_CATEGORIES,
  TAXONOMY_DOMAINS,
  TAXONOMY_TECHNOLOGIES,
  computeMultiDomainWeights,
  getTaxonomyCatalog,
  searchTaxonomyCatalog,
} from "@/config/taxonomy";
import {
  SENIORITY_META,
  SENIORITY_ORDER,
  estimateInterviewMinutes,
  getSeniorityStepperWindow,
} from "@/constants";
import {
  calibrateLevelAssessment,
  computeWeightedRubricScore,
} from "@/services/evaluation/level-assessment.service";
import { createInterviewSchema, seniorityLevelSchema } from "@/validators";

describe("PART 29 Engineering Domain & Technology Taxonomy", () => {
  it("defines 6 categories, 25 unique engineering domains, and 9 featured landing domains", () => {
    expect(TAXONOMY_CATEGORIES.length).toBe(6);
    expect(TAXONOMY_DOMAINS.length).toBe(25);
    expect(ENGINEERING_DOMAINS.length).toBe(25);
    expect(FEATURED_LANDING_DOMAINS.length).toBe(9);

    const uniqueIds = new Set(ENGINEERING_DOMAINS.map((d) => d.id));
    expect(uniqueIds.size).toBe(25);

    const validCategories = new Set(TAXONOMY_CATEGORIES.map((c) => c.slug));
    for (const domain of ENGINEERING_DOMAINS) {
      expect(validCategories.has(domain.categorySlug)).toBe(true);
      expect(domain.name.en.length).toBeGreaterThan(2);
      expect(domain.name.fa.length).toBeGreaterThan(2);
      expect(domain.stacks.length).toBeGreaterThanOrEqual(2);
      const weightSum =
        domain.rubric.weights.technicalAccuracy +
        domain.rubric.weights.problemSolving +
        domain.rubric.weights.codeQuality +
        domain.rubric.weights.communication;
      expect(Math.abs(weightSum - 1)).toBeLessThan(0.001);
    }
  });

  it("provides a 70+ programming language catalog separated from domains", () => {
    expect(PROGRAMMING_LANGUAGES.length).toBeGreaterThanOrEqual(70);
    const uniqueSlugs = new Set(PROGRAMMING_LANGUAGES.map((l) => l.slug));
    expect(uniqueSlugs.size).toBe(PROGRAMMING_LANGUAGES.length);

    for (const lang of PROGRAMMING_LANGUAGES) {
      expect(lang.domains.length).toBeGreaterThanOrEqual(1);
      for (const domId of lang.domains) {
        expect(isDomainId(domId)).toBe(true);
      }
    }
  });

  it("deduplicates canonical technologies and supports alias-aware search", () => {
    const catalog = getTaxonomyCatalog();
    const slugs = new Set(TAXONOMY_TECHNOLOGIES.map((t) => t.slug));
    expect(slugs.size).toBe(TAXONOMY_TECHNOLOGIES.length);
    expect(Object.keys(catalog.skillsBySlug).length).toBe(slugs.size);

    expect(searchTaxonomyCatalog("k8s")[0]?.skill.slug).toBe("kubernetes");
    expect(searchTaxonomyCatalog("pg")[0]?.skill.slug).toBe("postgresql");
    expect(searchTaxonomyCatalog("ts")[0]?.skill.slug).toBe("typescript");
    expect(searchTaxonomyCatalog("dp")[0]?.skill.slug).toBe("dynamic-programming");
    expect(searchTaxonomyCatalog("a11y")[0]?.skill.slug).toBe("accessibility");

    // Deprecated & legacy lifecycle metadata
    const angularJs = catalog.skillsBySlug["angularjs"];
    expect(angularJs?.lifecycle).toBe("DEPRECATED");
    expect(angularJs?.replacementSlug).toBe("angular");
  });

  it("computes exact proportional multi-domain question weights", () => {
    const weights = computeMultiDomainWeights(
      {
        frontend: ["React", "TypeScript", "Next.js"],
        algorithms: ["Dynamic Programming", "Trees & Graphs"],
        database: ["PostgreSQL", "Indexing"],
      },
      7,
    );

    expect(weights.length).toBe(3);
    const totalAllocated = weights.reduce((s, w) => s + w.allocatedQuestions, 0);
    expect(totalAllocated).toBe(7);
    expect(weights.every((w) => w.allocatedQuestions >= 1)).toBe(true);
  });

  it("supports all 8 seniority levels cleanly in schema, stepper window, and domain-rubric calibration", () => {
    expect(SENIORITY_ORDER).toEqual([
      "INTERN",
      "JUNIOR",
      "MID_LEVEL",
      "SENIOR",
      "LEAD",
      "STAFF",
      "PRINCIPAL",
      "DISTINGUISHED",
    ]);

    for (const level of SENIORITY_ORDER) {
      expect(seniorityLevelSchema.safeParse(level).success).toBe(true);
      expect(SENIORITY_META[level].label.en.length).toBeGreaterThan(2);
      expect(SENIORITY_META[level].label.fa.length).toBeGreaterThan(2);
      const window = getSeniorityStepperWindow(level);
      expect(window.length).toBe(4);
      expect(window).toContain(level);
    }

    // Domain-specific rubrics differ meaningfully between Database and Tech Leadership
    const dbRubric = getDomainRubric("database");
    const leadRubric = getDomainRubric("leadership");
    expect(dbRubric.weights.technicalAccuracy).toBeGreaterThan(
      leadRubric.weights.technicalAccuracy,
    );
    expect(leadRubric.weights.communication).toBeGreaterThan(
      dbRubric.weights.communication,
    );

    const scoreDb = computeWeightedRubricScore(
      { technicalAccuracy: 95, problemSolving: 85, codeQuality: 80, communication: 60 },
      "database",
    );
    const scoreLead = computeWeightedRubricScore(
      { technicalAccuracy: 95, problemSolving: 85, codeQuality: 80, communication: 60 },
      "leadership",
    );
    expect(scoreDb).toBeGreaterThan(scoreLead);

    // Assisted session cannot claim Principal/Staff
    const calibrated = calibrateLevelAssessment({
      proposedLevel: "PRINCIPAL",
      proposedConfidence: "HIGH",
      rubric: {
        technicalAccuracy: 95,
        problemSolving: 94,
        codeQuality: 92,
        communication: 90,
      },
      domainId: "architecture",
      answeredQuestionsCount: 5,
      totalQuestionsCount: 5,
      evidenceCount: 4,
      assistedWithHints: true,
      hintsUsedCount: 2,
      locale: "fa",
    });
    expect(calibrated.assessedLevel).toBe("SENIOR");
    expect(calibrated.confidence).toBe("MEDIUM");
  });

  it("validates multi-domain createInterviewSchema payloads and duration estimates", () => {
    const parsed = createInterviewSchema.safeParse({
      domain: "database",
      secondaryDomains: ["algorithms", "backend"],
      selectedSkillsByDomain: {
        database: ["PostgreSQL", "Indexing"],
        algorithms: ["Dynamic Programming"],
      },
      techStack: ["PostgreSQL", "Indexing", "Dynamic Programming"],
      targetLevel: "PRINCIPAL",
      mode: "STANDARD",
      questionCount: 7,
      language: "fa",
    });
    expect(parsed.success).toBe(true);
    expect(getDomainById("database").code).toBe("DB");
    expect(estimateInterviewMinutes(3)).toBe(10);
    expect(estimateInterviewMinutes(5)).toBe(20);
    expect(estimateInterviewMinutes(7)).toBe(30);
    expect(estimateInterviewMinutes(10)).toBe(45);
  });
});
