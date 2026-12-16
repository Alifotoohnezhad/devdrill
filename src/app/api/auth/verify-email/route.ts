import { verifyEmailSchema } from "@/validators";
import { verifyEmailWithToken } from "@/services/auth/auth.service";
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
    const body: unknown = await request.json().catch(() => null);
    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Invalid verification token.",
        400,
      );
    }
    const result = await verifyEmailWithToken(parsed.data.token);
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Email verification failed.");
  }
}
