import { NextResponse, type NextRequest } from "next/server";
import { isCrossOriginMutationBlocked } from "@/lib/security/csrf";

export function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const requestId =
    requestHeaders.get("x-request-id") ?? crypto.randomUUID();
  requestHeaders.set("x-request-id", requestId);

  // Redirect deployment-specific Vercel production URLs (e.g. from Vercel's "Visit" button)
  // to the canonical NEXT_PUBLIC_APP_URL so OAuth redirect_uri and exact-Origin CSRF always match.
  if (
    process.env.VERCEL_ENV === "production" &&
    (request.method === "GET" || request.method === "HEAD") &&
    !request.nextUrl.pathname.startsWith("/api/")
  ) {
    const canonicalUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const reqHost = request.headers
      .get("host")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    if (canonicalUrl && reqHost && reqHost.endsWith(".vercel.app")) {
      try {
        const canonical = new URL(canonicalUrl);
        if (
          canonical.protocol === "https:" &&
          canonical.host.toLowerCase() !== reqHost
        ) {
          const target = new URL(
            `${request.nextUrl.pathname}${request.nextUrl.search}`,
            canonical.origin,
          );
          const redirectRes = NextResponse.redirect(target, 307);
          redirectRes.headers.set("X-Request-Id", requestId);
          return redirectRes;
        }
      } catch {
        // Ignore malformed NEXT_PUBLIC_APP_URL
      }
    }
  }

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
