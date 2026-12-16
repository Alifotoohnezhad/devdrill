# DevDrill — Production Deployment & Rollback Guide

## Prerequisites

1. **PostgreSQL Database** (Supabase recommended) with both pooled (`DATABASE_URL`, port `6543`) and direct/session (`DIRECT_URL`, port `5432`) URLs.
2. **AI Provider API Key**: `GEMINI_API_KEY` and/or `GROQ_API_KEY`.
3. **Auth Secret**: Strong random secret (`openssl rand -base64 32`) in `AUTH_SECRET`.
4. **Optional Integrations**:
   - GitHub / Google OAuth Client ID & Secret
   - Supabase Storage (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, private buckets `resumes` & `avatars`)
   - Upstash Redis REST credentials for Redis-backed rate limiting (PostgreSQL fallback active automatically)
   - `RESEND_API_KEY` for transactional verification & password reset emails

## OAuth Callback URLs

Configure in GitHub & Google Developer Consoles:
- `https://<your-domain>/api/auth/callback/github`
- `https://<your-domain>/api/auth/callback/google`

## Deployment Steps (Vercel / Node.js Host)

1. Set all production environment variables (never reuse development secrets).
2. Run controlled database migrations (NEVER run `prisma migrate reset` in production):
   ```bash
   npx prisma migrate deploy
   ```
3. Build and start:
   ```bash
   npm ci
   npx prisma generate
   npm run build
   npm run start
   ```
4. Verify readiness at `GET /api/health` (`status: "ok"`, `database: "connected"`).

## Backup & Rollback Procedure

- Enable automated daily Point-in-Time Recovery (PITR) or scheduled backups in Supabase before running migrations.
- For application rollback: promote the previous immutable deployment build in Vercel.
- For schema rollback: prefer forward-fix migrations; restore from pre-migration database snapshot only during scheduled maintenance if data integrity is impacted.
