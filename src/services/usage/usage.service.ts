import "server-only";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { getServerEnv } from "@/config/environment";
import { AI_MODEL_PRICING_USD_PER_1M, ERROR_CODES } from "@/constants";
import { AppError } from "@/lib/utils/api-response";
import type { RequestActor } from "@/lib/auth/session";
import type { UsageOperation } from "@/types";

export function estimateCostUsd(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const pricing = AI_MODEL_PRICING_USD_PER_1M[model] ?? {
    input: 0.25,
    output: 0.75,
  };
  const cost =
    (Math.max(0, inputTokens) / 1_000_000) * pricing.input +
    (Math.max(0, outputTokens) / 1_000_000) * pricing.output;
  return Number(cost.toFixed(6));
}

function startOfUtcDay(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

/**
 * Atomically checks daily usage quota and reserves a ledger entry BEFORE an AI call.
 */
export async function reserveUsage(params: {
  actor: RequestActor;
  operation: UsageOperation;
  provider: string;
  model: string;
  requestId: string;
}): Promise<{ ledgerId: string }> {
  if (!isDatabaseConfigured()) {
    return { ledgerId: "untracked" };
  }

  const prisma = getPrisma();
  const env = getServerEnv();
  const dayStart = startOfUtcDay();

  // Compute daily cap per plan / guest
  let dailyLimit = env.DAILY_FREE_INTERVIEWS;
  if (params.actor.kind === "guest") {
    dailyLimit = env.GUEST_DAILY_INTERVIEWS;
  } else if (params.actor.user.plan === "PRO") {
    dailyLimit = 50;
  } else if (params.actor.user.plan === "TEAM") {
    dailyLimit = 200;
  }

  // Operations that count as billable daily drill units
  const isDrillCreation =
    params.operation === "INTERVIEW_GENERATION" ||
    params.operation === "WEAK_TOPIC_GENERATION";

  const ledger = await prisma.$transaction(async (tx) => {
    if (isDrillCreation) {
      const todayCount = await tx.usageLedger.count({
        where: {
          ...(params.actor.kind === "user"
            ? { userId: params.actor.userId }
            : { guestIdentifier: params.actor.guestTokenHash }),
          operation: { in: ["INTERVIEW_GENERATION", "WEAK_TOPIC_GENERATION"] },
          requestStatus: { in: ["RESERVED", "COMPLETED"] },
          createdAt: { gte: dayStart },
        },
      });

      if (todayCount >= dailyLimit) {
        throw new AppError(
          ERROR_CODES.QUOTA_EXCEEDED,
          `Daily interview limit (${dailyLimit}) reached for your current plan.`,
          429,
          { dailyLimit, usedToday: todayCount },
        );
      }
    }

    return tx.usageLedger.create({
      data: {
        userId: params.actor.kind === "user" ? params.actor.userId : null,
        guestIdentifier:
          params.actor.kind === "guest" ? params.actor.guestTokenHash : null,
        operation: params.operation,
        provider: params.provider,
        model: params.model,
        requestStatus: "RESERVED",
        requestId: params.requestId,
      },
      select: { id: true },
    });
  });

  return { ledgerId: ledger.id };
}

export async function finalizeUsage(params: {
  ledgerId: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}): Promise<void> {
  if (params.ledgerId === "untracked" || !isDatabaseConfigured()) return;
  const prisma = getPrisma();

  await prisma.usageLedger.update({
    where: { id: params.ledgerId },
    data: {
      provider: params.provider,
      model: params.model,
      inputTokens: Math.max(0, params.inputTokens),
      outputTokens: Math.max(0, params.outputTokens),
      estimatedCostUsd: estimateCostUsd(
        params.model,
        params.inputTokens,
        params.outputTokens,
      ),
      requestStatus: "COMPLETED",
    },
  });
}

export async function refundUsage(ledgerId: string): Promise<void> {
  if (ledgerId === "untracked" || !isDatabaseConfigured()) return;
  const prisma = getPrisma();
  await prisma.usageLedger
    .update({
      where: { id: ledgerId },
      data: { requestStatus: "REFUNDED" },
    })
    .catch(() => undefined);
}
