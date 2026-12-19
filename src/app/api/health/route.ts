import { NextResponse } from "next/server";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { getIntegrationStatus } from "@/config/environment";
import { createRequestId } from "@/lib/utils/api-response";

export async function GET() {
  const requestId = createRequestId();
  const startedAt = Date.now();
  const integrations = getIntegrationStatus();

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        success: false,
        status: "degraded",
        liveness: "ok",
        readiness: "not_ready",
        service: "devdrill",
        database: "not_configured",
        integrations: {
          aiConfigured: integrations.geminiAI || integrations.groqAI,
          oauthConfigured: integrations.githubOAuth || integrations.googleOAuth,
          storageConfigured: integrations.supabaseStorage,
          distributedRedisRateLimit: integrations.upstashRateLimit,
        },
        requestId,
      },
      { status: 503, headers: { "X-Request-Id": requestId } },
    );
  }

  try {
    const prisma = getPrisma();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - startedAt;

    const prodConfigReady =
      process.env.NODE_ENV !== "production" ||
      (integrations.authSecret && integrations.appUrlValidForProd);

    return NextResponse.json(
      {
        success: prodConfigReady,
        status: prodConfigReady ? "ok" : "degraded",
        liveness: "ok",
        readiness: prodConfigReady ? "ready" : "not_ready",
        service: "devdrill",
        database: "connected",
        dbLatencyMs,
        integrations: {
          aiConfigured: integrations.geminiAI || integrations.groqAI,
          oauthConfigured: integrations.githubOAuth || integrations.googleOAuth,
          storageConfigured: integrations.supabaseStorage,
          distributedRedisRateLimit: integrations.upstashRateLimit,
          emailConfigured: integrations.resendEmail,
        },
        requestId,
      },
      {
        status: prodConfigReady ? 200 : 503,
        headers: {
          "X-Request-Id": requestId,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        status: "error",
        liveness: "ok",
        readiness: "not_ready",
        service: "devdrill",
        database: "connection_failed",
        requestId,
      },
      { status: 503, headers: { "X-Request-Id": requestId } },
    );
  }
}
