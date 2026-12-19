/**
 * Strict Same-Origin CSRF verification for cookie-authenticated API mutations.
 *
 * Security properties:
 * 1. Exact origin (scheme + host + port) allowlist matching — rejects sibling subdomains and protocol downgrades.
 * 2. Never trusts client-spoofable X-Forwarded-Host when NEXT_PUBLIC_APP_URL is configured in production.
 * 3. Blocks BOTH Sec-Fetch-Site: cross-site AND Sec-Fetch-Site: same-site (untrusted sibling subdomains).
 * 4. Validates Referer exact origin when Origin is absent.
 * 5. Blocks cookie-authenticated mutations missing Origin, Referer, and Sec-Fetch-Site: same-origin
 *    while preserving legitimate non-cookie server-to-server calls.
 * 6. Exempts only Auth.js internal endpoints (OAuth callbacks & double-submit CSRF endpoints) using strict
 *    path segment boundaries.
 */

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const NEXTAUTH_EXACT_OR_SUBPATH_PREFIXES = [
  "/api/auth/callback",
  "/api/auth/signin",
  "/api/auth/signout",
  "/api/auth/csrf",
  "/api/auth/providers",
  "/api/auth/session",
  "/api/auth/error",
];

const BROWSER_SESSION_COOKIE_RE =
  /(?:^|;\s*)(?:__Secure-)?(?:authjs|next-auth)\.session-token=|(?:^|;\s*)devdrill_guest_id=/;

function parseExactOrigin(urlValue: string | null | undefined): string | null {
  if (!urlValue) return null;
  const trimmed = urlValue.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

function buildRequestOrigin(
  hostHeader: string | null | undefined,
  protocolHint: string | null | undefined,
): string | null {
  if (!hostHeader) return null;
  const host = hostHeader.split(",")[0]?.trim();
  if (!host || /[\s/@\\]/.test(host)) return null;
  const rawProto = protocolHint?.split(",")[0]?.trim().toLowerCase();
  const proto = rawProto === "https" || rawProto === "https:" ? "https" : "http";
  return parseExactOrigin(`${proto}://${host}`);
}

export function isNextAuthManagedPath(pathname: string): boolean {
  return NEXTAUTH_EXACT_OR_SUBPATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function hasBrowserAuthOrGuestCookie(
  cookieHeader: string | null | undefined,
): boolean {
  if (!cookieHeader) return false;
  return BROWSER_SESSION_COOKIE_RE.test(cookieHeader);
}

/**
 * Returns true if the request is an untrusted/cross-origin state-changing API call that MUST be blocked.
 */
export function isCrossOriginMutationBlocked(params: {
  method: string;
  pathname: string;
  originHeader: string | null;
  refererHeader?: string | null;
  hostHeader: string | null;
  forwardedProtoHeader?: string | null;
  requestProtocol?: string | null;
  secFetchSiteHeader?: string | null;
  cookieHeader?: string | null;
  configuredAppUrl?: string | null;
  nodeEnv?: string | null;
}): boolean {
  const method = params.method.toUpperCase();
  if (!MUTATION_METHODS.has(method)) return false;
  if (!params.pathname.startsWith("/api/")) return false;
  if (isNextAuthManagedPath(params.pathname)) return false;

  const secFetchSite = params.secFetchSiteHeader?.trim().toLowerCase() ?? null;
  // Block both cross-site AND same-site (untrusted sibling subdomain) browser requests
  if (secFetchSite === "cross-site" || secFetchSite === "same-site") {
    return true;
  }

  const allowedOrigins = new Set<string>();
  const configuredOrigin = parseExactOrigin(params.configuredAppUrl);
  if (configuredOrigin) {
    allowedOrigins.add(configuredOrigin);
  }

  const isProd = (params.nodeEnv ?? process.env.NODE_ENV) === "production";
  // In development/test, or when NEXT_PUBLIC_APP_URL is unset, also allow the exact request Host origin.
  // In production with NEXT_PUBLIC_APP_URL set, enforce strict allowlist against NEXT_PUBLIC_APP_URL only
  // (never trust client-spoofable X-Forwarded-Host).
  if (!isProd || !configuredOrigin) {
    const reqOrigin = buildRequestOrigin(
      params.hostHeader,
      params.forwardedProtoHeader ?? params.requestProtocol ?? (isProd ? "https" : "http"),
    );
    if (reqOrigin) {
      allowedOrigins.add(reqOrigin);
    }
  }

  // 1. If Origin header is present, require an exact scheme+host+port match (never rely on Sec-Fetch-Site alone)
  if (params.originHeader !== null && params.originHeader.trim() !== "") {
    const origin = parseExactOrigin(params.originHeader);
    if (!origin || allowedOrigins.size === 0) return true;
    return !allowedOrigins.has(origin);
  }

  // 2. If Origin is missing, validate Referer exact origin when present
  if (params.refererHeader !== null && params.refererHeader !== undefined && params.refererHeader.trim() !== "") {
    const refererOrigin = parseExactOrigin(params.refererHeader);
    if (!refererOrigin || allowedOrigins.size === 0) return true;
    return !allowedOrigins.has(refererOrigin);
  }

  // 3. Both Origin and Referer are missing:
  // Allow explicit browser same-origin Fetch Metadata
  if (secFetchSite === "same-origin") {
    return false;
  }

  // Reject cookie-authenticated mutations that lack Origin, Referer, and Sec-Fetch-Site: same-origin
  if (hasBrowserAuthOrGuestCookie(params.cookieHeader)) {
    return true;
  }

  // Non-cookie server-to-server requests without Origin/Referer remain permitted
  // (protected endpoints still enforce authentication separately).
  return false;
}
