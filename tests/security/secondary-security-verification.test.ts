import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  hasBrowserAuthOrGuestCookie,
  isCrossOriginMutationBlocked,
  isNextAuthManagedPath,
} from "@/lib/security/csrf";
import {
  getSessionCookieConfig,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/auth/cookie-config";
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
} from "@/lib/security/headers";
import {
  getSafeActionHref,
  getSafeAvatarImageUrl,
} from "@/lib/security/sanitize";
import {
  extractSupabaseAvatarPath,
  SUPABASE_AVATAR_PREFIX,
} from "@/services/storage/storage.service";
import { UserAvatar } from "@/components/shared/user-avatar";

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "generated") continue;
      collectSourceFiles(full, acc);
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      acc.push(full);
    }
  }
  return acc;
}

describe("Secondary Security Verification — CSRF Deep Suite", () => {
  const prodBase = {
    hostHeader: "app.devdrill.dev",
    configuredAppUrl: "https://app.devdrill.dev",
    nodeEnv: "production",
  };

  it("enforces exact Origin (scheme + host + port) and rejects sibling subdomains & protocol downgrades", () => {
    // Exact match -> ALLOWED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/user/password",
        originHeader: "https://app.devdrill.dev",
        secFetchSiteHeader: "same-origin",
      }),
    ).toBe(false);

    // Untrusted sibling subdomain -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/user/password",
        originHeader: "https://evil.devdrill.dev",
        secFetchSiteHeader: "same-site",
      }),
    ).toBe(true);

    // Parent domain itself when app is on subdomain -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "PATCH",
        pathname: "/api/user/profile",
        originHeader: "https://devdrill.dev",
        secFetchSiteHeader: "same-site",
      }),
    ).toBe(true);

    // Protocol downgrade (http vs https) -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "DELETE",
        pathname: "/api/user/account",
        originHeader: "http://app.devdrill.dev",
      }),
    ).toBe(true);

    // Port mismatch -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/interview",
        originHeader: "https://app.devdrill.dev:8443",
      }),
    ).toBe(true);

    // Sandboxed iframe Origin: null -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/auth/logout",
        originHeader: "null",
      }),
    ).toBe(true);
  });

  it("blocks Sec-Fetch-Site: same-site and cross-site even when Origin is absent", () => {
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/resume",
        originHeader: null,
        secFetchSiteHeader: "same-site",
      }),
    ).toBe(true);

    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "PUT",
        pathname: "/api/user/profile",
        originHeader: null,
        secFetchSiteHeader: "cross-site",
      }),
    ).toBe(true);

    // Never trust Sec-Fetch-Site: same-origin if Origin header mismatches
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/interview",
        originHeader: "https://attacker.invalid",
        secFetchSiteHeader: "same-origin",
      }),
    ).toBe(true);
  });

  it("handles missing Origin via Referer validation and blocks cookie-authenticated requests lacking Origin/Referer", () => {
    // Missing Origin + valid exact Referer -> ALLOWED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/auth/logout",
        originHeader: null,
        refererHeader: "https://app.devdrill.dev/settings",
        cookieHeader: "__Secure-authjs.session-token=opaque",
      }),
    ).toBe(false);

    // Missing Origin + untrusted sibling Referer -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/auth/logout",
        originHeader: null,
        refererHeader: "https://evil.devdrill.dev/form",
        cookieHeader: "__Secure-authjs.session-token=opaque",
      }),
    ).toBe(true);

    // Missing Origin + missing Referer + missing Sec-Fetch-Site WITH session cookie -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/user/password",
        originHeader: null,
        refererHeader: null,
        secFetchSiteHeader: null,
        cookieHeader: "__Secure-authjs.session-token=opaque",
      }),
    ).toBe(true);

    // Missing Origin + missing Referer WITH guest cookie -> BLOCKED
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "DELETE",
        pathname: "/api/interview/sess_123",
        originHeader: null,
        refererHeader: null,
        secFetchSiteHeader: null,
        cookieHeader: "devdrill_guest_id=abcdef0123456789abcdef01",
      }),
    ).toBe(true);

    // Non-cookie server-to-server call without Origin/Referer -> ALLOWED (route enforces auth separately)
    expect(
      isCrossOriginMutationBlocked({
        ...prodBase,
        method: "POST",
        pathname: "/api/interview",
        originHeader: null,
        refererHeader: null,
        secFetchSiteHeader: null,
        cookieHeader: null,
      }),
    ).toBe(false);
  });

  it("ignores spoofed Host in production when NEXT_PUBLIC_APP_URL is configured", () => {
    expect(
      isCrossOriginMutationBlocked({
        method: "POST",
        pathname: "/api/user/account",
        originHeader: "https://evil.example",
        hostHeader: "evil.example",
        configuredAppUrl: "https://app.devdrill.dev",
        nodeEnv: "production",
      }),
    ).toBe(true);
  });

  it("protects all mutation methods and custom /api/auth/* routes while preserving OAuth callbacks without prefix confusion", () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      expect(
        isCrossOriginMutationBlocked({
          ...prodBase,
          method,
          pathname: "/api/auth/logout",
          originHeader: "https://evil.example",
        }),
      ).toBe(true);
    }

    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      expect(
        isCrossOriginMutationBlocked({
          ...prodBase,
          method,
          pathname: "/api/health",
          originHeader: "https://evil.example",
        }),
      ).toBe(false);
    }

    // Legitimate NextAuth OAuth callbacks & endpoints
    expect(isNextAuthManagedPath("/api/auth/callback/google")).toBe(true);
    expect(isNextAuthManagedPath("/api/auth/callback/github")).toBe(true);
    expect(isNextAuthManagedPath("/api/auth/signin/google")).toBe(true);
    expect(isNextAuthManagedPath("/api/auth/csrf")).toBe(true);

    // Custom routes & prefix-confusion attempts MUST NOT be exempt
    expect(isNextAuthManagedPath("/api/auth/logout")).toBe(false);
    expect(isNextAuthManagedPath("/api/auth/logout-all")).toBe(false);
    expect(isNextAuthManagedPath("/api/auth/reset-password")).toBe(false);
    expect(isNextAuthManagedPath("/api/auth/signin-spoofed")).toBe(false);
    expect(hasBrowserAuthOrGuestCookie("devdrill_locale=fa")).toBe(false);
    expect(
      hasBrowserAuthOrGuestCookie(
        "devdrill_locale=fa; authjs.session-token=xyz",
      ),
    ).toBe(true);
  });
});

