import { resolveActor } from "@/lib/auth/session";
import { requestSessionHint } from "@/services/interview/interview.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { apiError, apiSuccess, createRequestId } from "@/lib/utils/api-response";

export async function POST(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("interview:hint", rateId);

    const { sessionId } = await context.params;
    const hint = await requestSessionHint({ sessionId, actor, requestId });
    return apiSuccess(hint, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to generate live hint.");
  }
}
