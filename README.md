<div align="center">

# DevDrill

### AI-Powered Technical Interview, Resume ATS & Seniority Assessment Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-devdrill--one.vercel.app-10b981?style=for-the-badge&logo=vercel&logoColor=white)](https://devdrill-one.vercel.app)
[![CI](https://github.com/Alifotoohnezhad/devdrill/actions/workflows/ci.yml/badge.svg)](https://github.com/Alifotoohnezhad/devdrill/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-149eca?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7.10-2d3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase%20TLS-4169e1?logo=postgresql&logoColor=white)](https://supabase.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)

**Live Application:** [https://devdrill-one.vercel.app](https://devdrill-one.vercel.app) · **Health Endpoint:** [`/api/health`](https://devdrill-one.vercel.app/api/health)

*Full-stack, bilingual (**English LTR / Persian RTL**), dual-theme (**Dark / Light**) SaaS platform built with production security controls, verified PostgreSQL TLS, streaming AI orchestration, and binary PDF reporting.*

<br />

<a href="https://devdrill-one.vercel.app">
  <img src="public/images/showcase/social-preview.png" alt="DevDrill — AI Technical Interview & Seniority Assessment Platform" width="100%" />
</a>

</div>

---

## Overview

**DevDrill** simulates realistic technical interviews across **25 engineering disciplines**, evaluates candidate responses against structured seniority rubrics (**Intern → Distinguished**), analyzes uploaded PDF resumes privately for ATS readiness, and generates bilingual evaluation reports with targeted **Weak-Topic Practice** drills.

Built as a production-grade full-stack engineering showcase—not a thin LLM wrapper—DevDrill implements server-authoritative state machines, verified Root CA TLS to Supabase PostgreSQL, fail-closed JWT session revocation, exact-origin CSRF protection, atomic PostgreSQL rate limiting, idempotency locks, and 84 automated tests.

> **Try it live:** Visit [devdrill-one.vercel.app](https://devdrill-one.vercel.app) — start an instant **Guest Demo** without signing up, or sign in with **Email/Password**, **Google**, or **GitHub**.

---

## Product Showcase

### Smart Multi-Domain Skill Studio & Interview Setup
Configure Standard or Resume-Based interviews across **25 engineering domains**, **158+ canonical skills**, **8 seniority tiers**, and session duration with persistent multi-domain selections.

![DevDrill Smart Multi-Domain Skill Studio & Interview Setup](public/images/showcase/setup-skill-studio.png)

### Live Streaming Interview Room & Code Editor
Adaptive AI follow-ups streamed in real time via Groq / Google Gemini, paired with an LTR code snippet editor, live timer & draft persistence across refreshes/disconnects, and transparently disclosed Live Hints.

![DevDrill Live Streaming Interview Room & Code Editor](public/images/showcase/live-interview.png)

### Seniority Calibration Report & Bilingual PDF Export
Evidence-backed 4-pillar scoring rubric, calibrated seniority tier with confidence rating, question-by-question critique, on-demand EN ↔ FA translation, server-rendered binary PDF export (`pdf-lib` + `Vazirmatn`), and 1-click **Practice Weak Topics**.

![DevDrill Seniority Calibration Report & Bilingual PDF Export](public/images/showcase/evaluation-report.png)

---

## Core Capabilities

### 1. Extensible Engineering Taxonomy & Smart Skill Studio
- **25 Engineering Domains** across **6 Categories**, **20 Specializations**, **72 Programming Languages**, and **158 Canonical Technologies** seeded into PostgreSQL.
- Multi-domain skill picker preserves selected skills across domain switches, enforces explicit configuration before interview launch, and dynamically adapts interviewer persona and evaluation rubrics.

### 2. Standard & Resume-Based Interview Modes
- **Standard Interview:** No resume required; evaluates chosen domains, skills, target seniority, and question count (3–10 questions).
- **Resume-Based Interview:** Strictly requires a valid uploaded PDF resume (enforced in both UI and server API), isolates uploaded resumes per session, validates `%PDF-` magic bytes, extracts text server-side via `unpdf`, stores binaries in private Supabase Storage buckets, and delivers structured ATS feedback.

### 3. Resilient Live Interview Engine
- **Server-Authoritative 9-State Machine:** `CREATED → PREPARING → READY → IN_PROGRESS → EVALUATING → COMPLETED` (plus `FAILED`, `CANCELLED`, `EXPIRED`).
- **Live Streaming & Code Editor:** Real-time AI follow-ups via Vercel AI SDK streaming, LTR syntax-friendly code editor (even inside Persian RTL views), and transparently disclosed **Live Hints**.
- **Fault Tolerance:** Continuous draft & timer persistence across browser refreshes and transient network drops, automatic completion on final answer or timer expiration, stale evaluation-lock recovery, and resume-from-reports support.

### 4. Seniority Calibration & Bilingual Binary PDF Reports
- **8-Tier Seniority Calibration:** `Intern`, `Junior`, `Mid-Level`, `Senior`, `Lead`, `Staff`, `Principal`, and `Distinguished` calibrated across a 4-pillar rubric (*Technical Accuracy, Problem Solving, Code Quality, Communication*).
- **Binary PDF Generation:** Server-side `pdf-lib` export (`/api/evaluation/[sessionId]/pdf`) with embedded `Vazirmatn` TTF font for crisp mixed-language **Persian RTL** and **English LTR** rendering, charts via Recharts, on-demand report translation, and 1-click **Practice Weak Topics** with before/after score deltas.

### 5. Provider-Agnostic AI Orchestration
- Supports **Groq** (`@ai-sdk/groq`) and **Google Gemini** (`@ai-sdk/google`) via Vercel AI SDK (`ai@7`) with configurable primary/fallback providers, bounded retries with backoff, hard request timeouts, strict Zod schema validation, and atomic `UsageLedger` token & cost accounting.

### 6. Bilingual UX & Accessibility
- Full **English (LTR)** and **Persian (RTL)** localization (UI, validation errors, API error codes, toasts, reports, and PDFs) with local `IRANSansWeb` font hosting (zero build-time external font network dependency).
- Emerald & Slate **Dark / Light** themes, custom accessible tooltips/alerts, upload progress bar, and a 90° 3D glass-prism cube transition between `/login` and `/register` respecting `prefers-reduced-motion` and `inert` focus safety.

---

## System Architecture

```mermaid
flowchart LR
  Browser["Next.js 16 Client\n(React 19, RTL/LTR, Tailwind v4)"]
  Proxy["src/proxy.ts\nCanonical Host Redirect\nExact-Origin CSRF + Request-ID"]
  Routes["App Router & 27 API Routes\nZod Validation + Idempotency\nAuth.js v5 + Ownership Guards"]
  Services["Domain Services\nAuth, Interview State Machine,\nEvaluation, Resume ATS, PDF"]
  DB[("Supabase PostgreSQL\nPrisma 7 + pg.Pool\nVerified Root CA TLS")]
  Storage[("Supabase Private Storage\nresumes & avatars buckets\nShort-Lived Signed URLs")]
  AI["AI Provider Layer\nGroq / Google Gemini\nZod Output + UsageLedger"]

  Browser -->|HTTPS + HttpOnly Cookie| Proxy
  Proxy --> Routes
  Routes --> Services
  Services -->|"rejectUnauthorized: true\nSUPABASE_CA_CERT"| DB
  Services --> Storage
  Services --> AI
```

---

## Security & Production Engineering Highlights

| Security Control | Implementation | Verification |
| :--- | :--- | :--- |
| **Authentication & Revocation** | Auth.js v5 (`strategy: "jwt"`), `bcryptjs` (cost 12), constant-time dummy hash on unknown email, Google & GitHub OAuth (`allowDangerousEmailAccountLinking: false`), **fail-closed `User.sessionVersion`** checked on every JWT & `getCurrentUser()` call, global revocation on logout / password change / password reset | Real PostgreSQL integration suite (`6/6 PASS`) |
| **Cookie Hardening** | Host-only `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production (`__Secure-authjs.session-token`), 7-day `Max-Age` aligned with JWT TTL; guest demo cookie hashed with SHA-256 in DB; zero auth tokens in `localStorage`/`sessionStorage`/URLs | Unit & security tests (`PASS`) |
| **Exact-Origin CSRF Defense** | Centralized `src/lib/security/csrf.ts` in `src/proxy.ts`: exact `scheme+host+port` allowlist, blocks `Sec-Fetch-Site: cross-site` **and** `same-site` (sibling subdomains), validates `Referer`, blocks cookie mutations missing Origin/Referer, exempts only Auth.js internal callbacks with strict segment boundaries | Dedicated CSRF regression suite (`PASS`) |
| **Verified PostgreSQL TLS** | Centralized `src/lib/db-config.ts` shared by runtime `src/lib/db.ts` and `prisma/seeds/seed.ts`: validates `SUPABASE_CA_CERT` via Node `crypto.X509Certificate`, strips conflicting `sslmode` URL params, enforces **`rejectUnauthorized: true`** (zero TLS bypasses anywhere in codebase) | Unit TLS/X.509 suite + live Vercel/Supabase `/api/health` (`PASS`) |
| **Authorization & IDOR/BOLA** | Server-side `assertSessionAccess` & `assertResumeOwnership` across all 27 API routes and Server Components; strips `expectedConcepts`, `guestTokenHash`, and `activeStreamLockUntil` from active sessions and user data exports | Cross-user & guest IDOR tests on real PostgreSQL (`403 FORBIDDEN`) |
| **XSS, Headers & CSP** | Zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function` across `src/`; strict avatar/link URL scheme guards; production CSP (`object-src 'none'`, `frame-ancestors 'none'`, `connect-src 'self'`, OAuth `form-action`, no `'unsafe-eval'`), HSTS, `X-Content-Type-Options: nosniff`, `Permissions-Policy` | Static AST/source scan + React SSR escape tests (`PASS`) |
| **Rate Limiting & Idempotency** | Upstash Redis REST with **atomic PostgreSQL `INSERT ... ON CONFLICT DO UPDATE` fallback**, spoof-resistant client IP resolution, per-user/per-IP/per-email limits, and scoped `IdempotencyKey` locking | Concurrency tests on real PostgreSQL (`0` P2002 races) |
| **AI & File Security** | `%PDF-` & raster image magic-byte verification, size/page/timeout caps, private storage buckets with durable `supabase-avatar://` keys & orphan cleanup, XML-delimited prompt-injection tagging (EN + FA), value-level log redaction (`postgresql://`, `Bearer`, API keys, JWTs) | Automated security suites (`PASS`) |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, Turbopack, `src/proxy.ts`) + React `19.3.1` |
| **Language & Styling** | TypeScript 5 (`strict: true`) + Tailwind CSS `4.3.3` |
| **Database & ORM** | PostgreSQL (Supabase) + Prisma `7.10.1` (`@prisma/adapter-pg`, `pg@8.23.1`) |
| **Authentication** | Auth.js v5 (`next-auth@5.0.0-beta.32`, `@auth/prisma-adapter`, `bcryptjs`) |
| **AI Orchestration** | Vercel AI SDK (`ai@7.1.5`, `@ai-sdk/groq`, `@ai-sdk/google`) + Zod `4.6.7` |
| **PDF & Visualization** | `unpdf` (PDF parsing) · `pdf-lib` + `@pdf-lib/fontkit` + `vazirmatn` (bilingual PDF export) · Recharts · Lucide React |
| **Object Storage** | Supabase Private Storage (`@supabase/supabase-js@2.120.0`) |
| **Testing & CI** | Vitest `5.1.2` · Playwright `1.66.0` · ESLint · GitHub Actions |

---

## Project Structure

```text
devdrill/
├── prisma/
│   ├── schema.prisma                # 23 normalized models (Auth, Interviews, Reports, Taxonomy, Audit, RateLimit)
│   ├── migrations/                  # 5 versioned PostgreSQL SQL migrations
│   └── seeds/seed.ts                # Idempotent taxonomy seed (reuses centralized TLS pool config)
├── src/
│   ├── app/
│   │   ├── (marketing)/             # Bilingual landing page
│   │   ├── (auth)/                  # 3D prism-cube Login/Register layout + forgot/reset/verify
│   │   ├── (app)/                   # Dashboard, Setup, Interview Room, Reports, Settings
│   │   └── api/                     # 27 validated Route Handlers (auth, interview, evaluation, resume, user, health)
│   ├── components/                  # Shared UI primitives, layout shell, providers, avatar/URL guards
│   ├── config/                      # Zod environment validation, taxonomy catalogs, domain rubrics
│   ├── features/                    # Modular client views (auth, dashboard, setup, interview, report, settings)
│   ├── lib/                         # db-config.ts (TLS/CA), db.ts, auth/, ai/, rate-limit/, security/, logging/, i18n/
│   ├── services/                    # Server business logic (auth, interview, evaluation, resume, storage, pdf-report, usage)
│   ├── validators/                  # Shared Zod input & structured-output schemas
│   └── proxy.ts                     # Canonical host redirect, exact-origin CSRF guard, X-Request-Id
├── tests/
│   ├── unit/                        # Domain, taxonomy, calibration, validators, PDF export, TLS/CA config
│   ├── security/                    # CSRF, XSS/CSP, cookie flags, log redaction, prompt injection, IDOR
│   ├── integration/                 # Real PostgreSQL auth lifecycle, sessionVersion, IDOR & atomic rate-limit concurrency
│   └── e2e/                         # Playwright end-to-end user journeys
└── docs/                            # Architecture, ADRs, API reference, security audits & deployment runbook
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js 22+** (tested on Node 24 / 26)
- **PostgreSQL 15+** (local instance or Supabase cloud)
- At least one AI provider key (**Groq** or **Google Gemini**)

### 1. Clone & install dependencies
```bash
git clone https://github.com/Alifotoohnezhad/devdrill.git
cd devdrill
npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env
```
Minimum required variables for local development:
- `DATABASE_URL` & `DIRECT_URL` (e.g., `postgresql://postgres:password@localhost:5432/devdrill`)
- `AUTH_SECRET` (generate via `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`)
- `AI_PRIMARY_PROVIDER` (`groq` or `gemini`) and corresponding `GROQ_API_KEY` or `GEMINI_API_KEY`

> Leave `SUPABASE_CA_CERT` empty for local `localhost` PostgreSQL. It is required only when connecting to Supabase cloud Pooler (`*.supabase.com` / `*.supabase.co`).

### 3. Generate Prisma client, migrate & seed taxonomy
```bash
npm run db:generate
npm run db:migrate:deploy
npm run db:seed
```

### 4. Start the development server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Automated Testing & Verification

| Suite | Command | Scope |
| :--- | :--- | :--- |
| **TypeScript Strict Check** | `npm run typecheck` | Full-repo `tsc --noEmit` |
| **Linting** | `npm run lint` | ESLint + Next.js rules |
| **Unit, Security & TLS Suites** | `npm test` | **78 tests across 13 files** (CSRF, XSS/CSP, cookie flags, X.509 CA validation, PDF generation, rubrics, taxonomy, validators) |
| **PostgreSQL Integration Suite** | `RUN_DB_INTEGRATION=1 npx vitest run tests/integration/auth-security-lifecycle.test.ts --pool=forks --maxWorkers=1` | **6 real PostgreSQL tests** (bcrypt registration, concurrent reset-token replay, fail-closed `sessionVersion`, cross-user IDOR, atomic rate-limit concurrency, account deletion PII scrub) |
| **End-to-End (Playwright)** | `npm run test:e2e` | Browser user journeys (setup, auth cube, CSRF, bilingual flows) |
| **Production Build** | `npm run build` | Next.js 16 Turbopack offline-safe production build |

---

## Production Deployment (Vercel + Supabase)

### Required Environment Variables (Vercel — Production & Preview)
| Variable | Scope | Notes |
| :--- | :--- | :--- |
| `DATABASE_URL` | Build + Runtime | Supabase **Transaction Pooler (port `6543`)** with `?pgbouncer=true&sslmode=require` |
| `DIRECT_URL` | Build | Supabase **Session Pooler / Direct (port `5432`)** with `?sslmode=require` |
| `SUPABASE_CA_CERT` | Build + Runtime | Official Supabase Root CA (`prod-ca-2021.crt`, raw PEM or Base64) for `rejectUnauthorized: true` |
| `NEXT_PUBLIC_APP_URL` | Build + Runtime | Canonical HTTPS URL (e.g. `https://devdrill-one.vercel.app`) — set as **Config** |
| `AUTH_SECRET` | Runtime | Cryptographically random 32+ byte Base64 secret |
| `AUTH_TRUST_HOST` | Runtime | `true` |
| `AI_PRIMARY_PROVIDER` | Runtime | `groq` or `gemini` |
| `GROQ_API_KEY` / `GEMINI_API_KEY` | Runtime | Primary AI key (configure both for automatic structured failover) |
| `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` | Runtime | Supabase project URL & Secret key for private `resumes` and `avatars` buckets |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Runtime | *(Optional)* Callback: `<APP_URL>/api/auth/callback/google` |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET` | Runtime | *(Optional)* Callback: `<APP_URL>/api/auth/callback/github` |
| `RESEND_API_KEY` / `REQUIRE_EMAIL_VERIFICATION` | Runtime | *(Optional)* Set `true` with verified Resend domain for mandatory email verification |

### Recommended Vercel Build Command
```bash
npx prisma generate && npx prisma migrate deploy && npm run build
```
*(Run `npm run db:seed` once during initial environment bootstrap or when updating `src/config/taxonomy/*`.)*

Verify live readiness at `GET /api/health` — returns HTTP `200` with `readiness: "ready"` and `database: "connected"` only when PostgreSQL TLS, `AUTH_SECRET`, and HTTPS `NEXT_PUBLIC_APP_URL` all pass validation.

---

## Documentation & Audit Reports

| Category | Documents |
| :--- | :--- |
| **Architecture & Design** | [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) · [Database Design](docs/architecture/DATABASE_DESIGN.md) · [AI Architecture](docs/architecture/AI_ARCHITECTURE.md) · [ADRs](docs/architecture/DECISIONS.md) · [Taxonomy Architecture](docs/TAXONOMY_ARCHITECTURE.md) |
| **API & Rubrics** | [API Reference](docs/api/API_REFERENCE.md) · [Domain Rubrics](docs/INTERVIEW_DOMAIN_RUBRICS.md) · [Engineering Domain Taxonomy](docs/ENGINEERING_DOMAIN_TAXONOMY.md) |
| **Security & Audits** | [Final Security Audit](docs/FINAL_SECURITY_AUDIT.md) · [Secondary Security Verification](docs/SECONDARY_SECURITY_VERIFICATION.md) · [Final Engineering Audit](docs/FINAL_ENGINEERING_AUDIT.md) · [Threat Model](docs/security/THREAT_MODEL.md) |
| **QA & Operations** | [Final QA Test Report](docs/FINAL_QA_TEST_REPORT.md) · [Deployment Runbook](docs/DEPLOYMENT_RUNBOOK.md) · [Production Environment Checklist](docs/PRODUCTION_ENVIRONMENT_CHECKLIST.md) · [Known Issues](docs/KNOWN_ISSUES.md) |

---

## Author & License

Built by **[Ali Fotoohnezhad](https://github.com/Alifotoohnezhad)**.  
Released under the [MIT License](LICENSE).