describe("Secondary Security Verification — Cookie & Session Attributes", () => {
  it("enforces HttpOnly, SameSite=Lax, Path=/, host-only scope, consistent Max-Age, and environment-specific Secure flag", () => {
    const devCookie = getSessionCookieConfig(false);
    expect(devCookie.name).toBe("authjs.session-token");
    expect(devCookie.options.httpOnly).toBe(true);
    expect(devCookie.options.sameSite).toBe("lax");
    expect(devCookie.options.path).toBe("/");
    expect(devCookie.options.secure).toBe(false);
    expect(devCookie.options.maxAge).toBe(SESSION_MAX_AGE_SECONDS);
    expect(devCookie.options.maxAge).toBe(7 * 24 * 60 * 60);
    expect("domain" in devCookie.options).toBe(false);

    const prodCookie = getSessionCookieConfig(true);
    expect(prodCookie.name).toBe("__Secure-authjs.session-token");
    expect(prodCookie.options.httpOnly).toBe(true);
    expect(prodCookie.options.sameSite).toBe("lax");
    expect(prodCookie.options.path).toBe("/");
    expect(prodCookie.options.secure).toBe(true);
    expect(prodCookie.options.maxAge).toBe(SESSION_MAX_AGE_SECONDS);
    expect("domain" in prodCookie.options).toBe(false);
  });
});

