import { resolveActor } from "@/lib/auth/session";
import { submitAnswerSchema } from "@/validators";
import { submitAnswerAndPrepareStream } from "@/services/interview/interview.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  AppError,
  apiError,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("interview:followup", rateId);

    const { sessionId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = submitAnswerSchema.safeParse(body);

    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        parsed.error.issues[0]?.message ?? "Please provide a valid answer.",
        400,
      );
    }

    const { stream, nextQuestionIndex, isCompleteReady } =
      await submitAnswerAndPrepareStream({
        sessionId,
        actor,
        requestId,
        content: parsed.data.content,
        codeSnippet: parsed.data.codeSnippet,
        durationSeconds: parsed.data.durationSeconds,
        clientMessageId: parsed.data.clientMessageId,
        abortSignal: request.signal,
      });

    return stream.toTextStreamResponse({
      headers: {
        "X-Request-Id": requestId,
        "X-Next-Question-Index": String(nextQuestionIndex),
        "X-Interview-Ready-To-Evaluate": isCompleteReady ? "1" : "0",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return apiError(error, requestId, "Failed to process your answer.");
  }
}
