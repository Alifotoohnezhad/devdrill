import "server-only";
import { getPrisma } from "@/lib/db";
import { assertSessionAccess, type RequestActor } from "@/lib/auth/session";
import { assertInterviewTransition } from "@/services/interview/state-machine";
import { runInterviewEvaluationAI } from "@/services/ai/interview-ai.service";
import { calibrateLevelAssessment } from "@/services/evaluation/level-assessment.service";
import { renderBilingualReportPdf } from "@/services/evaluation/pdf-report.service";
import {
  applyLocalizedContentToReviews,
  extractBaseLocalizedContent,
  resolveLocalizedReportContent,
} from "@/services/evaluation/report-translation.service";
import { createInterviewSession } from "@/services/interview/interview.service";
import { wrapUntrustedContent } from "@/lib/security/sanitize";
import { AppError, createRequestId } from "@/lib/utils/api-response";
import { ERROR_CODES, EVALUATION_RUBRIC_VERSION } from "@/constants";
import { isDomainId } from "@/config/domains";
import type {
  DomainId,
  DomainScoreBreakdown,
  Locale,
  QuestionFeedback,
} from "@/types";

export async function evaluateInterviewSession(params: {
  sessionId: string;
  actor: RequestActor;
  requestId: string;
  durationSeconds?: number;
}) {
  const session = await assertSessionAccess(params.sessionId, params.actor);
  const prisma = getPrisma();

  // Prevent duplicate reports: return existing report idempotently if already evaluated
  const existingReport = await prisma.evaluationReport.findUnique({
    where: { sessionId: session.id },
    include: { questionEvaluations: { orderBy: { questionIndex: "asc" } } },
  });

  if (existingReport) {
    return existingReport;
  }

  // Recover stale EVALUATING lock if a previous serverless invocation crashed (> 3 minutes ago)
  if (session.status === "EVALUATING") {
    const staleThreshold = new Date(Date.now() - 3 * 60 * 1000);
    await prisma.interviewSession.updateMany({
      where: {
        id: session.id,
        status: "EVALUATING",
        updatedAt: { lt: staleThreshold },
      },
      data: { status: "IN_PROGRESS" },
    });
  } else {
    assertInterviewTransition(session.status, "EVALUATING");
  }

  const safeDuration =
    typeof params.durationSeconds === "number"
      ? Math.max(session.durationSeconds, Math.min(14_400, Math.round(params.durationSeconds)))
      : session.durationSeconds;

  // Atomic CAS transition prevents two concurrent evaluation calls from double-charging AI
  const claimed = await prisma.interviewSession.updateMany({
    where: { id: session.id, status: "IN_PROGRESS" },
    data: {
      status: "EVALUATING",
      activeStreamLockUntil: null,
      durationSeconds: safeDuration,
    },
  });

  if (claimed.count === 0) {
    const concurrentReport = await prisma.evaluationReport.findUnique({
      where: { sessionId: session.id },
      include: { questionEvaluations: { orderBy: { questionIndex: "asc" } } },
    });
    if (concurrentReport) return concurrentReport;
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Evaluation is already in progress for this session.",
      409,
    );
  }

  try {
    const [questions, messages] = await Promise.all([
      prisma.interviewQuestion.findMany({
        where: { sessionId: session.id },
        orderBy: { orderIndex: "asc" },
      }),
      prisma.interviewMessage.findMany({
        where: { sessionId: session.id },
        orderBy: { orderIndex: "asc" },
      }),
    ]);

    const userAnswersByQuestion = new Map<string, string[]>();
    let answeredQuestionsCount = 0;

    for (const msg of messages) {
      if (msg.role === "USER") {
        const key = msg.questionId ?? "general";
        const arr = userAnswersByQuestion.get(key) ?? [];
        const text = msg.codeSnippet
          ? `${msg.content}\n[CODE]:\n${msg.codeSnippet}`
          : msg.content;
        arr.push(text);
        userAnswersByQuestion.set(key, arr);
      }
    }

    const transcriptLines: string[] = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const answers = userAnswersByQuestion.get(q.id) ?? [];
      if (answers.length > 0) answeredQuestionsCount++;
      const wrappedAns =
        answers.length > 0
          ? wrapUntrustedContent(
              "UNTRUSTED_CANDIDATE_ANSWER",
              answers.join("\n---\n"),
              4000,
            ).wrapped
          : "[NO ANSWER SUBMITTED]";

      transcriptLines.push(
        `### Question ${i} (Topic: ${q.topic}, Difficulty: ${q.difficulty})\nPrompt: ${q.questionText}\nExpected Concepts: ${q.expectedConcepts.join(", ")}\nCandidate Response:\n${wrappedAns}`,
      );
    }

    const domainId: DomainId = isDomainId(session.domain)
      ? session.domain
      : "fullstack";

    const secondaryDomains: DomainId[] = (session.secondaryDomains ?? []).filter(
      (d): d is DomainId => isDomainId(d),
    );

    const aiEval = await runInterviewEvaluationAI({
      actor: params.actor,
      requestId: params.requestId,
      domain: domainId,
      secondaryDomains,
      techStack: session.techStack,
      targetLevel: session.targetLevel,
      locale: session.language,
      assistedWithHints: session.assistedWithHints,
      hintsUsedCount: session.hintsUsedCount,
      transcriptText: transcriptLines.join("\n\n"),
    });

    const calibrated = calibrateLevelAssessment({
      proposedLevel: aiEval.assessedLevel,
      proposedConfidence: aiEval.confidence,
      rubric: aiEval.rubric,
      domainId,
      answeredQuestionsCount,
      totalQuestionsCount: questions.length,
      evidenceCount: aiEval.evidence.length,
      assistedWithHints: session.assistedWithHints,
      hintsUsedCount: session.hintsUsedCount,
      locale: session.language,
    });

    const enrichedReviews: QuestionFeedback[] = aiEval.questionReviews.map(
      (rev, idx) => {
        const matchedQ = questions[rev.questionIndex] ?? questions[idx];
        const candidateAns = matchedQ
          ? (userAnswersByQuestion.get(matchedQ.id) ?? []).join("\n\n")
          : "";
        return {
          questionIndex: matchedQ ? matchedQ.orderIndex : idx,
          questionId: matchedQ?.id,
          domainId:
            rev.domainId && isDomainId(rev.domainId) ? rev.domainId : domainId,
          topic: rev.topic || matchedQ?.topic || "General",
          question: matchedQ?.questionText ?? `Question ${idx + 1}`,
          userAnswer: candidateAns,
          idealAnswer: rev.idealAnswer,
          critique: rev.critique,
          evidenceReferences: rev.evidenceReferences,
          improvementSuggestions: rev.improvementSuggestions,
          score: rev.score,
          technicalCorrectness: rev.technicalCorrectness,
          reasoning: rev.reasoning,
          completeness: rev.completeness,
          codeQuality: rev.codeQuality,
          communication: rev.communication,
        };
      },
    );

    // Compute per-domain scores when multiple domains were evaluated
    const skillsMap =
      session.selectedSkillsByDomain &&
      typeof session.selectedSkillsByDomain === "object"
        ? (session.selectedSkillsByDomain as Record<string, string[]>)
        : {};
    const domainBucket = new Map<string, number[]>();
    for (const rev of enrichedReviews) {
      const dKey = rev.domainId ?? domainId;
      const arr = domainBucket.get(dKey) ?? [];
      arr.push(rev.score * 10);
      domainBucket.set(dKey, arr);
    }
    const domainScores: DomainScoreBreakdown[] = Array.from(
      domainBucket.entries(),
    ).map(([dId, scores]) => ({
      domainId: dId,
      score: Math.round(scores.reduce((s, v) => s + v, 0) / scores.length),
      questionCount: scores.length,
      skillsCovered: skillsMap[dId] ?? [],
    }));

    const finalLevelSummary =
      calibrated.calibrationNotes.length > 0
        ? `${aiEval.levelSummary}\n\n${calibrated.calibrationNotes.join(" ")}`
        : aiEval.levelSummary;

    assertInterviewTransition("EVALUATING", "COMPLETED");

    const initialLocalizedCache = {
      [session.language]: extractBaseLocalizedContent({
        levelSummary: finalLevelSummary,
        nextLevelAdvice: aiEval.nextLevelAdvice,
        strengths: aiEval.strengths,
        weakTopics: aiEval.weakTopics,
        evidence: aiEval.evidence,
        recommendedNextSkills: aiEval.recommendedNextSkills,
        practiceRecommendations: aiEval.practiceRecommendations,
        questionReviews: enrichedReviews,
      }),
    };

    const savedReport = await prisma.$transaction(async (tx) => {
      const report = await tx.evaluationReport.create({
        data: {
          sessionId: session.id,
          overallScore: calibrated.overallScore,
          assessedLevel: calibrated.assessedLevel,
          confidence: calibrated.confidence,
          levelSummary: finalLevelSummary,
          nextLevelAdvice: aiEval.nextLevelAdvice,
          technicalAccuracy: aiEval.rubric.technicalAccuracy,
          problemSolving: aiEval.rubric.problemSolving,
          codeQuality: aiEval.rubric.codeQuality,
          communication: aiEval.rubric.communication,
          strengths: aiEval.strengths,
          weakTopics: aiEval.weakTopics,
          evidence: aiEval.evidence,
          recommendedNextSkills: aiEval.recommendedNextSkills,
          practiceRecommendations: aiEval.practiceRecommendations,
          questionReviews: enrichedReviews as unknown as object,
          domainScores: domainScores as unknown as object,
          localizedContent: initialLocalizedCache as unknown as object,
          assistedWithHints: session.assistedWithHints,
          evaluationVersion: EVALUATION_RUBRIC_VERSION,
        },
      });

      if (enrichedReviews.length > 0) {
        await tx.questionEvaluation.createMany({
          data: enrichedReviews.map((review) => ({
            reportId: report.id,
            questionId: review.questionId ?? null,
            questionIndex: review.questionIndex,
            score: review.score,
            technicalCorrectness: review.technicalCorrectness,
            reasoning: review.reasoning,
            completeness: review.completeness,
            codeQuality: review.codeQuality,
            communication: review.communication,
            evidenceReferences: review.evidenceReferences,
            feedback: review.critique.join(" "),
            improvementSuggestions: review.improvementSuggestions,
            idealAnswer: review.idealAnswer,
          })),
        });
      }

      await tx.interviewSession.update({
        where: { id: session.id },
        data: {
          status: "COMPLETED",
          assessedLevel: calibrated.assessedLevel,
          completedAt: new Date(),
        },
      });

      return tx.evaluationReport.findUniqueOrThrow({
        where: { id: report.id },
        include: { questionEvaluations: { orderBy: { questionIndex: "asc" } } },
      });
    });

    return savedReport;
  } catch (error) {
    // Revert back to IN_PROGRESS so user can retry evaluation safely
    await prisma.interviewSession
      .update({
        where: { id: session.id },
        data: { status: "IN_PROGRESS" },
      })
      .catch(() => undefined);
    throw error;
  }
}

