# DevDrill — System Architecture

## Architectural Style

DevDrill follows a **Feature-Driven, Layered Full-Stack Architecture** built on Next.js 16 App Router (Node.js runtime) with strict separation of concerns:

```mermaid
flowchart TD
    UI["Presentation Layer\n(App Router Pages, Components, Theme/i18n Context)"]
    API["Transport Layer\n(Thin Route Handlers, Zod Validation, Request IDs, Rate Limits)"]
    SVC["Application & Domain Services\n(Auth, Interview Engine, Evaluation, Resume ATS, Usage, Storage)"]
    INFRA["Infrastructure Layer\n(Prisma 7 + PostgreSQL, Auth.js v5, Vercel AI SDK, Supabase Storage)"]

    UI --> API
    UI --> SVC
    API --> SVC
    SVC --> INFRA
```

## Layer Boundaries

1. **Presentation (`src/app`, `src/components`, `src/features`)**
   - Server Components by default for initial data loading and layout shells.
   - Client Components strictly for interactive workflows (live interview room, charts, forms, theme/language toggles, voice-to-text).
   - Zero database queries or secret access inside presentation components.

2. **API Transport (`src/app/api/*`)**
   - Thin route handlers delegating immediately to services.
   - Standardized response envelope (`{ success, data, requestId }` / `{ success: false, errorCode, message, requestId }`).
   - Centralized authentication, resource ownership checks, Zod validation, rate limiting, and idempotency keys.

3. **Domain & Application Services (`src/services/*`)**
   - `auth/`: registration, credential verification, OAuth linking, email verification, password reset, session revocation, audit logging.
   - `ai/`: provider abstraction (`GeminiProvider`, `GroqProvider`), versioned prompts, Zod-validated structured outputs, retries with backoff, timeouts, fallback switching.
   - `interview/`: explicit 9-state interview state machine, question generation, answer persistence, streaming follow-ups, hint tracking.
   - `evaluation/`: evidence-based 4-pillar rubric, 4-tier seniority assessment (`JUNIOR` → `STAFF`), transactional report persistence, weak-topic practice lineage.
   - `resume/`: magic-byte PDF verification, `unpdf` text extraction, skill/project/ATS analysis, private storage lifecycle.
   - `usage/`: atomic usage reservation, token & cost accounting, daily free/guest quotas, refund on failure.
   - `storage/`: private Supabase Storage bucket abstraction with short-lived signed URLs and ownership-scoped paths.

4. **Infrastructure (`src/lib/*`, `src/config/*`, `prisma/*`)**
   - `server-only` guards prevent accidental server code imports into client bundles.
   - Structured JSON logging with automatic secret redaction.
   - PostgreSQL + Prisma 7 (`@prisma/adapter-pg`) with connection pooling.
