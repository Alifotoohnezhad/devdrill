# DevDrill — Security Guidelines

## OWASP Web Security Controls

- **Authentication**: Auth.js v5 with bcryptjs (12 rounds), strong password policy (8+ chars, letter, number, symbol), normalized lowercase emails, single-use expiring verification/reset tokens (hashed with SHA-256 before DB storage), and non-enumerating recovery responses.
- **Authorization (IDOR/BOLA Defense)**: Every resource operation verifies identity and ownership server-side via `assertSessionAccess()` and `assertResumeOwnership()`. Unauthorized access attempts are recorded in `AuditLog`.
- **Guest Isolation**: Guest demo sessions bind to a SHA-256 hash (`guestTokenHash`) of an `HttpOnly`, `SameSite=Lax` cookie, preventing cross-guest access.
- **Injection & XSS**: Parameterized Prisma queries everywhere; zero `dangerouslySetInnerHTML` for user or AI content; strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and production HSTS in `next.config.ts`.
- **Open Redirects**: All redirect targets pass through `getSafeRedirectPath()`.
- **File Security**: Never trusts browser MIME types; verifies `%PDF-` magic bytes for resumes and JPEG/PNG/WebP magic bytes for avatars; enforces user-scoped storage paths (`${userId}/${uuid}-${safeName}`); uses private Supabase Storage buckets with short-lived signed URLs.
- **Distributed Rate Limiting**: Per-endpoint rules (`auth:login`, `resume:upload`, `interview:create`, `evaluation:run`, etc.) backed by Upstash Redis REST API with automatic transactional PostgreSQL (`RateLimitBucket`) fallback.

## Secret Rotation Procedure

1. Generate new secret (`openssl rand -base64 32` for `AUTH_SECRET`, or rotate API key in Gemini/Groq/Supabase/OAuth console).
2. Update the variable in your production hosting secret manager (e.g., Vercel Environment Variables).
3. Trigger a zero-downtime redeploy.
4. Revoke the previous key in the external provider dashboard after verifying `/api/health`.
5. Never commit `.env` or print secret values in CI logs.
