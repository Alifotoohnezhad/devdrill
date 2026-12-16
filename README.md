# DevDrill — AI Technical Interview & Seniority Assessment SaaS

DevDrill is a full-stack, bilingual (**English LTR / Persian RTL**), dual-theme (**Emerald & Slate Dark / Light**) SaaS platform engineered with **Next.js 16**, **React 19**, **TypeScript (Strict Mode)**, **Tailwind CSS v4**, **PostgreSQL + Prisma 7**, **Auth.js v5**, and the **Vercel AI SDK**.

It evaluates software engineers across **9 specialized engineering disciplines**, analyzes PDF resumes privately, streams adaptive follow-up questions, calibrates seniority levels (**Junior → Mid-Level → Senior → Staff**) using evidence-based rubrics, and turns weak topics into linked remediation drills.

---

## Key Features

- **9 Engineering Domains with Dynamic Tech Stacks**: Frontend, Backend, Full-Stack, Mobile, DevOps & Cloud, AI/ML & Data, Cybersecurity, QA & Automation, and Game Dev & Systems. Selecting a domain updates stacks, interviewer persona, and rubric criteria.
- **Provider-Agnostic AI Layer**: Switch seamlessly between **Google Gemini** (`@ai-sdk/google`) and **Groq** (`@ai-sdk/groq`) with automatic failover, bounded retries with exponential backoff + jitter, hard timeouts, Zod-validated structured outputs, and atomic `UsageLedger` cost & quota tracking.
- **Live Interview Engine**: Explicit 9-state server-validated state machine (`CREATED → PREPARING → IN_PROGRESS → EVALUATING → COMPLETED`), live Vercel AI SDK streaming, LTR syntax-highlighted code editor, live timer, optional browser speech-to-text, and transparently disclosed Live Hints.
- **Secure Resume PDF & ATS Pipeline**: Verifies `%PDF-` magic bytes, extracts text server-side via `unpdf`, wraps untrusted resume content against prompt injection, uploads to private Supabase Storage, and delivers structured ATS feedback with a clear product-estimate disclaimer.
- **Evidence-Based Seniority Calibration & Reports**: 4-pillar rubric (Technical Accuracy, Problem Solving, Code Quality, Communication), independent Staff/Senior/Mid/Junior guardrails, question-by-question critique, binary PDF export (`/api/evaluation/[sessionId]/pdf`), print-ready RTL/LTR PDF export, and 1-click **Practice Weak Topics** with before/after comparison.
- **Security-First Engineering**: Auth.js v5 (Credentials + Google/GitHub OAuth), bcryptjs (cost 12), single-use expiring verification/reset tokens, centralized ownership checks (IDOR/BOLA defense), isolated guest demo cookies, CSP & OWASP security headers, structured log redaction, and distributed rate limiting (Upstash Redis with PostgreSQL fallback).

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | Next.js 16.5 (App Router, `proxy.ts`, `cacheComponents`) + React 19 |
| Language & Styling | TypeScript (Strict) + Tailwind CSS v4 (Emerald & Slate design tokens) |
| Database & ORM | PostgreSQL (Supabase) + Prisma 7 (`@prisma/adapter-pg`) |
| Authentication | Auth.js v5 (`next-auth@beta`, `@auth/prisma-adapter`, `bcryptjs`) |
| AI Orchestration | Vercel AI SDK (`ai`, `@ai-sdk/google`, `@ai-sdk/groq`) + Zod |
| Charts & Icons | Recharts + Lucide React |
| PDF Processing & Export | `unpdf` + `pdf-lib` + print-optimized RTL/LTR CSS |
| Storage | Supabase Private Storage Buckets (`@supabase/supabase-js`) |
| Testing & CI | Vitest + Playwright + GitHub Actions |

---

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```
Minimum variables for full local execution:
- `DATABASE_URL` & `DIRECT_URL` (PostgreSQL / Supabase)
- `AUTH_SECRET` (`openssl rand -base64 32`)
- `GEMINI_API_KEY` or `GROQ_API_KEY`

### 3. Generate Prisma client & apply migrations
```bash
npm run db:generate
npm run db:migrate:deploy
```

### 4. Run development server
```bash
npm run dev
```

---

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js 16 development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run typecheck` | Run strict `tsc --noEmit` |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit & security test suites |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run db:generate` | Regenerate Prisma 7 client |
| `npm run db:migrate:deploy` | Apply versioned SQL migrations safely |

---

## Documentation

- [System Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [Database Design & ER Diagram](docs/architecture/DATABASE_DESIGN.md)
- [AI Engineering Architecture](docs/architecture/AI_ARCHITECTURE.md)
- [Architecture Decisions (ADRs)](docs/architecture/DECISIONS.md)
- [API Reference](docs/api/API_REFERENCE.md)
- [Security Guidelines](docs/security/SECURITY_GUIDELINES.md)
- [Threat Model](docs/security/THREAT_MODEL.md)
- [Test Plan](docs/testing/TEST_PLAN.md)
- [Deployment & Rollback Guide](docs/deployment/DEPLOYMENT_GUIDE.md)
- [Project Progress Tracker](docs/PROJECT_PROGRESS.md)
