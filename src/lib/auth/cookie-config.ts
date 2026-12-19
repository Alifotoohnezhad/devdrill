/**
 * Single source of truth for Auth.js session cookie attributes and lifetime.
 * Host-only cookie (no Domain attribute) prevents untrusted sibling subdomains from sharing or overwriting sessions.
 */
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface SessionCookieConfig {
  name: string;
  options: {
    httpOnly: true;
    sameSite: "lax";
    path: "/";
    secure: boolean;
    maxAge: number;
  };
}

export function getSessionCookieConfig(isProd: boolean): SessionCookieConfig {
  return {
    name: isProd ? "__Secure-authjs.session-token" : "authjs.session-token",
    options: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: isProd,
      maxAge: SESSION_MAX_AGE_SECONDS,
    },
  };
}