describe("Secondary Security Verification — XSS Sinks, URL Guards & Security Headers", () => {
  it("has zero unsafe HTML/JS execution sinks across the entire src/ codebase", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const files = collectSourceFiles(srcRoot);
    expect(files.length).toBeGreaterThan(20);

    const forbiddenPatterns: Array<{ name: string; re: RegExp }> = [
      { name: "dangerouslySetInnerHTML", re: /\bdangerouslySetInnerHTML\b/ },
      { name: "innerHTML", re: /\.innerHTML\b/ },
      { name: "outerHTML", re: /\.outerHTML\b/ },
      { name: "insertAdjacentHTML", re: /\.insertAdjacentHTML\b/ },
      { name: "eval()", re: /\beval\s*\(/ },
      { name: "new Function", re: /\bnew\s+Function\s*\(/ },
    ];

    const violations: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      for (const { name, re } of forbiddenPatterns) {
        if (re.test(content)) {
          violations.push(`${path.relative(process.cwd(), file)}: ${name}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it("blocks dangerous schemes in avatar and action URLs while keeping valid images and links", () => {
    expect(getSafeAvatarImageUrl("javascript:alert(1)")).toBeNull();
    expect(getSafeAvatarImageUrl("vbscript:msgbox(1)")).toBeNull();
    expect(
      getSafeAvatarImageUrl("data:text/html,<script>alert(1)</script>"),
    ).toBeNull();
    expect(
      getSafeAvatarImageUrl("data:image/svg+xml;base64,PHN2Zy8+"),
    ).toBeNull();
    expect(getSafeAvatarImageUrl("//evil.example/a.png")).toBeNull();

    expect(
      getSafeAvatarImageUrl("https://avatars.githubusercontent.com/u/12345"),
    ).toBe("https://avatars.githubusercontent.com/u/12345");
    expect(
      getSafeAvatarImageUrl("data:image/png;base64,iVBORw0KGgo="),
    ).toBe("data:image/png;base64,iVBORw0KGgo=");

    expect(getSafeActionHref("javascript:alert(1)")).toBeNull();
    expect(getSafeActionHref("data:text/html,hi")).toBeNull();
    expect(getSafeActionHref("//evil.example/reset")).toBeNull();
    expect(getSafeActionHref("/forgot-password?token=abc")).toBe(
      "/forgot-password?token=abc",
    );
    expect(
      getSafeActionHref("https://app.devdrill.dev/verify-email?token=abc"),
    ).toBe("https://app.devdrill.dev/verify-email?token=abc");
  });

  it("escapes untrusted XSS payloads in React components and rejects unsafe avatar src", () => {
    const xssName = `علی <script>alert("xss")</script> <img src=x onerror=alert(1)>`;
    const html = renderToStaticMarkup(
      React.createElement(UserAvatar, {
        name: xssName,
        image: "javascript:alert(1)",
      }),
    );

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("javascript:alert");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("verifies strict production CSP and security headers without breaking OAuth, fonts, or streaming", () => {
    const prodCsp = buildContentSecurityPolicy(true);
    expect(prodCsp).toContain("default-src 'self'");
    expect(prodCsp).toContain("script-src 'self' 'unsafe-inline'");
    expect(prodCsp).not.toContain("'unsafe-eval'");
    expect(prodCsp).toContain("style-src 'self' 'unsafe-inline'");
    expect(prodCsp).toContain("object-src 'none'");
    expect(prodCsp).toContain("base-uri 'self'");
    expect(prodCsp).toContain("frame-ancestors 'none'");
    expect(prodCsp).toContain("connect-src 'self'");
    expect(prodCsp).toContain("font-src 'self' data: https://fonts.gstatic.com");
    expect(prodCsp).toContain(
      "form-action 'self' https://accounts.google.com https://github.com",
    );
    expect(prodCsp).toContain("upgrade-insecure-requests");

    const prodHeaders = new Map(
      buildSecurityHeaders(true).map((h) => [h.key, h.value]),
    );
    expect(prodHeaders.get("Strict-Transport-Security")).toBe(
      "max-age=63072000; includeSubDomains; preload",
    );
    expect(prodHeaders.get("X-Content-Type-Options")).toBe("nosniff");
    expect(prodHeaders.get("X-Frame-Options")).toBe("DENY");
    expect(prodHeaders.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(prodHeaders.get("Permissions-Policy")).toBe(
      "camera=(), geolocation=(), microphone=(), payment=()",
    );

    const devHeaders = new Map(
      buildSecurityHeaders(false).map((h) => [h.key, h.value]),
    );
    expect(devHeaders.has("Strict-Transport-Security")).toBe(false);
    expect(devHeaders.get("Content-Security-Policy")).toContain("'unsafe-eval'");
  });

  it("never stores authentication tokens in localStorage or sessionStorage", () => {
    const srcRoot = path.resolve(process.cwd(), "src");
    const files = collectSourceFiles(srcRoot);
    const suspicious: string[] = [];

    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      if (
        /(?:localStorage|sessionStorage)\.setItem\([^)]*(?:access[_-]?token|refresh[_-]?token|auth[_-]?token|session[_-]?token|id[_-]?token|bearer|jwt|secret|password)/i.test(
          content,
        )
      ) {
        suspicious.push(path.relative(process.cwd(), file));
      }
    }

    expect(suspicious).toEqual([]);
  });

  it("extracts durable Supabase avatar object paths without mistaking OAuth or data URIs", () => {
    expect(
      extractSupabaseAvatarPath(`${SUPABASE_AVATAR_PREFIX}user_1/abc-avatar.png`),
    ).toBe("user_1/abc-avatar.png");
    expect(extractSupabaseAvatarPath("https://avatars.githubusercontent.com/u/1")).toBeNull();
    expect(extractSupabaseAvatarPath("data:image/png;base64,abc")).toBeNull();
    expect(extractSupabaseAvatarPath(null)).toBeNull();
  });
});
