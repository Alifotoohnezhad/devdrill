import { resetPasswordSchema, resolveValidationErrorCode } from "@/validators";
import { resetPasswordWithToken } from "@/services/auth/auth.service";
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
    const ip = getClientIp(request);
    await enforceRateLimit("auth:forgot-password", `reset:${ip}`);

    const body: unknown = await request.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      const code = resolveValidationErrorCode(parsed.error) as ErrorCode;
      throw new AppError(
        code,
        parsed.error.issues[0]?.message ?? "Invalid password reset input.",
        400,
      );
    }

    const result = await resetPasswordWithToken({
      token: parsed.data.token,
      newPassword: parsed.data.password,
      ipAddress: ip,
      userAgent: request.headers.get("user-agent"),
    });
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Password reset failed.");
  }
}
