import { z } from "zod";
import { signOut } from "@/lib/auth/auth";
import { requireUser } from "@/lib/auth/session";
import { deleteUserAccount } from "@/services/auth/auth.service";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

const deleteAccountSchema = z.object({
  password: z.string().max(128).optional(),
  confirmText: z.literal("DELETE"),
});

export async function DELETE(request: Request) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("user:delete", user.id);

    const body: unknown = await request.json().catch(() => null);
    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        'Type "DELETE" to confirm permanent account deletion.',
        400,
      );
    }

    const result = await deleteUserAccount({
      userId: user.id,
      password: parsed.data.password,
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    await signOut({ redirect: false });
    return apiSuccess(result, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to delete account.");
  }
}
