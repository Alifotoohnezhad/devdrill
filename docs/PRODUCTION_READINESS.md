# DevDrill — Production Readiness Assessment

> **Assessment Date:** 2026-12-15  
> **Overall Verdict:** **NOT YET DEPLOYABLE WITHOUT RESOLVING EXTERNAL BLOCKERS** — Application codebase, security hardening, unit/security/PDF tests, and production build are clean and hardened, but **4 external environment/infrastructure blockers** MUST be resolved before going live.

---

## Readiness Scorecard by Domain

| Domain | Status | Summary |
| :--- | :--- | :--- |
| **Security Readiness** | **HIGH (Code Complete)** | Server-side JWT `sessionVersion` revocation, IDOR/BOLA guards + audit logs, distributed PostgreSQL/Redis rate limiting (16 scopes), canonical-hash atomic idempotency locks, PDF magic-byte + page-count + timeout limits, OWASP headers + CSP, structured secret-redacting logs. |
| **Authentication Readiness** | **READY PENDING SECRETS** | Credentials, email verification enforcement + resend, single-use hashed password reset, Logout All Devices, and safe OAuth wiring (`allowDangerousEmailAccountLinking: false`) implemented. Requires real `AUTH_SECRET`, `RESEND_API_KEY`, and OAuth credentials. |
| **Database Readiness** | **BLOCKED BY NETWORK** | 15-model normalized Prisma 7 schema + 2 non-destructive SQL migrations (`init` + `security_and_concurrency_hardening`) ready. Live Supabase connectivity timed out (`P1001`) from this machine; migrations have not yet been applied to Supabase or tested against a live PostgreSQL instance. |
| **AI Readiness** | **BLOCKED BY API KEY** | `GeminiProvider` + `GroqProvider` abstraction, failover, retries, timeouts, Zod validation, prompt-injection isolation, 4-tier calibration guardrails, and atomic `UsageLedger` accounting are implemented. Neither `GEMINI_API_KEY` nor `GROQ_API_KEY` is configured in `.env`. |
| **Storage Readiness** | **BLOCKED BY CREDENTIALS** | Private Supabase Storage abstraction with user-scoped paths and short-lived signed URLs is implemented. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are unset. |
| **Testing Readiness** | **PARTIALLY VERIFIED** | 37/37 Vitest unit, calibration, bilingual binary PDF, and security tests pass; `typecheck`, `lint`, and `next build` pass. Live DB integration tests and Playwright browser E2E against a populated database remain pending live DB + AI keys. |
| **Deployment Readiness** | **READY FOR STAGING** | GitHub Actions CI pipeline (`.github/workflows/ci.yml`), `DEPLOYMENT_GUIDE.md`, `PRIVACY_AND_RETENTION.md`, and `/api/health` readiness probe are configured. |

---

## Dependency Vulnerability Audit (`npm audit`)

- **Critical vulnerabilities:** `0`
- **High vulnerabilities:** `3` — all trace to a single upstream transitive dependency inside the Prisma 7 CLI toolchain (`prisma@7.10.1 -> @prisma/config -> effect <= 3.22.0`, advisory `GHSA-7589-6fvf-x4pw`: ReDoS in `Schema.TemplateLiteral`).
- **Risk Assessment:** `effect` is used by `@prisma/config` at CLI/config load time, not on untrusted user HTTP inputs at runtime. Do **not** run `npm audit fix --force` (which downgrades Prisma to `6.12.0` and breaks Prisma 7 `@prisma/adapter-pg`). Track upstream Prisma 7 patch releases that bump `effect > 3.22.0`.

---

## Remaining Risks

1. **Unverified Live PostgreSQL Concurrency**: Atomic locks (`activeStreamLockUntil`, `IdempotencyKey`, `RateLimitBucket`) are verified at the schema/code level and via unit tests, but must be stress-tested against a live PostgreSQL database in staging before production traffic.
2. **Untested Live LLM Prompt Quality**: End-to-end latency, streaming stability, and Persian/English rubric output quality have not been executed against live Gemini/Groq APIs due to missing API keys.
3. **No Malware Scanner on Uploaded PDFs**: PDFs are validated via `%PDF-` magic bytes, size cap (5MB), page-count cap (15 pages), and 10s parse timeout, but no ClamAV/antivirus scanning worker is attached.
4. **No External Error Monitoring / APM**: Structured logs go to stdout; connect Sentry or OpenTelemetry before high-traffic production launch.
5. **CSP `'unsafe-inline'`**: Required currently for Next.js inline runtime/hydration scripts and pre-hydration theme bootstrap; migrate to nonce-based CSP in `src/proxy.ts` for maximum XSS hardening.

---

## Required Production Credentials & Environment Cleanup

Clean up `.env` (remove the duplicate localhost `DATABASE_URL` on line 10) and configure:

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | **Required** | Supabase pooled connection (`:6543`) |
| `DIRECT_URL` | **Required** | Supabase direct/session connection (`:5432`) for migrations |
| `AUTH_SECRET` | **Required** | Replace placeholder with `openssl rand -base64 32` |
| `GEMINI_API_KEY` or `GROQ_API_KEY` | **Required** | Live AI interview, ATS, and evaluation engine |
| `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` | **Recommended** | Private `resumes` & `avatars` object storage buckets |
| `RESEND_API_KEY` & `EMAIL_FROM` | **Recommended** | Real email verification & password recovery delivery |
| `AUTH_GITHUB_ID/SECRET`, `AUTH_GOOGLE_ID/SECRET` | **Optional** | OAuth social sign-in |
| `UPSTASH_REDIS_REST_URL/TOKEN` | **Optional** | Redis-backed distributed rate limiting (PostgreSQL fallback active by default) |

---

## Final Deployment Blockers (Must Complete Before Go-Live)

1. Remove duplicate `DATABASE_URL` line from `.env` and rotate placeholder `AUTH_SECRET`.
2. Establish network access to Supabase PostgreSQL and run `npm run db:migrate:deploy` on an isolated staging database first, then verify `GET /api/health` returns `database: "connected"`.
3. Add at least one live AI provider key (`GEMINI_API_KEY` or `GROQ_API_KEY`) and execute a full manual + Playwright E2E journey (Register → Verify → Upload Resume → Interview → Stream → Evaluate → Download Persian & English PDF → Practice Weak Topics → Export Data → Logout All Devices).
4. Configure automated daily database backups / PITR in Supabase and test one restore into a staging database.
