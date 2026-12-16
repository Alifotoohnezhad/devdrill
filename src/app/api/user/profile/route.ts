import { requireUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import { updateProfileSchema } from "@/validators";
import { enforceRateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/services/auth/audit.service";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    return apiSuccess(user, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to load profile.");
  }
}

export async function PATCH(request: Request) {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("profile:update", user.id);

    const body: unknown = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        parsed.error.issues[0]?.message ?? "Invalid profile update.",
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const prisma = getPrisma();
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.primaryDomain !== undefined
          ? { primaryDomain: parsed.data.primaryDomain }
          : {}),
        ...(parsed.data.language !== undefined
          ? { language: parsed.data.language }
          : {}),
        ...(parsed.data.theme !== undefined ? { theme: parsed.data.theme } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        primaryDomain: true,
        language: true,
        theme: true,
        emailVerified: true,
      },
    });

    await recordAuditLog({
      action: "PROFILE_UPDATED",
      userId: user.id,
      actorEmail: user.email,
      metadata: { fields: Object.keys(parsed.data) },
    });

    return apiSuccess(
      {
        ...user,
        name: updated.name,
        primaryDomain: updated.primaryDomain,
        language: updated.language,
        theme: updated.theme,
      },
      200,
      requestId,
    );
  } catch (error) {
    return apiError(error, requestId, "Failed to update profile.");
  }
}
