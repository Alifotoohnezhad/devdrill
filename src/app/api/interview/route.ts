import { NextResponse } from "next/server";
import {
  buildGuestSetCookieHeader,
  getCurrentUser,
  getOrCreateGuestCookie,
  type RequestActor,
} from "@/lib/auth/session";
import { createInterviewSchema, resolveValidationErrorCode } from "@/validators";
import { createInterviewSession } from "@/services/interview/interview.service";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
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
import { ERROR_CODES, MAX_GUEST_QUESTION_COUNT, type ErrorCode } from "@/constants";

export async function POST(request: Request) {
  const requestId = createRequestId();
  let lockId: string | null = null;

  try {
    const body: unknown = await request.json().catch(() => null);
    const parsed = createInterviewSchema.safeParse(body);
    if (!parsed.success) {
      const code = resolveValidationErrorCode(parsed.error) as ErrorCode;
      throw new AppError(
        code,
        "Invalid interview configuration.",
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const user = await getCurrentUser();
    let actor: RequestActor;
    let guestSetCookie: string | null = null;

    if (user) {
      actor = { kind: "user", userId: user.id, email: user.email, user };
      await enforceRateLimit("interview:create", user.id);
    } else if (parsed.data.guestDemo) {
      const ip = getClientIp(request);
      await enforceRateLimit("interview:create", `guest:${ip}`);
      const guest = await getOrCreateGuestCookie();
      actor = { kind: "guest", guestTokenHash: guest.guestTokenHash };
      if (guest.isNew) {
        guestSetCookie = buildGuestSetCookieHeader(guest.rawToken);
      }
    } else {
      throw new AppError(
        ERROR_CODES.UNAUTHORIZED,
        "Please sign in or start a guest demo session.",
        401,
      );
    }

    const idempotencyKey = request.headers.get("x-idempotency-key");
    const actorScopeId =
      actor.kind === "user" ? actor.userId : actor.guestTokenHash;

    const lock = await acquireIdempotencyLock({
      rawKey: idempotencyKey,
      scope: "interview:create",
      userId: actorScopeId,
      payload: parsed.data,
    });

    if (lock.kind === "hit") {
      return NextResponse.json(lock.body, { status: lock.statusCode });
    }
    if (lock.kind === "acquired") {
      lockId = lock.lockId;
    }

    if (
      actor.kind === "guest" &&
      parsed.data.questionCount > MAX_GUEST_QUESTION_COUNT
    ) {
      throw new AppError(
        ERROR_CODES.GUEST_QUESTION_LIMIT,
        `Guest sessions support up to ${MAX_GUEST_QUESTION_COUNT} questions.`,
        400,
        { maxGuestQuestions: MAX_GUEST_QUESTION_COUNT },
      );
    }

    const session = await createInterviewSession({
      actor,
      requestId,
      domain: parsed.data.domain,
      secondaryDomains: parsed.data.secondaryDomains,
      selectedSpecializationSlug: parsed.data.selectedSpecializationSlug,
      selectedLanguages: parsed.data.selectedLanguages,
      selectedSkillsByDomain: parsed.data.selectedSkillsByDomain,
      techStack: parsed.data.techStack,
      targetLevel: parsed.data.targetLevel,
      mode: parsed.data.mode,
      questionCount: parsed.data.questionCount,
      language: parsed.data.language,
      resumeId: parsed.data.resumeId,
      parentSessionId: parsed.data.parentSessionId,
      focusTopics: parsed.data.focusTopics,
    });

    const payload = {
      sessionId: session.id,
      status: session.status,
      domain: session.domain,
      questionCount: session.questionCount,
    };

    if (lockId) {
      await completeIdempotencyLock(lockId, 201, {
        success: true,
        data: payload,
        requestId,
      });
      lockId = null;
    }

    const headers: HeadersInit = guestSetCookie
      ? { "Set-Cookie": guestSetCookie }
      : {};
    return apiSuccess(payload, 201, requestId, headers);
  } catch (error) {
    if (lockId) {
      await releaseIdempotencyLock(lockId);
    }
    return apiError(error, requestId, "Failed to start interview session.");
  }
}
