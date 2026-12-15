# DevDrill

> **AI Technical Interview & Seniority Assessment Platform**
> Practice realistic technical interviews across **9 engineering domains** with dynamic tech stacks, PDF resume ATS parsing, streaming AI follow-ups, Junior-to-Staff level evaluation, and targeted weak-topic remediation drills.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_ORM-10B981?style=flat-square&logo=postgresql&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)

---

## Overview

Most developers can write code yet struggle in live technical rounds because they lack realistic follow-up probing, honest seniority calibration, and actionable feedback.

**DevDrill** solves this by simulating an adaptive technical interview end-to-end:
- **9 Engineering Domains & Dynamic Tech Stacks:** Selecting a domain (`Frontend`, `Backend`, `Full-Stack`, `Mobile`, `DevOps & Cloud`, `AI/ML & Data`, `Cybersecurity`, `QA & Automation`, or `Game & Systems`) dynamically updates the tech stack chips, interviewer persona, and rubric.
- **PDF Resume & ATS Analysis:** Parses uploaded PDF resumes server-side, computes an ATS readiness score, extracts real projects/skills, and generates tailored interview questions.
- **Streaming Interview Room + Live Code & Voice:** Real-time token streaming, LTR syntax-highlighted code snippets, optional Web Speech API voice input, timer, and contextual hints.
- **Seniority Level Verdict (`Junior` → `Mid-Level` → `Senior` → `Staff`):** Generates a structured evaluation report (validated via Zod) with a `0–100` score, 4-pillar rubric breakdown, side-by-side ideal answers, and concrete next-level coaching.
- **1-Click Weak-Topic Remediation Drills:** Converts detected weak topics from any completed report into a focused follow-up drill to close skill gaps measurably.
- **Bilingual (EN LTR / فارسی RTL) & Dual-Theme (Dark Default + Light):** Managed cleanly inside Profile & Settings with full Desktop (`1440px`), Tablet (`768px`), and Mobile (`390px`) responsiveness.

---

## System Architecture

```mermaid
flowchart LR
  U["User Browser (EN LTR / FA RTL · Dark & Light)"] --> N["Next.js App Router (UI + Route Handlers)"]
  N --> A["Auth & Session Layer"]
  N --> P["PDF Resume Parser & ATS Analyzer"]
  N --> AI["Streaming AI Interview & Zod Evaluator"]
  N --> DB["PostgreSQL (Prisma ORM)"]
  DB --> D["Dashboard Analytics & Weak-Topic Drills"]
```

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | Next.js 16 (App Router) + React 19 | Full-stack SSR, Route Groups, Streaming APIs |
| **Language** | TypeScript (Strict Mode) | End-to-end type safety |
| **Styling** | Tailwind CSS v4 | Theme 2 (Emerald & Slate) semantic CSS variables |
| **Database** | PostgreSQL + Prisma ORM | Relational schema, migrations, analytics queries |
| **Validation** | Zod *(installed in API phase)* | Input validation & structured AI report schemas |
| **AI Layer** | Vercel AI SDK *(installed in AI phase)* | Real-time streaming interviews & structured grading |
| **Voice Input** | Browser Web Speech API | Zero-cost speech-to-text answers |

---

## Project Structure

```text
devdrill/
├── .github/                  # Issue & PR templates
├── prisma/
│   └── schema.prisma         # PostgreSQL relational models & enums
├── public/
│   └── images/               # Static visual assets
├── src/
│   ├── app/
│   │   ├── (marketing)/      # Public landing page (/)
│   │   ├── (auth)/           # Login & registration (/login, /register)
│   │   ├── (app)/            # Authenticated product shell & core pages
│   │   │   ├── dashboard/
│   │   │   ├── setup/
│   │   │   ├── interview/[sessionId]/
│   │   │   ├── reports/[sessionId]/
│   │   │   └── settings/
│   │   ├── api/              # Route handlers (health, auth, interviews, resumes, profile)
│   │   ├── globals.css       # Theme 2 semantic tokens (Dark default + Light + RTL)
│   │   └── layout.tsx        # Root layout (Inter, Vazirmatn, JetBrains Mono)
│   ├── components/
│   │   ├── ui/               # Reusable primitives (Button, Card, Input, Badge)
│   │   ├── layout/           # Desktop Sidebar, Tablet Header, Mobile Bottom Nav
│   │   └── shared/           # Logo, CodeBlock, EmptyState
│   ├── config/
│   │   ├── domains.ts        # All 9 programming domains + dynamic tech stack matrix
│   │   └── site.ts           # Brand config, routes, and rate-limit constants
│   ├── features/             # Domain-driven feature modules (auth, dashboard, interview, report, resume, settings)
│   ├── lib/
│   │   ├── db.ts             # PostgreSQL + Prisma singleton client
│   │   ├── i18n/             # English (LTR) & Persian (RTL) dictionaries
│   │   └── utils.ts          # Shared utilities & seniority formatters
│   ├── services/             # Server-side business logic & AI orchestration
│   ├── types/                # Shared TypeScript interfaces
│   └── validators/           # Zod validation schemas
├── .env.example              # Documented environment template
├── CONTRIBUTING.md
└── LICENSE
```

---

## Getting Started

### 1. Clone & Install
```bash
git clone https://github.com/<your-username>/devdrill.git
cd devdrill
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Update `DATABASE_URL` in `.env` with your local PostgreSQL, Supabase, or Neon connection string:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/devdrill"
```

### 3. Connect PostgreSQL & Run Prisma Migrations
When activating the database layer:
```bash
npm install prisma @prisma/client @prisma/adapter-pg pg dotenv
npx prisma migrate dev --name init
```
Inspect your tables anytime with:
```bash
npx prisma studio
```

### 4. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Roadmap

- [x] **Phase 0:** Product Design System (Theme 2 Emerald & Slate, Dark/Light, EN/FA, Desktop/Tablet/Mobile) & Clean Next.js + Prisma Architecture
- [ ] **Phase 1:** PostgreSQL + Prisma Connection, Auth.js (Email + OAuth + Guest Demo), Profile & Settings (Avatar, Password, Language, Theme)
- [ ] **Phase 2:** 9-Domain Setup Wizard, Dynamic Tech Stack Selector & Server-Side PDF Resume ATS Parser
- [ ] **Phase 3:** Live Streaming AI Interview Room (Code Snippets, Web Speech Voice Input, Rate Limiting)
- [ ] **Phase 4:** Structured Zod Evaluation Report, Junior/Mid/Senior Level Verdict, PDF Export & 1-Click Weak-Topic Remediation Drills
- [ ] **Phase 5:** Dashboard Analytics Charts, E2E Polish & Production Deployment

---

## License

Licensed under the [MIT License](LICENSE).
