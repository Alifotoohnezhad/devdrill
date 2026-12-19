import { signOut } from "@/lib/auth/auth";
import { requireUser } from "@/lib/auth/session";
import { changePasswordSchema, resolveValidationErrorCode } from "@/validators";
import { changeUserPassword } from "@/services/auth/auth.service";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import type { ErrorCode } from "@/constants";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("auth:password-change", `pw:${user.id}`);

    const body: unknown = await request.json().catch(() => null);
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      const code = resolveValidationErrorCode(parsed.error) as ErrorCode;
      throw new AppError(code, "Invalid password input.", 400);
    }

    const result = await changeUserPassword({
      userId: user.id,
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    // Clear the now-revoked JWT session cookie immediately so the user re-authenticates cleanly
    await signOut({ redirect: false }).catch(() => undefined);

    return apiSuccess({ ...result, requiresReauth: true }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to update password.");
  }
}
