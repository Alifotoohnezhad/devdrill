import "server-only";
import { getPrisma } from "@/lib/db";
import {
  assertResumeOwnership,
  assertSessionAccess,
  type RequestActor,
} from "@/lib/auth/session";
import { assertInterviewTransition } from "@/services/interview/state-machine";
import {
  runInterviewQuestionGeneration,
  runLiveHintGeneration,
} from "@/services/ai/interview-ai.service";
import {
  createAIStream,
  getPrimaryProviderOrThrow,
} from "@/lib/ai/provider";
import { buildFollowUpPrompt, type ResumePromptHighlights } from "@/lib/ai/prompts";
import { computeMultiDomainWeights } from "@/config/taxonomy";
import { detectResumeLanguageProfile } from "@/services/resume/pdf-text-normalizer";
import {
  finalizeUsage,
  refundUsage,
  reserveUsage,
} from "@/services/usage/usage.service";
import { wrapUntrustedContent } from "@/lib/security/sanitize";
import { recordAuditLog } from "@/services/auth/audit.service";
import { AppError } from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";
import { isDomainId } from "@/config/domains";
import type { DomainId, InterviewMode, Locale, SeniorityLevel } from "@/types";

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const STREAM_LOCK_TTL_MS = 45_000; // 45s safety cap for active AI stream

async function enforceSessionNotExpired(session: {
  id: string;
  status: string;
  expiresAt: Date | null;
}) {
  if (
    session.status === "IN_PROGRESS" &&
    session.expiresAt &&
    session.expiresAt <= new Date()
  ) {
    const prisma = getPrisma();
    await prisma.interviewSession
      .updateMany({
        where: { id: session.id, status: "IN_PROGRESS" },
        data: { status: "EXPIRED", activeStreamLockUntil: null },
      })
      .catch(() => undefined);

    throw new AppError(
      ERROR_CODES.SESSION_EXPIRED,
      "This interview session has expired after 24 hours of inactivity.",
      409,
    );
  }
}

