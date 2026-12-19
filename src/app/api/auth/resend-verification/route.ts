import { forgotPasswordSchema } from "@/validators";
import { resendEmailVerification } from "@/services/auth/auth.service";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { normalizeEmail } from "@/lib/security/sanitize";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const ip = getClientIp(request);
    await enforceRateLimit("auth:resend-verification", ip);

    const body: unknown = await request.json().catch(() => null);
    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Please provide a valid email address.",
        400,
      );
    }

    await enforceRateLimit(
      "auth:resend-verification",
      `email:${normalizeEmail(parsed.data.email)}`,
    );

    const result = await resendEmailVerification({
      email: parsed.data.email,
      ipAddress: ip,
      userAgent: request.headers.get("user-agent"),
    });

    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to resend verification email.");
  }
}
