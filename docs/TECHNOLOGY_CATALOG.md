# DevDrill — Canonical Technology Catalog

DevDrill models every framework, library, database engine, developer tool, platform, infrastructure component, standard, and engineering concept as **one canonical deduplicated entity** (`Technology`) linked via `DomainTechnology` to one or more domains.

- **Total Canonical Technologies:** `158`
- **Total Domain-Technology Associations:** `215`
- **Total Interview Topics:** `28`
- **Total Interview Skills:** `10`
- **Source of Truth:** [`src/config/taxonomy/technologies.ts`](../src/config/taxonomy/technologies.ts)

## Entity Categories (`TechnologyCategory`)

- `LANGUAGE` — Core languages surfaced directly in skill pickers (`HTML5`, `CSS3`, `JavaScript (ES6+)`, `TypeScript`, `Python`, `Solidity`, `C / C++ Embedded`).
- `FRAMEWORK` — Application & UI frameworks (`React`, `Next.js`, `Vue.js`, `Nuxt`, `Angular`, `Svelte / SvelteKit`, `NestJS`, `FastAPI`, `Django`, `Spring Boot`, `ASP.NET Core`, `React Native`, `Flutter`, `Electron`, `Tauri`, `PyTorch`, `Unity / C#`, `Unreal Engine / C++`).
- `LIBRARY` — Reusable libraries (`Tailwind CSS`, `shadcn/ui`, `Radix UI`, `Redux Toolkit`, `Zustand`, `TanStack Query`, `Pandas / Polars`, `Scikit-learn & XGBoost`).
- `DATABASE` — Relational, NoSQL, analytical, graph, search, and vector engines (`PostgreSQL`, `MySQL / MariaDB`, `MongoDB`, `Redis / Valkey`, `ClickHouse`, `Neo4j`, `Elasticsearch`, `pgvector / Pinecone / Qdrant`).
- `INFRASTRUCTURE` & `PLATFORM` — Cloud & runtime platforms (`Node.js`, `Linux`, `Docker`, `Kubernetes`, `Terraform`, `AWS`, `GCP / Azure`, `Apache Spark`, `Apache Kafka`, `FreeRTOS`, `Temporal`).
- `TOOL` — Developer & testing tools (`Prisma`, `Drizzle ORM`, `Playwright`, `Vitest / Jest`, `k6`, `GitHub Actions`, `Argo CD`, `Prometheus / OpenTelemetry`, `Foundry / Hardhat`, `LLVM IR`, `Vite / Turbopack`).
- `CONCEPT` & `STANDARD` — Deep engineering domains (`SSR / SSG / ISR`, `Core Web Vitals`, `Accessibility (a11y)`, `OWASP Top 10`, `OAuth 2.0 / OIDC`, `Indexing`, `Transactions & MVCC`, `Dynamic Programming`, `High-Level System Design`, `Event-Driven & CQRS`, `SLIs / SLOs`, `WCAG 2.2`, `RFCs & ADRs`).

## Alias Search & Lifecycle Handling

- Every technology supports case-insensitive alias matching (e.g., `k8s` → `Kubernetes`, `pg` → `PostgreSQL`, `ts` → `TypeScript`, `dp` → `Dynamic Programming`, `a11y` → `Accessibility (a11y)`).
- Lifecycle statuses (`ACTIVE`, `EMERGING`, `LEGACY`, `DEPRECATED`) and optional `replacementSlug` pointers (e.g., `angularjs` → `angular`, `jquery` → `react`) ensure users see clear lifecycle badges and modern recommendations without losing historical sessions.