export async function createInterviewSession(params: {
  actor: RequestActor;
  requestId: string;
  domain: DomainId;
  secondaryDomains?: DomainId[];
  selectedSpecializationSlug?: string | null;
  selectedLanguages?: string[];
  selectedSkillsByDomain?: Record<string, string[]>;
  techStack: string[];
  targetLevel: SeniorityLevel;
  mode: InterviewMode;
  questionCount: number;
  language: Locale;
  resumeId?: string | null;
  parentSessionId?: string | null;
  focusTopics?: string[];
}) {
  const prisma = getPrisma();

  let wrappedResumeData: string | undefined;
  let resumeHighlights: ResumePromptHighlights | undefined;
  let validatedResumeId: string | null = null;

  // Enforce Standard vs Resume-Based rules strictly on the server
  if (params.mode === "RESUME_BASED") {
    if (params.actor.kind !== "user") {
      throw new AppError(
        ERROR_CODES.UNAUTHORIZED,
        "Sign in to start a resume-based interview.",
        401,
      );
    }
    if (!params.resumeId) {
      throw new AppError(
        ERROR_CODES.RESUME_REQUIRED,
        "A valid uploaded resume is required for a Resume-Based interview.",
        400,
      );
    }
  }

  if (params.resumeId) {
    if (params.actor.kind !== "user") {
      throw new AppError(
        ERROR_CODES.FORBIDDEN,
        "Sign in to attach a private resume to an interview.",
        403,
      );
    }
    const resume = await assertResumeOwnership(
      params.resumeId,
      params.actor.userId,
    );
    if (
      resume.processingStatus !== "COMPLETED" ||
      resume.extractedText.trim().length < 40
    ) {
      throw new AppError(
        ERROR_CODES.RESUME_NOT_PROCESSED,
        "The selected resume has not finished processing or could not be read.",
        400,
      );
    }
    validatedResumeId = resume.id;
    wrappedResumeData = wrapUntrustedContent(
      "UNTRUSTED_RESUME_DATA",
      resume.extractedText,
      14_000,
    ).wrapped;
    const rawProjects = Array.isArray(resume.detectedProjects)
      ? (resume.detectedProjects as Array<{
          name?: string;
          summary?: string;
          technologies?: string[];
        }>)
      : [];
    resumeHighlights = {
      resumeLanguageProfile: detectResumeLanguageProfile(resume.extractedText),
      detectedSkills: resume.detectedSkills,
      detectedProjects: rawProjects,
    };
  }

  let validatedParentId: string | null = null;
  let effectiveFocusTopics = params.focusTopics ?? [];
  if (params.parentSessionId) {
    const parent = await assertSessionAccess(
      params.parentSessionId,
      params.actor,
    );
    validatedParentId = parent.id;
    if (effectiveFocusTopics.length === 0) {
      const parentReport = await prisma.evaluationReport.findUnique({
        where: { sessionId: parent.id },
        select: { weakTopics: true },
      });
      if (parentReport?.weakTopics.length) {
        effectiveFocusTopics = parentReport.weakTopics.slice(0, 6);
      }
    }
  }

  const sanitizedSkillsByDomain: Record<string, string[]> =
    params.selectedSkillsByDomain &&
    Object.keys(params.selectedSkillsByDomain).length > 0
      ? Object.fromEntries(
          Object.entries(params.selectedSkillsByDomain).filter(
            ([domId, skills]) => isDomainId(domId) && skills.length > 0,
          ),
        )
      : { [params.domain]: params.techStack };

  const domainWeights = computeMultiDomainWeights(
    sanitizedSkillsByDomain,
    params.questionCount,
  );

  const secondaryDomains = Array.from(
    new Set(
      (params.secondaryDomains ?? [])
        .concat(
          domainWeights
            .map((w) => w.domainId)
            .filter((d) => d !== params.domain),
        )
        .filter((d): d is DomainId => isDomainId(d) && d !== params.domain),
    ),
  );

  const now = new Date();
  const session = await prisma.interviewSession.create({
    data: {
      userId: params.actor.kind === "user" ? params.actor.userId : null,
      guestTokenHash:
        params.actor.kind === "guest" ? params.actor.guestTokenHash : null,
      resumeId: validatedResumeId,
      parentSessionId: validatedParentId,
      domain: params.domain,
      secondaryDomains,
      selectedSpecializationSlug: params.selectedSpecializationSlug ?? null,
      selectedLanguages: params.selectedLanguages ?? [],
      selectedSkillsByDomain: sanitizedSkillsByDomain as unknown as object,
      domainWeights: domainWeights as unknown as object,
      techStack: params.techStack,
      targetLevel: params.targetLevel,
      mode: params.mode,
      status: "PREPARING",
      language: params.language,
      questionCount: params.questionCount,
      focusTopics: effectiveFocusTopics,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    },
  });

  try {
    const generatedQuestions = await runInterviewQuestionGeneration({
      actor: params.actor,
      requestId: params.requestId,
      domain: params.domain,
      secondaryDomains,
      domainWeights,
      techStack: params.techStack,
      targetLevel: params.targetLevel,
      mode: params.mode,
      questionCount: params.questionCount,
      locale: params.language,
      focusTopics: effectiveFocusTopics,
      wrappedResumeData,
      resumeHighlights,
    });

    if (generatedQuestions.length !== params.questionCount) {
      throw new AppError(
        ERROR_CODES.AI_INVALID_OUTPUT,
        `AI returned ${generatedQuestions.length} questions instead of the requested ${params.questionCount}.`,
        502,
      );
    }

    const firstQuestion = generatedQuestions[0];
    if (!firstQuestion) {
      throw new AppError(
        ERROR_CODES.AI_INVALID_OUTPUT,
        "AI failed to generate interview questions.",
        502,
      );
    }

    assertInterviewTransition("PREPARING", "IN_PROGRESS");

    const startedSession = await prisma.$transaction(async (tx) => {
      const createdQuestions = [];
      for (let i = 0; i < generatedQuestions.length; i++) {
        const q = generatedQuestions[i];
        const row = await tx.interviewQuestion.create({
          data: {
            sessionId: session.id,
            questionText: q.questionText,
            questionType: q.questionType,
            difficulty: q.difficulty,
            topic: q.topic,
            expectedConcepts: q.expectedConcepts,
            orderIndex: i,
          },
        });
        createdQuestions.push(row);
      }

      await tx.interviewMessage.create({
        data: {
          sessionId: session.id,
          questionId: createdQuestions[0].id,
          role: "ASSISTANT",
          content: createdQuestions[0].questionText,
          orderIndex: 0,
          metadata: {
            questionIndex: 0,
            topic: createdQuestions[0].topic,
            isInitialQuestion: true,
          },
        },
      });

      return tx.interviewSession.update({
        where: { id: session.id },
        data: {
          status: "IN_PROGRESS",
          startedAt: new Date(),
          questionCount: createdQuestions.length,
          currentQuestionIndex: 0,
        },
        include: {
          questions: { orderBy: { orderIndex: "asc" } },
          messages: { orderBy: { orderIndex: "asc" } },
        },
      });
    });

    return startedSession;
  } catch (error) {
    await prisma.interviewSession
      .update({
        where: { id: session.id },
        data: { status: "FAILED" },
      })
      .catch(() => undefined);
    throw error;
  }
}

