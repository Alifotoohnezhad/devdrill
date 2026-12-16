import { signOut } from "@/lib/auth/auth";
import { requireUser } from "@/lib/auth/session";
import { logoutAllDevices } from "@/services/auth/auth.service";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { apiError, apiSuccess, createRequestId } from "@/lib/utils/api-response";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("auth:logout-all", user.id);

    const result = await logoutAllDevices({
      userId: user.id,
      actorEmail: user.email,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    await signOut({ redirect: false });
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to revoke all sessions.");
  }
}
