import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { exportUserData } from "@/services/auth/auth.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { apiError, createRequestId } from "@/lib/utils/api-response";

export async function GET() {
  const requestId = createRequestId();
  try {
    const user = await requireUser();
    await enforceRateLimit("user:export", user.id);

    const data = await exportUserData(user.id);

    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="devdrill-export-${user.id.slice(-8)}.json"`,
        "Cache-Control": "private, no-store",
        "X-Request-Id": requestId,
      },
    });
  } catch (error) {
    return apiError(error, requestId, "Failed to export account data.");
  }
}