export async function getInterviewSessionDetails(
  sessionId: string,
  actor: RequestActor,
) {
  const checked = await assertSessionAccess(sessionId, actor);
  const prisma = getPrisma();

  // Auto-expire stale IN_PROGRESS sessions safely on load
  if (
    checked.status === "IN_PROGRESS" &&
    checked.expiresAt &&
    checked.expiresAt <= new Date()
  ) {
    await prisma.interviewSession
      .updateMany({
        where: { id: sessionId, status: "IN_PROGRESS" },
        data: { status: "EXPIRED", activeStreamLockUntil: null },
      })
      .catch(() => undefined);
  }

  const full = await prisma.interviewSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      userId: true,
      resumeId: true,
      parentSessionId: true,
      domain: true,
      secondaryDomains: true,
      selectedSpecializationSlug: true,
      selectedLanguages: true,
      selectedSkillsByDomain: true,
      domainWeights: true,
      techStack: true,
      targetLevel: true,
      assessedLevel: true,
      mode: true,
      status: true,
      language: true,
      questionCount: true,
      durationSeconds: true,
      currentQuestionIndex: true,
      assistedWithHints: true,
      hintsUsedCount: true,
      focusTopics: true,
      startedAt: true,
      completedAt: true,
      expiresAt: true,
      createdAt: true,
      updatedAt: true,
      questions: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          sessionId: true,
          questionText: true,
          questionType: true,
          difficulty: true,
          topic: true,
          orderIndex: true,
          createdAt: true,
        },
      },
      messages: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          sessionId: true,
          questionId: true,
          role: true,
          content: true,
          codeSnippet: true,
          metadata: true,
          orderIndex: true,
          createdAt: true,
        },
      },
      report: { select: { id: true, overallScore: true, assessedLevel: true } },
    },
  });

  if (!full) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Interview session not found.", 404);
  }
  return full;
}

