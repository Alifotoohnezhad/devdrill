import { NextResponse } from "next/server";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        status: "degraded",
        service: "devdrill",
        database: "not_configured",
      },
      { status: 503 },
    );
  }

  try {
    const prisma = getPrisma();
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      service: "devdrill",
      database: "connected",
    });
  } catch {
    return NextResponse.json(
      {
        status: "error",
        service: "devdrill",
        database: "connection_failed",
      },
      { status: 503 },
    );
  }
}
