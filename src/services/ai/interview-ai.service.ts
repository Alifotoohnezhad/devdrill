import "server-only";
import {
  aiEvaluationOutputSchema,
  aiHintSchema,
  aiQuestionSetSchema,
  aiResumeAnalysisSchema,
} from "@/validators";
import {
  buildEvaluationPrompt,
  buildHintPrompt,
  buildQuestionGenerationPrompt,
  buildResumeATSPrompt,
  type DomainWeightDirective,
  type ResumePromptHighlights,
} from "@/lib/ai/prompts";
import {
  generateStructuredAI,
  getPrimaryProviderOrThrow,
} from "@/lib/ai/provider";
import {
  finalizeUsage,
  refundUsage,
  reserveUsage,
} from "@/services/usage/usage.service";
import type { RequestActor } from "@/lib/auth/session";
import type { DomainId, InterviewMode, Locale, SeniorityLevel } from "@/types";

export async function runInterviewQuestionGeneration(params: {
  actor: RequestActor;
  requestId: string;
  domain: DomainId;
  secondaryDomains?: DomainId[];
  domainWeights?: DomainWeightDirective[];
  techStack: string[];
  targetLevel: SeniorityLevel;
  mode: InterviewMode;
  questionCount: number;
  locale: Locale;
  focusTopics?: string[];
  wrappedResumeData?: string;
  resumeHighlights?: ResumePromptHighlights;
}) {
  const provider = getPrimaryProviderOrThrow();
  const operation =
    params.mode === "WEAK_TOPICS"
      ? "WEAK_TOPIC_GENERATION"
      : "INTERVIEW_GENERATION";

  const { ledgerId } = await reserveUsage({
    actor: params.actor,
    operation,
    provider: provider.id,
    model: provider.modelName,
    requestId: params.requestId,
  });

  try {
    const { system, prompt } = buildQuestionGenerationPrompt({
      domain: params.domain,
      secondaryDomains: params.secondaryDomains,
      domainWeights: params.domainWeights,
      techStack: params.techStack,
      targetLevel: params.targetLevel,
      mode: params.mode,
      questionCount: params.questionCount,
      locale: params.locale,
      focusTopics: params.focusTopics,
      wrappedResumeData: params.wrappedResumeData,
      resumeHighlights: params.resumeHighlights,
    });

    const result = await generateStructuredAI({
      schema: aiQuestionSetSchema.refine(
        (val) => val.questions.length >= params.questionCount,
        {
          message: `Expected at least ${params.questionCount} generated questions.`,
        },
      ),
      system,
      prompt,
      operation,
      requestId: params.requestId,
      userId: params.actor.kind === "user" ? params.actor.userId : undefined,
    });

    await finalizeUsage({
      ledgerId,
      provider: result.provider,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });

    return result.data.questions.slice(0, params.questionCount);
  } catch (error) {
    await refundUsage(ledgerId);
    throw error;
  }
}

export async function runLiveHintGeneration(params: {
  actor: RequestActor;
  requestId: string;
  domain: DomainId;
  locale: Locale;
  questionText: string;
  topic: string;
  expectedConcepts: string[];
}) {
  const provider = getPrimaryProviderOrThrow();
  const { ledgerId } = await reserveUsage({
    actor: params.actor,
    operation: "HINT",
    provider: provider.id,
    model: provider.modelName,
    requestId: params.requestId,
  });

  try {
    const { system, prompt } = buildHintPrompt({
      domain: params.domain,
      locale: params.locale,
      questionText: params.questionText,
      topic: params.topic,
      expectedConcepts: params.expectedConcepts,
    });

    const result = await generateStructuredAI({
      schema: aiHintSchema,
      system,
      prompt,
      operation: "HINT",
      requestId: params.requestId,
      userId: params.actor.kind === "user" ? params.actor.userId : undefined,
      timeoutMs: 15_000,
    });

    await finalizeUsage({
      ledgerId,
      provider: result.provider,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });

    return result.data;
  } catch (error) {
    await refundUsage(ledgerId);
    throw error;
  }
}

export async function runResumeATSAnalysis(params: {
  actor: RequestActor;
  requestId: string;
  targetDomain: DomainId;
  locale: Locale;
  resumeLanguageProfile?: "persian" | "english" | "bilingual";
  wrappedResumeData: string;
}) {
  const provider = getPrimaryProviderOrThrow();
  const { ledgerId } = await reserveUsage({
    actor: params.actor,
    operation: "ATS_EVALUATION",
    provider: provider.id,
    model: provider.modelName,
    requestId: params.requestId,
  });

  try {
    const { system, prompt } = buildResumeATSPrompt({
      targetDomain: params.targetDomain,
      locale: params.locale,
      resumeLanguageProfile: params.resumeLanguageProfile,
      wrappedResumeData: params.wrappedResumeData,
    });

    const result = await generateStructuredAI({
      schema: aiResumeAnalysisSchema,
      system,
      prompt,
      operation: "ATS_EVALUATION",
      requestId: params.requestId,
      userId: params.actor.kind === "user" ? params.actor.userId : undefined,
      timeoutMs: 30_000,
    });

    await finalizeUsage({
      ledgerId,
      provider: result.provider,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });

    return result.data;
  } catch (error) {
    await refundUsage(ledgerId);
    throw error;
  }
}

export async function runInterviewEvaluationAI(params: {
  actor: RequestActor;
  requestId: string;
  domain: DomainId;
  secondaryDomains?: DomainId[];
  techStack: string[];
  targetLevel: SeniorityLevel;
  locale: Locale;
  assistedWithHints: boolean;
  hintsUsedCount: number;
  transcriptText: string;
}) {
  const provider = getPrimaryProviderOrThrow();
  const { ledgerId } = await reserveUsage({
    actor: params.actor,
    operation: "INTERVIEW_EVALUATION",
    provider: provider.id,
    model: provider.modelName,
    requestId: params.requestId,
  });

  try {
    const { system, prompt } = buildEvaluationPrompt({
      domain: params.domain,
      secondaryDomains: params.secondaryDomains,
      techStack: params.techStack,
      targetLevel: params.targetLevel,
      locale: params.locale,
      assistedWithHints: params.assistedWithHints,
      hintsUsedCount: params.hintsUsedCount,
      transcriptText: params.transcriptText,
    });

    const result = await generateStructuredAI({
      schema: aiEvaluationOutputSchema,
      system,
      prompt,
      operation: "INTERVIEW_EVALUATION",
      requestId: params.requestId,
      userId: params.actor.kind === "user" ? params.actor.userId : undefined,
      timeoutMs: 40_000,
    });

    await finalizeUsage({
      ledgerId,
      provider: result.provider,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });

    return result.data;
  } catch (error) {
    await refundUsage(ledgerId);
    throw error;
  }
}
