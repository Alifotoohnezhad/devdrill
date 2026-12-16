import { NextResponse } from "next/server";
import { resolveActor } from "@/lib/auth/session";
import { generateReportPdfBytes } from "@/services/evaluation/evaluation.service";
import { enforceRateLimit } from "@/lib/rate-limit";
import { apiError, createRequestId } from "@/lib/utils/api-response";

export async function GET(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
) {
  const requestId = createRequestId();
  try {
    const actor = await resolveActor(true);
    const rateId = actor.kind === "user" ? actor.userId : actor.guestTokenHash;
    await enforceRateLimit("evaluation:pdf", rateId);

    const { sessionId } = await context.params;
    const { searchParams } = new URL(request.url);
    const requestedLocale =
      searchParams.get("locale") === "fa"
        ? "fa"
        : searchParams.get("locale") === "en"
          ? "en"
          : undefined;

    const { bytes, locale } = await generateReportPdfBytes(
      sessionId,
      actor,
      requestedLocale,
      requestId,
    );

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="DevDrill-Report-${locale.toUpperCase()}-${sessionId.slice(-8)}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Request-Id": requestId,
      },
    });
  } catch (error) {
    return apiError(error, requestId, "Failed to generate PDF report.");
  }
}