export async function getEvaluationReportDetails(
  sessionId: string,
  actor: RequestActor,
) {
  const session = await assertSessionAccess(sessionId, actor);
  const prisma = getPrisma();

  const report = await prisma.evaluationReport.findUnique({
    where: { sessionId: session.id },
    include: {
      questionEvaluations: { orderBy: { questionIndex: "asc" } },
    },
  });

  if (!report) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "Evaluation report not found for this session.",
      404,
    );
  }

  // If this was a Weak-Topic Practice child session, load parent score for comparison
  let parentComparison: {
    parentSessionId: string;
    previousOverallScore: number;
    previousAssessedLevel: string;
    scoreDelta: number;
  } | null = null;

  if (session.parentSessionId) {
    const parentReport = await prisma.evaluationReport.findUnique({
      where: { sessionId: session.parentSessionId },
      select: { overallScore: true, assessedLevel: true },
    });
    if (parentReport) {
      parentComparison = {
        parentSessionId: session.parentSessionId,
        previousOverallScore: parentReport.overallScore,
        previousAssessedLevel: parentReport.assessedLevel,
        scoreDelta: report.overallScore - parentReport.overallScore,
      };
    }
  }

  return {
    session,
    report,
    parentComparison,
  };
}

/**
 * Loads an evaluation report and ensures all human-readable narrative fields
 * strictly match `targetLocale` (serving from PostgreSQL cache when available,
 * or translating & caching once on demand).
 */
