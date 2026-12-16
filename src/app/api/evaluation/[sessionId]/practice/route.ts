import { NextResponse } from "next/server";
import { resolveActor } from "@/lib/auth/session";
import { startWeakTopicPracticeFromReport } from "@/services/evaluation/evaluation.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  acquireIdempotencyLock,
  completeIdempotencyLock,
  releaseIdempotencyLock,
} from "@/lib/security/idempotency";
import { apiError, apiSuccess, createRequestId } from "@/lib/utils/api-response";

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  let lockId: string | null = null;

  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("practice:create", rateId);

    const { sessionId } = await context.params;

    const lock = await acquireIdempotencyLock({
      rawKey: request.headers.get("x-idempotency-key"),
      scope: `practice:create:${sessionId}`,
      userId: rateId,
      payload: { sourceSessionId: sessionId },
    });

    if (lock.kind === "hit") {
      return NextResponse.json(lock.body, { status: lock.statusCode });
    }
    if (lock.kind === "acquired") {
      lockId = lock.lockId;
    }

    const childSession = await startWeakTopicPracticeFromReport({
      sourceSessionId: sessionId,
      actor,
      requestId,
    });

    const payload = { sessionId: childSession.id, mode: childSession.mode };
    if (lockId) {
      await completeIdempotencyLock(lockId, 201, {
        success: true,
        data: payload,
        requestId,
      });
      lockId = null;
    }

    return apiSuccess(payload, 201, requestId);
  } catch (error) {
    if (lockId) {
      await releaseIdempotencyLock(lockId);
    }
    return apiError(
      error,
      requestId,
      "Failed to launch weak-topic practice session.",
    );
  }
}
