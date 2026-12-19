import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth/auth";
import { loginSchema, resolveValidationErrorCode } from "@/validators";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES, type ErrorCode } from "@/constants";
import { normalizeEmail } from "@/lib/security/sanitize";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const ip = getClientIp(request);
    const body: unknown = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      await enforceRateLimit("auth:login", `route:${ip}`);
      const code = resolveValidationErrorCode(parsed.error) as ErrorCode;
      throw new AppError(code, "Invalid login input.", 400);
    }

    const email = normalizeEmail(parsed.data.email);
    await enforceRateLimit("auth:login", `route:${ip}:${email}`);

    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirect: false,
    });

    return apiSuccess({ authenticated: true }, 200, requestId);
  } catch (error) {
    if (error instanceof AuthError) {
      const authCode =
        "code" in error && typeof error.code === "string"
          ? (error.code as ErrorCode)
          : ERROR_CODES.INVALID_CREDENTIALS;
      const status =
        authCode === ERROR_CODES.RATE_LIMITED
          ? 429
          : authCode === ERROR_CODES.DATABASE_UNAVAILABLE
            ? 503
            : 401;
      return apiError(
        new AppError(authCode, "Authentication failed.", status),
        requestId,
      );
    }
    return apiError(error, requestId, "Authentication failed.");
  }
}
