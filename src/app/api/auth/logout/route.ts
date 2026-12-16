import { signOut } from "@/lib/auth/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { recordAuditLog } from "@/services/auth/audit.service";
import { apiError, apiSuccess, createRequestId } from "@/lib/utils/api-response";

export async function POST() {
  const requestId = createRequestId();
  try {
    const user = await getCurrentUser();
    if (user) {
      await recordAuditLog({
        action: "AUTH_LOGOUT",
        userId: user.id,
        actorEmail: user.email,
      });
    }
    await signOut({ redirect: false });
    return apiSuccess({ signedOut: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to sign out.");
  }
}