export async function getLocalizedEvaluationReportDetails(
  sessionId: string,
  actor: RequestActor,
  targetLocale?: Locale,
  requestId: string = createRequestId(),
) {
  const { session, report, parentComparison } =
    await getEvaluationReportDetails(sessionId, actor);

  const effectiveLocale: Locale = targetLocale ?? session.language;
  const originalReviews = Array.isArray(report.questionReviews)
    ? (report.questionReviews as unknown as QuestionFeedback[])
    : [];

  const baseContent = extractBaseLocalizedContent({
    levelSummary: report.levelSummary,
    nextLevelAdvice: report.nextLevelAdvice,
    strengths: report.strengths,
    weakTopics: report.weakTopics,
    evidence: report.evidence,
    recommendedNextSkills: report.recommendedNextSkills,
    practiceRecommendations: report.practiceRecommendations,
    questionReviews: originalReviews,
  });

  const localized = await resolveLocalizedReportContent({
    reportId: report.id,
    baseContent,
    rawLocalizedCache: report.localizedContent,
    targetLocale: effectiveLocale,
    requestId,
    userId: actor.kind === "user" ? actor.userId : undefined,
  });

  const localizedReviews = applyLocalizedContentToReviews(
    originalReviews,
    localized.questionReviews,
  );

  return {
    session,
    locale: effectiveLocale,
    parentComparison,
    report: {
      ...report,
      levelSummary: localized.levelSummary,
      nextLevelAdvice: localized.nextLevelAdvice,
      strengths: localized.strengths,
      weakTopics: localized.weakTopics,
      evidence: localized.evidence,
      recommendedNextSkills: localized.recommendedNextSkills,
      practiceRecommendations: localized.practiceRecommendations,
      questionReviews: localizedReviews,
    },
  };
}

