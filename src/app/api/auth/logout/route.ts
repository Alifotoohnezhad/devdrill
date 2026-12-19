import { signOut } from "@/lib/auth/auth";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { recordAuditLog } from "@/services/auth/audit.service";
import { apiError, apiSuccess, createRequestId } from "@/lib/utils/api-response";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const ip = getClientIp(request);
    await enforceRateLimit("auth:logout", ip);

    const user = await getCurrentUser();
    if (user) {
      // Increment sessionVersion so the logged-out JWT cannot be replayed even if copied before logout
      if (isDatabaseConfigured()) {
        const prisma = getPrisma();
        await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: user.id },
            data: { sessionVersion: { increment: 1 } },
          });
          await tx.session.deleteMany({ where: { userId: user.id } });
        });
      }

      await recordAuditLog({
        action: "AUTH_LOGOUT",
        userId: user.id,
        actorEmail: user.email,
        ipAddress: ip,
        userAgent: request.headers.get("user-agent"),
        metadata: { jwtRevoked: true },
      });
    }
    await signOut({ redirect: false });
    return apiSuccess({ signedOut: true, revoked: Boolean(user) }, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to sign out.");
  }
}
