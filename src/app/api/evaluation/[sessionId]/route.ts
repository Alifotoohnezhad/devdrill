import { NextResponse } from "next/server";
import { resolveActor } from "@/lib/auth/session";
import { evaluateSessionSchema } from "@/validators";
import {
  evaluateInterviewSession,
  getLocalizedEvaluationReportDetails,
} from "@/services/evaluation/evaluation.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  acquireIdempotencyLock,
  completeIdempotencyLock,
  releaseIdempotencyLock,
} from "@/lib/security/idempotency";
import {
  AppError,
  apiError,
  apiSuccess,
  createRequestId,
} from "@/lib/utils/api-response";
import { ERROR_CODES } from "@/constants";

export async function GET(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("evaluation:read", rateId);

    const { sessionId } = await context.params;
    const { searchParams } = new URL(request.url);
    const rawLocale = searchParams.get("locale");
    const targetLocale =
      rawLocale === "fa" ? "fa" : rawLocale === "en" ? "en" : undefined;

    const data = await getLocalizedEvaluationReportDetails(
      sessionId,
      actor,
      targetLocale,
      requestId,
    );
    return apiSuccess(data, 200, requestId);
  } catch (error) {
    return apiError(error, requestId, "Failed to fetch evaluation report.");
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  let lockId: string | null = null;

  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("evaluation:run", rateId);

    const { sessionId } = await context.params;
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = evaluateSessionSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        ERROR_CODES.VALIDATION_ERROR,
        "Invalid evaluation request payload.",
        400,
      );
    }

    const lock = await acquireIdempotencyLock({
      rawKey: request.headers.get("x-idempotency-key"),
      scope: `evaluation:run:${sessionId}`,
      userId: rateId,
      payload: {
        sessionId,
        durationSeconds: parsed.data.durationSeconds ?? null,
      },
    });

    if (lock.kind === "hit") {
      return NextResponse.json(lock.body, {
        status: lock.statusCode,
        headers: { "X-Request-Id": requestId },
      });
    }
    if (lock.kind === "acquired") {
      lockId = lock.lockId;
    }

    const report = await evaluateInterviewSession({
      sessionId,
      actor,
      requestId,
      durationSeconds: parsed.data.durationSeconds,
    });

    const payload = { reportId: report.id, sessionId };
    if (lockId) {
      await completeIdempotencyLock(lockId, 200, {
        success: true,
        data: payload,
        requestId,
      });
      lockId = null;
    }

    return apiSuccess(payload, 200, requestId);
  } catch (error) {
    if (lockId) {
      await releaseIdempotencyLock(lockId);
    }
    return apiError(error, requestId, "Evaluation failed.");
  }
}