export async function submitAnswerAndPrepareStream(params: {
  sessionId: string;
  actor: RequestActor;
  requestId: string;
  content: string;
  codeSnippet?: string | null;
  durationSeconds?: number;
  clientMessageId?: string;
  abortSignal?: AbortSignal;
}) {
  const session = await assertSessionAccess(params.sessionId, params.actor);
  await enforceSessionNotExpired(session);

  if (session.status !== "IN_PROGRESS") {
    throw new AppError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      `Cannot submit answers while session status is ${session.status}.`,
      409,
    );
  }

  const prisma = getPrisma();
  const now = new Date();

  // Deduplicate retried / double-clicked answer submissions via clientMessageId
  if (params.clientMessageId) {
    const existingMsg = await prisma.interviewMessage.findUnique({
      where: {
        sessionId_clientMessageId: {
          sessionId: session.id,
          clientMessageId: params.clientMessageId,
        },
      },
      select: { id: true },
    });
    if (existingMsg) {
      throw new AppError(
        ERROR_CODES.CONFLICT,
        "This answer was already submitted.",
        409,
      );
    }
  }

  // Acquire atomic per-session stream lock to prevent concurrent answer races & duplicate AI billing
  const lockAcquired = await prisma.interviewSession.updateMany({
    where: {
      id: session.id,
      status: "IN_PROGRESS",
      OR: [
        { activeStreamLockUntil: null },
        { activeStreamLockUntil: { lte: now } },
      ],
    },
    data: {
      activeStreamLockUntil: new Date(now.getTime() + STREAM_LOCK_TTL_MS),
    },
  });

  if (lockAcquired.count === 0) {
    throw new AppError(
      ERROR_CODES.CONCURRENT_REQUEST,
      "Another answer is currently being processed for this session. Please wait.",
      409,
    );
  }

  const releaseLock = async () => {
    await prisma.interviewSession
      .update({
        where: { id: session.id },
        data: { activeStreamLockUntil: null },
      })
      .catch(() => undefined);
  };

  try {
    const [questions, lastMessage] = await Promise.all([
      prisma.interviewQuestion.findMany({
        where: { sessionId: session.id },
        orderBy: { orderIndex: "asc" },
      }),
      prisma.interviewMessage.findFirst({
        where: { sessionId: session.id },
        orderBy: { orderIndex: "desc" },
        select: { orderIndex: true },
      }),
    ]);

    const currentIndex = Math.min(
      session.currentQuestionIndex,
      Math.max(0, questions.length - 1),
    );
    const currentQuestion = questions[currentIndex];
    if (!currentQuestion) {
      throw new AppError(
        ERROR_CODES.NOT_FOUND,
        "Active interview question not found.",
        404,
      );
    }

    const nextIndex = currentIndex + 1;
    const nextQuestion = questions[nextIndex];
    const nextOrderIndex = (lastMessage?.orderIndex ?? -1) + 1;

    const combinedAnswer = params.codeSnippet
      ? `${params.content}\n\n\`\`\`\n${params.codeSnippet}\n\`\`\``
      : params.content;

    const { wrapped, injectionSignalsDetected } = wrapUntrustedContent(
      "UNTRUSTED_CANDIDATE_ANSWER",
      combinedAnswer,
      10_000,
    );

    if (injectionSignalsDetected > 0) {
      await recordAuditLog({
        action: "SECURITY_PROMPT_INJECTION_DETECTED",
        userId: params.actor.kind === "user" ? params.actor.userId : null,
        metadata: {
          source: "interview_answer",
          sessionId: session.id,
          signalCount: injectionSignalsDetected,
        },
      });
    }

    // Persist candidate message deterministically inside a transaction BEFORE streaming AI reply
    await prisma.$transaction(async (tx) => {
      await tx.interviewMessage.create({
        data: {
          sessionId: session.id,
          questionId: currentQuestion.id,
          role: "USER",
          content: params.content,
          codeSnippet: params.codeSnippet || null,
          clientMessageId: params.clientMessageId ?? null,
          orderIndex: nextOrderIndex,
          metadata: { questionIndex: currentIndex },
        },
      });

      await tx.interviewSession.update({
        where: { id: session.id },
        data: {
          ...(typeof params.durationSeconds === "number"
            ? { durationSeconds: Math.max(session.durationSeconds, params.durationSeconds) }
            : {}),
          currentQuestionIndex: nextQuestion ? nextIndex : questions.length,
          expiresAt: new Date(Date.now() + SESSION_TTL_MS),
        },
      });
    });

    const provider = getPrimaryProviderOrThrow();
    const { ledgerId } = await reserveUsage({
      actor: params.actor,
      operation: "FOLLOW_UP",
      provider: provider.id,
      model: provider.modelName,
      requestId: params.requestId,
    });

    const domainId: DomainId = isDomainId(session.domain)
      ? session.domain
      : "fullstack";

    const { system, prompt } = buildFollowUpPrompt({
      domain: domainId,
      targetLevel: session.targetLevel,
      locale: session.language,
      questionText: currentQuestion.questionText,
      topic: currentQuestion.topic,
      expectedConcepts: currentQuestion.expectedConcepts,
      wrappedAnswer: wrapped,
      hasNextQuestion: Boolean(nextQuestion),
      nextQuestionText: nextQuestion?.questionText,
    });

    const assistantOrderIndex = nextOrderIndex + 1;

    if (params.abortSignal) {
      params.abortSignal.addEventListener("abort", () => {
        void releaseLock();
      });
    }

    try {
      const stream = createAIStream({
        system,
        prompt,
        operation: "FOLLOW_UP",
        abortSignal: params.abortSignal,
        async onFinish(usage) {
          try {
            const cleanReply = usage.text.trim();
            if (cleanReply.length > 0) {
              await prisma.interviewMessage
                .create({
                  data: {
                    sessionId: session.id,
                    questionId: nextQuestion?.id ?? currentQuestion.id,
                    role: "ASSISTANT",
                    content: cleanReply,
                    orderIndex: assistantOrderIndex,
                    metadata: {
                      questionIndex: nextQuestion ? nextIndex : currentIndex,
                      isFinalClosing: !nextQuestion,
                    },
                  },
                })
                .catch(() => undefined);

              await finalizeUsage({
                ledgerId,
                provider: usage.provider,
                model: usage.model,
                inputTokens: usage.inputTokens,
                outputTokens: usage.outputTokens,
              });
            } else {
              await refundUsage(ledgerId);
            }
          } catch {
            await refundUsage(ledgerId);
          } finally {
            await releaseLock();
          }
        },
      });

      return {
        stream,
        nextQuestionIndex: nextQuestion ? nextIndex : questions.length,
        isCompleteReady: !nextQuestion,
      };
    } catch (error) {
      await refundUsage(ledgerId);
      throw error;
    }
  } catch (error) {
    await releaseLock();
    throw error;
  }
}

