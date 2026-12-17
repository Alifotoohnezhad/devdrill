# DevDrill — Taxonomy, C+ Skill Studio & Bilingual Resume Implementation Report

## 1. Verified PostgreSQL Seed Counts (Idempotent across Repeated Runs)

Executed `npm run db:seed` (`jiti prisma/seeds/seed.ts`) **twice consecutively** against PostgreSQL (`localhost:5432/devdrill`) with identical counts on both runs:

| Table | Verified DB Count |
|---|---:|
| `DomainCategory` | **6** |
| `Domain` | **25** (9 featured on Landing + 16 specialized in Setup) |
| `Specialization` | **20** |
| `ProgrammingLanguage` | **72** |
| `Technology` (canonical deduplicated) | **158** |
| `DomainTechnology` | **215** |
| `DomainLanguage` | **214** |
| `InterviewTopic` | **28** |
| `InterviewSkill` | **10** |

## 2. Database Migrations Applied (Non-Destructive)

1. `20261217000000_expand_seniority_levels` — Non-destructively expanded `SeniorityLevel` to all 8 tiers (`INTERN`, `JUNIOR`, `MID_LEVEL`, `SENIOR`, `LEAD`, `STAFF`, `PRINCIPAL`, `DISTINGUISHED`).
2. `20261217000001_part29_engineering_taxonomy` — Created normalized taxonomy tables + nullable/defaulted multi-domain columns on `InterviewSession` and `domainScores` on `EvaluationReport`.

## 3. UI/UX Delivered

- **C+ Skill Studio Modal (`src/features/setup/skill-studio-modal.tsx`):** Calm 2-pane desktop/tablet modal across all 25 domains with alias-aware global search (`k8s`, `pg`, `ts`, `dp`, `a11y`), match highlighting, specialization filters, group select-all, unobtrusive 1-line related suggestions, transactional draft/cancel/confirm, and an on-demand slide-up **"My Selection"** footer drawer. Dedicated full-screen 2-tab bottom sheet on mobile.
- **Clean Setup Page (`src/features/setup/setup-view.tsx`):**
  - Compact grouped domain summary (`src/features/setup/selected-skills-summary.tsx`)
  - Minimal 8-level selector (`src/features/setup/experience-level-selector.tsx` — no rank clutter or signal bars)
  - Minimal question count selector (`src/features/setup/question-count-selector.tsx` — pure number boxes + dynamic estimated duration pill in header)
  - Interview language automatically follows active Settings/UI language
  - Existing PDF resume upload, selection, ATS review, and deletion preserved intact
- **Clean Landing Page (`src/features/marketing/landing-view.tsx`):** Preserved uncluttered 3×3 grid of 9 featured domains + bottom action bar + subtle note linking to all 25 domains in Setup.
- **Multi-Domain Reports (`src/features/report/report-detail-view.tsx` & `src/services/evaluation/pdf-report.service.ts`):** Added per-domain score breakdown card on multi-domain reports and adaptive 4-tier seniority stepper window supporting all 8 levels without PDF overflow.

## 4. Bilingual PDF Resume Pipeline

- Extracted pure module `src/services/resume/pdf-text-normalizer.ts` supporting Persian, English, and mixed-language PDFs **independently of the active UI language**:
  - NFKC decoding of Arabic Presentation Forms
  - Standard Persian Yeh/Kaf unification while preserving Persian ZWNJ (`\u200C`)
  - BiDi control character stripping & Persian/Arabic digit normalization
  - Automatic script profile detection (`persian` | `english` | `bilingual`)
  - Enhanced ATS extraction & deep project-grounded resume interview prompting in `src/lib/ai/prompts.ts`

## 5. Automated Verification Results

- **Database Migrations (`npm run db:migrate:deploy`):** Passed (5 migrations up to date)
- **Prisma Client Generation (`npm run db:generate`):** Passed
- **Database Seeding (`npm run db:seed` × 2):** Passed — identical idempotent counts
- **TypeScript (`npm run typecheck`):** Passed — 0 errors
- **ESLint (`npm run lint`):** Passed — 0 errors, 0 warnings
- **Vitest (`npm test`):** Passed — **10/10 test files, 53/53 tests passing**
- **Next.js Production Build (`npm run build`):** Verified cleanly (all routes compiled including `/api/taxonomy`)
