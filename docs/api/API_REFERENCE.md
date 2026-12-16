# DevDrill — API Reference

All JSON API endpoints follow a standardized envelope:

- **Success**: `{ "success": true, "data": ..., "requestId": "<uuid>" }`
- **Error**: `{ "success": false, "errorCode": "...", "message": "...", "requestId": "<uuid>" }`

## System
- `GET /api/health` — Returns liveness, database readiness, latency, and boolean integration availability (no secrets).

## Authentication
- `POST /api/auth/register` — Register email/password account + create FREE subscription + issue verification token.
- `POST /api/auth/login` — Rate-limited credentials sign-in via Auth.js v5.
- `POST /api/auth/logout` — Signs out current session and writes `AUTH_LOGOUT` audit log.
- `POST /api/auth/logout-all` — Increments `User.sessionVersion`, deletes DB sessions, revokes ALL active JWTs across devices, and writes `AUTH_LOGOUT_ALL_DEVICES`.
- `POST /api/auth/resend-verification` — Rate-limited non-enumerating resend of single-use email verification link.
- `POST /api/auth/verify-email` — Verifies single-use email token.
- `POST /api/auth/forgot-password` — Issues single-use recovery token (non-enumerating).
- `POST /api/auth/reset-password` — Resets password and invalidates stored sessions.
- `GET /api/auth/oauth-status` — Reports whether GitHub/Google OAuth are configured.
- `GET|POST /api/auth/[...nextauth]` — Auth.js v5 OAuth & session handlers.

## User Profile & Settings
- `GET /api/user/profile` — Returns authenticated user profile DTO.
- `PATCH /api/user/profile` — Updates name, primary domain, language (`en`/`fa`), and theme (`dark`/`light`).
- `POST /api/user/password` — Updates password and invalidates other sessions.
- `POST|DELETE /api/user/avatar` — Uploads (magic-byte validated) or removes user avatar.
- `GET /api/user/export` — Rate-limited GDPR JSON export of user profile, resume metadata, interview transcripts, reports, and usage summary.
- `DELETE /api/user/account` — Password-confirmed permanent account deletion (removes Supabase Storage resume files + cascades DB deletion).

## Dashboard & Resumes
- `GET /api/dashboard?page=1&pageSize=8` — Returns KPIs, 6-session trend, 4-pillar breakdown, and paginated history.
- `GET /api/resume` — Lists authenticated user's resumes (without exposing raw extracted text).
- `POST /api/resume` — Uploads PDF (magic bytes + `unpdf` extraction) and runs structured ATS analysis.
- `DELETE /api/resume/[resumeId]` — Deletes owned resume from storage and database.

## Interview Engine & Evaluation
- `POST /api/interview` — Creates session (`X-Idempotency-Key` supported; supports authenticated users & isolated guest demos).
- `GET /api/interview/[sessionId]` — Fetches owned session, questions, and messages.
- `DELETE /api/interview/[sessionId]` — Cancels active session cleanly.
- `POST /api/interview/[sessionId]/answer` — Persists candidate answer and streams AI follow-up via Vercel AI SDK.
- `POST /api/interview/[sessionId]/hint` — Generates live hint and flags session as `assistedWithHints = true`.
- `GET /api/evaluation/[sessionId]` — Returns evaluation report + parent comparison (if weak-topic drill).
- `POST /api/evaluation/[sessionId]` — Runs calibrated structured evaluation and persists report transactionally.
- `POST /api/evaluation/[sessionId]/practice` — Launches linked child session targeting previous weak topics.
- `GET /api/evaluation/[sessionId]/pdf` — Downloads ownership-verified binary PDF report.
