# Architecture Decision Records (ADRs)

## ADR-001: PostgreSQL + Prisma 7 with `@prisma/adapter-pg`
- **Decision**: Use PostgreSQL on Supabase with Prisma 7 driver adapter (`@prisma/adapter-pg`) and Node.js runtime.
- **Rationale**: Strong relational integrity across `User`, `Resume`, `InterviewSession`, `InterviewQuestion`, `InterviewMessage`, `EvaluationReport`, and `QuestionEvaluation`. End-to-end TypeScript safety and controlled SQL migrations via `DIRECT_URL`.

## ADR-002: Next.js 16 `proxy.ts` Convention
- **Decision**: Use Next.js 16's `src/proxy.ts` instead of deprecated `middleware.ts`, keeping route protection lightweight and performing full DB-backed authorization inside Server Components and Route Handlers.
- **Rationale**: Next.js 16 deprecates `middleware.ts` in favor of `proxy.ts`. Keeping DB checks in Node.js server layers avoids runtime limitations and enforces defense-in-depth.

## ADR-003: Auth.js v5 with Database-Backed Session Revocation & Credentials + OAuth
- **Decision**: Use `next-auth@5.0.0-beta.32` (official Next.js 16 & React 19 peer support) with `@auth/prisma-adapter`, `bcryptjs` password hashing, and configurable Google/GitHub OAuth providers.
- **Rationale**: Supports both email/password and OAuth seamlessly, allows instant session invalidation on password change, and degrades gracefully when OAuth credentials are unset in development.

## ADR-004: Provider-Agnostic AI Layer via Vercel AI SDK
- **Decision**: Abstract AI execution behind `AIProvider` (`GeminiProvider`, `GroqProvider`) using `ai`, `@ai-sdk/google`, and `@ai-sdk/groq`, with strict Zod validation, bounded retries, timeouts, and automatic fallback.
- **Rationale**: Eliminates vendor lock-in, prevents malformed AI JSON from corrupting the database, and controls token costs atomically via `UsageLedger`.

## ADR-005: Distributed Rate Limiting with Redis-First + PostgreSQL Fallback
- **Decision**: Support Upstash Redis REST API when configured, and fall back to a transactional PostgreSQL `RateLimitBucket` table instead of an in-memory Map.
- **Rationale**: Multi-instance serverless deployments (e.g., Vercel) do not share process memory. A PostgreSQL fallback guarantees real distributed rate limiting out of the box without requiring extra infrastructure.

## ADR-006: Bilingual PDF Reports (RTL-Safe Print View + Binary PDF API)
- **Decision**: Provide both a server-side binary PDF download endpoint (`/api/reports/[sessionId]/pdf` via `pdf-lib`) and a dedicated print-optimized bilingual RTL/LTR PDF view (`/reports/[sessionId]/print` using Vazirmatn + Inter + HarfBuzz shaping).
- **Rationale**: Guarantees pixel-perfect Persian RTL ligatures, SVG charts, and LTR code blocks while also offering programmatic binary PDF generation protected by session ownership checks.
