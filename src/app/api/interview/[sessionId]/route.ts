import { z } from "zod";
import { resolveActor } from "@/lib/auth/session";
import {
  cancelInterviewSession,
  getInterviewSessionDetails,
  syncInterviewProgress,
} from "@/services/interview/interview.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

const syncProgressSchema = z.object({
  durationSeconds: z.coerce.number().int().min(0).max(14_400),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const { sessionId } = await context.params;
    const session = await getInterviewSessionDetails(sessionId, actor);
    return apiSuccess(session, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to load interview session.");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("interview:sync", rateId);

    const { sessionId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = syncProgressSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Invalid timer sync payload.",
        400,
      );
    }

    const result = await syncInterviewProgress({
      sessionId,
      actor,
      durationSeconds: parsed.data.durationSeconds,
    });
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to sync interview progress.");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("interview:delete", rateId);

    const { sessionId } = await context.params;
    const result = await cancelInterviewSession(sessionId, actor);
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to cancel interview session.");
  }
}
