/**
 * Centralized HTTP security headers shared between next.config.ts and automated security tests.
 *
 * CSP Exceptions (documented & justified):
 * - script-src includes 'unsafe-inline' because Next.js App Router emits inline RSC hydration scripts
 *   when static/cached routes are served without per-request cryptographic nonces. 'unsafe-eval' is
 *   strictly excluded in production.
 * - style-src includes 'unsafe-inline' for Tailwind v4 / Recharts runtime inline style attributes.
 * - form-action allows Google and GitHub authorization endpoints so OAuth form redirects work in all browsers.
 */
export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export function buildContentSecurityPolicy(isProd: boolean): string {
  const directives = [
    "default-src 'self'",
    isProd
      ? "script-src 'self' 'unsafe-inline'"
      : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://accounts.google.com https://github.com",
    ...(isProd ? ["upgrade-insecure-requests"] : []),
  ];

  return directives.join("; ");
}

export function buildSecurityHeaders(isProd: boolean): SecurityHeaderEntry[] {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), geolocation=(), microphone=(), payment=()",
    },
    {
      key: "Content-Security-Policy",
      value: buildContentSecurityPolicy(isProd),
    },
    ...(isProd
      ? [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ]
      : []),
  ];
}
