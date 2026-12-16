import { resolveActor } from "@/lib/auth/session";
import {
  cancelInterviewSession,
  getInterviewSessionDetails,
} from "@/services/interview/interview.service";
import { apiError, apiSuccess, createRequestId } from "@/lib/utils/api-response";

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

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const { sessionId } = await context.params;
    const result = await cancelInterviewSession(sessionId, actor);
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to cancel interview session.");
  }
}
