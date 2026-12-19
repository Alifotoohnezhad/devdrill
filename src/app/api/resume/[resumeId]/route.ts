import { requireUser } from "@/lib/auth/session";
import { enforceRateLimit } from "@/lib/rate-limit";
import { deleteUserResume } from "@/services/resume/resume.service";
import { apiError, apiSuccess, createRequestId } from "@/lib/utils/api-response";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ resumeId: string }> },
) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("resume:delete", user.id);
    const { resumeId } = await context.params;
    const result = await deleteUserResume(resumeId, user.id);
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to delete resume.");
  }
}
