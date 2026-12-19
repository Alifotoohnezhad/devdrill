import { NextResponse, type NextRequest } from "next/server";
import { isCrossOriginMutationBlocked } from "@/lib/security/csrf";

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const requestId =
    requestHeaders.get("x-request-id") ?? crypto.randomUUID();
  requestHeaders.set("x-request-id", requestId);

  if (
    isCrossOriginMutationBlocked({
      method: request.method,
      pathname: request.nextUrl.pathname,
      originHeader: request.headers.get("origin"),
      refererHeader: request.headers.get("referer"),
      hostHeader: request.headers.get("host"),
      forwardedProtoHeader: request.headers.get("x-forwarded-proto"),
      requestProtocol: request.nextUrl.protocol,
      secFetchSiteHeader: request.headers.get("sec-fetch-site"),
      cookieHeader: request.headers.get("cookie"),
      configuredAppUrl: process.env.NEXT_PUBLIC_APP_URL ?? null,
      nodeEnv: process.env.NODE_ENV ?? null,
    })
  ) {
    return NextResponse.json(
      {
        success: false,
        errorCode: "FORBIDDEN",
        error: "Cross-origin state-changing request rejected.",
        requestId,
      },
      {
        status: 403,
        headers: { "X-Request-Id": requestId },
      },
    );
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("X-Request-Id", requestId);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