export async function requestSessionHint(params: {
  sessionId: string;
  actor: RequestActor;
  requestId: string;
}) {
  const session = await assertSessionAccess(params.sessionId, params.actor);
  await enforceSessionNotExpired(session);
  if (session.status !== "IN_PROGRESS") {
    throw new AppError(
      ERROR_CODES.INVALID_STATE_TRANSITION,
      "Hints can only be requested during an active interview.",
      409,
    );
  }

  const prisma = getPrisma();
  const questions = await prisma.interviewQuestion.findMany({
    where: { sessionId: session.id },
    orderBy: { orderIndex: "asc" },
  });

  const safeIdx = Math.min(
    session.currentQuestionIndex,
    Math.max(0, questions.length - 1),
  );
  const question = questions[safeIdx];

  if (!question) {
    throw new AppError(ERROR_CODES.NOT_FOUND, "Active question not found.", 404);
  }

  const domainId: DomainId = isDomainId(session.domain)
    ? session.domain
    : "fullstack";

  let hintData: { hint: string; keyConceptsToMention: string[] };
  try {
    hintData = await runLiveHintGeneration({
      actor: params.actor,
      requestId: params.requestId,
      domain: domainId,
      locale: session.language,
      questionText: question.questionText,
      topic: question.topic,
      expectedConcepts: question.expectedConcepts,
    });
  } catch {
    // Resilient fallback using the question's persisted expected concepts so hints never fail mid-session
    const concepts = question.expectedConcepts.slice(0, 4);
    hintData = {
      hint:
        session.language === "fa"
          ? `در پاسخ به بخش «${question.topic}»، سعی کنید ساختار تصمیم‌گیری خود، لبه‌های مرزی (Edge Cases) و مفاهیم کلیدی زیر را با مثال عملی توضیح دهید.`
          : `For "${question.topic}", structure your answer around practical trade-offs, edge cases, and the core concepts listed below.`,
      keyConceptsToMention:
        concepts.length > 0 ? concepts : [question.topic],
    };
  }

  await prisma.interviewSession.update({
    where: { id: session.id },
    data: {
      assistedWithHints: true,
      hintsUsedCount: { increment: 1 },
    },
  });

  return {
    ...hintData,
    assistedWithHints: true,
    hintsUsedCount: session.hintsUsedCount + 1,
  };
}

/**
 * Persists elapsed active interview duration safely on heartbeat, page hide, or reconnect.
 */
export async function syncInterviewProgress(params: {
  sessionId: string;
  actor: RequestActor;
  durationSeconds: number;
}) {
  const session = await assertSessionAccess(params.sessionId, params.actor);
  await enforceSessionNotExpired(session);
  if (session.status !== "IN_PROGRESS") {
    return { id: session.id, durationSeconds: session.durationSeconds, status: session.status };
  }

  const clamped = Math.max(
    session.durationSeconds,
    Math.min(14_400, Math.round(params.durationSeconds)),
  );
  const prisma = getPrisma();
  await prisma.interviewSession.updateMany({
    where: { id: session.id, status: "IN_PROGRESS" },
    data: {
      durationSeconds: clamped,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    },
  });

  return { id: session.id, durationSeconds: clamped, status: session.status };
}

export async function cancelInterviewSession(
  sessionId: string,
  actor: RequestActor,
) {
  const session = await assertSessionAccess(sessionId, actor);
  assertInterviewTransition(session.status, "CANCELLED");

  const prisma = getPrisma();
  const updated = await prisma.interviewSession.updateMany({
    where: { id: session.id, status: session.status },
    data: { status: "CANCELLED", activeStreamLockUntil: null },
  });

  if (updated.count === 0) {
    throw new AppError(
      ERROR_CODES.CONFLICT,
      "Interview status changed concurrently. Please refresh.",
      409,
    );
  }

  return { id: session.id, status: "CANCELLED" as const };
}
