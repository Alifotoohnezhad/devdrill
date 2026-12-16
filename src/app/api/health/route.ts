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

    return NextResponse.json(
      {
        success: true,
        status: "ok",
        liveness: "ok",
        readiness: "ready",
        service: "devdrill",
        database: "connected",
        dbLatencyMs,
        integrations: {
          aiConfigured: integrations.geminiAI || integrations.groqAI,
          oauthConfigured: integrations.githubOAuth || integrations.googleOAuth,
          storageConfigured: integrations.supabaseStorage,
          distributedRedisRateLimit: integrations.upstashRateLimit,
        },
        requestId,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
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
