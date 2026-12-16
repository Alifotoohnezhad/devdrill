import { registerSchema, resolveValidationErrorCode } from "@/validators";
import { registerUser } from "@/services/auth/auth.service";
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
    await enforceRateLimit("auth:register", ip);

    const body: unknown = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const code = resolveValidationErrorCode(parsed.error) as ErrorCode;
      throw new AppError(
        code,
        "Invalid registration input.",
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const result = await registerUser({
      ...parsed.data,
      ipAddress: ip,
      userAgent: request.headers.get("user-agent"),
    });

    return apiSuccess(result, 201, requestId);
  } catch (error) {
    return apiError(error, requestId, "Registration failed.");
  }
}
