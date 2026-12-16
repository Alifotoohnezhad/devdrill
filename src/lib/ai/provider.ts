import "server-only";
import { generateText, streamText, type LanguageModel } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import type { z } from "zod";
import { getServerEnv } from "@/config/environment";
import { ERROR_CODES, OPERATION_TOKEN_CAPS } from "@/constants";
import { AppError } from "@/lib/utils/api-response";
import { logger } from "@/lib/logging/logger";
import type { UsageOperation } from "@/types";

export type ProviderId = "gemini" | "groq";

export interface AIProviderAdapter {
  readonly id: ProviderId;
  readonly modelName: string;
  isConfigured(): boolean;
  getModel(): LanguageModel;
}

class GeminiProvider implements AIProviderAdapter {
  public readonly id: ProviderId = "gemini";
  public readonly modelName: string;
  private readonly apiKey: string | undefined;

  constructor() {
    const env = getServerEnv();
    this.apiKey = env.GEMINI_API_KEY;
    this.modelName = env.GEMINI_MODEL;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  getModel(): LanguageModel {
    if (!this.apiKey) {
      throw new AppError(
        ERROR_CODES.AI_PROVIDER_NOT_CONFIGURED,
        "GEMINI_API_KEY is not configured.",
        503,
      );
    }
    const google = createGoogleGenerativeAI({ apiKey: this.apiKey });
    return google(this.modelName);
  }
}

class GroqProvider implements AIProviderAdapter {
  public readonly id: ProviderId = "groq";
  public readonly modelName: string;
  private readonly apiKey: string | undefined;

  constructor() {
    const env = getServerEnv();
    this.apiKey = env.GROQ_API_KEY;
    this.modelName = env.GROQ_MODEL;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  getModel(): LanguageModel {
    if (!this.apiKey) {
      throw new AppError(
        ERROR_CODES.AI_PROVIDER_NOT_CONFIGURED,
        "GROQ_API_KEY is not configured.",
        503,
      );
    }
    const groq = createGroq({ apiKey: this.apiKey });
    return groq(this.modelName);
  }
}

export function getConfiguredProviders(): AIProviderAdapter[] {
  const env = getServerEnv();
  const gemini = new GeminiProvider();
  const groq = new GroqProvider();

  const ordered: AIProviderAdapter[] =
    env.AI_PRIMARY_PROVIDER === "groq" ? [groq, gemini] : [gemini, groq];

  return ordered.filter((p) => p.isConfigured());
}

export function getPrimaryProviderOrThrow(): AIProviderAdapter {
  const configured = getConfiguredProviders();
  if (configured.length === 0) {
    throw new AppError(
      ERROR_CODES.AI_PROVIDER_NOT_CONFIGURED,
      "No AI provider API key is configured. Add GEMINI_API_KEY or GROQ_API_KEY to .env.",
      503,
    );
  }
  return configured[0];
}

/**
 * Extracts valid JSON from LLM text output (handles fenced ```json blocks cleanly).
 */
export function extractJsonFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Model response did not contain a JSON object.");
  }

  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

function backoffDelayMs(attempt: number): number {
  const base = 400 * Math.pow(2, attempt);
  const jitter = Math.floor(Math.random() * 250);
  return base + jitter;
}

function shouldFailoverImmediately(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError" || error.name === "AbortError") {
    return true;
  }
  const msg = error.message.toLowerCase();
  if (
    msg.includes("fetch failed") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("enotfound") ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("api key") ||
    msg.includes("unauthorized") ||
    msg.includes("forbidden") ||
    msg.includes("no longer available") ||
    msg.includes("does not exist")
  ) {
    return true;
  }
  const statusCode = (error as { statusCode?: number }).statusCode;
  if (
    statusCode === 401 ||
    statusCode === 403 ||
    statusCode === 404 ||
    statusCode === 429 ||
    statusCode === 503
  ) {
    return true;
  }
  return false;
}