export async function startWeakTopicPracticeFromReport(params: {
  sourceSessionId: string;
  actor: RequestActor;
  requestId: string;
}) {
  const { session, report } = await getEvaluationReportDetails(
    params.sourceSessionId,
    params.actor,
  );

  const prioritizedTopics =
    report.weakTopics.length > 0
      ? report.weakTopics.slice(0, 5)
      : session.techStack.slice(0, 3);

  const domainId: DomainId = isDomainId(session.domain)
    ? session.domain
    : "fullstack";

  return createInterviewSession({
    actor: params.actor,
    requestId: params.requestId,
    domain: domainId,
    techStack: session.techStack,
    targetLevel: session.targetLevel,
    mode: "WEAK_TOPICS",
    questionCount: Math.max(3, Math.min(5, prioritizedTopics.length + 1)),
    language: session.language,
    parentSessionId: session.id,
    focusTopics: prioritizedTopics,
  });
}

/**
 * Generates a real bilingual (English LTR + Persian RTL with Vazirmatn TTF & shaping)
 * binary PDF report protected by server-side session ownership checks.
 */
export async function generateReportPdfBytes(
  sessionId: string,
  actor: RequestActor,
  preferredLocale?: Locale,
  requestId: string = createRequestId(),
): Promise<{ bytes: Uint8Array; locale: Locale }> {
  const { session, report, locale } =
    await getLocalizedEvaluationReportDetails(
      sessionId,
      actor,
      preferredLocale,
      requestId,
    );

  const bytes = await renderBilingualReportPdf({
    sessionId: session.id,
    domain: session.domain,
    techStack: session.techStack,
    createdAt: report.createdAt,
    locale,
    overallScore: report.overallScore,
    assessedLevel: report.assessedLevel,
    confidence: report.confidence,
    levelSummary: report.levelSummary,
    nextLevelAdvice: report.nextLevelAdvice,
    technicalAccuracy: report.technicalAccuracy,
    problemSolving: report.problemSolving,
    codeQuality: report.codeQuality,
    communication: report.communication,
    strengths: report.strengths,
    weakTopics: report.weakTopics,
    evidence: report.evidence,
    recommendedNextSkills: report.recommendedNextSkills,
    practiceRecommendations: report.practiceRecommendations,
    questionReviews: report.questionReviews,
    assistedWithHints: report.assistedWithHints,
    evaluationVersion: report.evaluationVersion,
  });

  return { bytes, locale };
}