export interface StructuredAIResult<T> {
  data: T;
  provider: ProviderId;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

/**
 * Executes a structured JSON AI generation with:
 * - Zod schema validation
 * - Bounded retries with exponential backoff + jitter
 * - Hard per-attempt timeout
 * - Automatic fallback to secondary configured provider
 */
export async function generateStructuredAI<T>(params: {
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  operation: UsageOperation;
  requestId: string;
  userId?: string;
  timeoutMs?: number;
  maxRetries?: number;
  temperature?: number;
}): Promise<StructuredAIResult<T>> {
  const providers = getConfiguredProviders();
  if (providers.length === 0) {
    throw new AppError(
      ERROR_CODES.AI_PROVIDER_NOT_CONFIGURED,
      "No AI provider API key is configured. Set GEMINI_API_KEY or GROQ_API_KEY in your environment.",
      503,
    );
  }

  const maxOutputTokens = OPERATION_TOKEN_CAPS[params.operation];
  const timeoutMs = params.timeoutMs ?? 35_000;
  const maxRetries = Math.min(params.maxRetries ?? 2, 2);

  let lastError: unknown = null;

  for (let providerIdx = 0; providerIdx < providers.length; providerIdx++) {
    const provider = providers[providerIdx];
    const hasNextProvider = providerIdx < providers.length - 1;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const startedAt = Date.now();
      try {
        const result = await generateText({
          model: provider.getModel(),
          system: `${params.system}\n\nCRITICAL OUTPUT RULE: Return ONLY a single valid JSON object matching the exact requested schema. No markdown commentary outside the JSON.`,
          prompt: params.prompt,
          maxOutputTokens,
          temperature: params.temperature ?? 0.35,
          abortSignal: AbortSignal.timeout(timeoutMs),
          ...(provider.id === "gemini"
            ? {
                providerOptions: {
                  google: {
                    thinkingConfig: {
                      thinkingLevel: "minimal",
                    },
                  },
                },
              }
            : {}),
        });

        const parsedJson = extractJsonFromText(result.text);
        const validated = params.schema.safeParse(parsedJson);

        if (!validated.success) {
          throw new AppError(
            ERROR_CODES.AI_INVALID_OUTPUT,
            `Schema validation failed: ${validated.error.issues[0]?.message ?? "invalid output"}`,
            502,
          );
        }

        const inputTokens = result.usage?.inputTokens ?? 0;
        const outputTokens = result.usage?.outputTokens ?? 0;

        logger.info(`ai.${params.operation}`, "Structured AI generation succeeded", {
          requestId: params.requestId,
          userId: params.userId,
          durationMs: Date.now() - startedAt,
          metadata: {
            provider: provider.id,
            model: provider.modelName,
            attempt,
            inputTokens,
            outputTokens,
          },
        });

        return {
          data: validated.data,
          provider: provider.id,
          model: provider.modelName,
          inputTokens,
          outputTokens,
        };
      } catch (error) {
        lastError = error;
        logger.warn(`ai.${params.operation}`, "AI generation attempt failed", {
          requestId: params.requestId,
          userId: params.userId,
          durationMs: Date.now() - startedAt,
          metadata: {
            provider: provider.id,
            attempt,
            error,
          },
        });

        if (shouldFailoverImmediately(error)) {
          if (hasNextProvider) {
            break;
          }
          const statusCode = (error as { statusCode?: number }).statusCode;
          const msg = error instanceof Error ? error.message.toLowerCase() : "";
          const isPermanentProviderReject =
            statusCode === 401 ||
            statusCode === 403 ||
            statusCode === 404 ||
            msg.includes("forbidden") ||
            msg.includes("unauthorized") ||
            msg.includes("does not exist") ||
            msg.includes("no longer available");
          if (isPermanentProviderReject || attempt >= 1) {
            break;
          }
        }

        if (attempt < maxRetries) {
          await new Promise((resolve) =>
            setTimeout(resolve, backoffDelayMs(attempt)),
          );
        }
      }
    }
  }

  if (lastError instanceof AppError) {
    throw lastError;
  }

  throw new AppError(
    ERROR_CODES.AI_PROVIDER_ERROR,
    "The AI provider could not complete this request. Please retry in a moment.",
    502,
  );
}

/**
 * Streams an AI text response using Vercel AI SDK with timeout & abort handling.
 */
export function createAIStream(params: {
  system: string;
  prompt: string;
  operation: UsageOperation;
  abortSignal?: AbortSignal;
  onFinish?: (usage: {
    text: string;
    inputTokens: number;
    outputTokens: number;
    provider: ProviderId;
    model: string;
  }) => Promise<void> | void;
}) {
  const provider = getPrimaryProviderOrThrow();
  const maxOutputTokens = OPERATION_TOKEN_CAPS[params.operation];

  const combinedSignal = params.abortSignal
    ? AbortSignal.any([params.abortSignal, AbortSignal.timeout(45_000)])
    : AbortSignal.timeout(45_000);

  return streamText({
    model: provider.getModel(),
    system: params.system,
    prompt: params.prompt,
    maxOutputTokens,
    temperature: 0.45,
    abortSignal: combinedSignal,
    ...(provider.id === "gemini"
      ? {
          providerOptions: {
            google: {
              thinkingConfig: {
                thinkingLevel: "minimal",
              },
            },
          },
        }
      : {}),
    async onFinish(event) {
      if (params.onFinish) {
        await params.onFinish({
          text: event.text,
          inputTokens: event.usage?.inputTokens ?? 0,
          outputTokens: event.usage?.outputTokens ?? 0,
          provider: provider.id,
          model: provider.modelName,
        });
      }
    },
  });
}
