# DevDrill — Engineering Domain Taxonomy

This document catalogs the **6 Macro Categories**, **25 Engineering Domains**, and **20 Specializations** seeded into PostgreSQL (`prisma/seeds/seed.ts`) and served via `GET /api/taxonomy`.

## Top-Level Macro Categories (6)

| Order | Slug | English Name | Persian Name | Domains |
|---:|---|---|---|---:|
| 1 | `web_apps` | Web, Mobile & Desktop | وب، موبایل و دسکتاپ | 5 |
| 2 | `data_ai` | Databases, Data & AI | داده، پایگاه داده و هوش مصنوعی | 4 |
| 3 | `infra_sec` | DevOps, Cloud, Network & Security | دواپس، ابر، شبکه و امنیت | 3 |
| 4 | `arch_qa` | Architecture, QA & CS | معماری، تست و علوم کامپیوتر | 5 |
| 5 | `low_level` | Systems, Compiler, Game & Web3 | سیستم، کامپایلر، بازی و وب۳ | 4 |
| 6 | `enterprise` | Enterprise, Tooling & Leadership | سازمانی، ابزارسازی و رهبری فنی | 4 |

## Complete 25 Engineering Domains

| # | Slug | Code | Category | Featured on Landing | English Name | Persian Name |
|---:|---|---|---|---|---|---|
| 1 | `frontend` | `FE` | `web_apps` | Yes | Frontend Engineering | مهندسی فرانت‌اند |
| 2 | `backend` | `BE` | `web_apps` | Yes | Backend Engineering | مهندسی بک‌اند |
| 3 | `fullstack` | `FS` | `web_apps` | Yes | Full-Stack Engineering | مهندسی فول‌استک |
| 4 | `mobile` | `MB` | `web_apps` | Yes | Mobile Engineering | مهندسی موبایل |
| 5 | `desktop` | `DK` | `web_apps` | No | Desktop Application Development | توسعه اپلیکیشن دسکتاپ |
| 6 | `database` | `DB` | `data_ai` | No | Database Engineering | مهندسی پایگاه داده |
| 7 | `data_engineering` | `DE` | `data_ai` | No | Data Engineering | مهندسی داده |
| 8 | `data_science` | `DS` | `data_ai` | No | Data Science & Analytics | علم داده و تحلیل |
| 9 | `aiml` | `AI` | `data_ai` | Yes | AI, Machine Learning & GenAI | هوش مصنوعی و یادگیری ماشین |
| 10 | `devops` | `DO` | `infra_sec` | Yes | DevOps, SRE & Platform Engineering | دواپس، SRE و مهندسی پلتفرم |
| 11 | `security` | `SC` | `infra_sec` | Yes | Cybersecurity & Application Security | امنیت سایبری و AppSec |
| 12 | `networking` | `NW` | `infra_sec` | No | Networking & Distributed Systems | شبکه و سیستم‌های توزیع‌شده |
| 13 | `qa` | `QA` | `arch_qa` | Yes | Software Testing & Quality Engineering | تست نرم‌افزار و تضمین کیفیت |
| 14 | `algorithms` | `CS` | `arch_qa` | No | Algorithms, Data Structures & CS | الگوریتم و علوم کامپیوتر |
| 15 | `architecture` | `AR` | `arch_qa` | No | Software Architecture & System Design | معماری نرم‌افزار و System Design |
| 16 | `performance` | `PR` | `arch_qa` | No | Performance & Reliability (SRE) | کارایی و پایداری (SRE) |
| 17 | `ux_accessibility` | `UX` | `arch_qa` | No | Accessibility & UX Engineering | دسترس‌پذیری و مهندسی UX |
| 18 | `embedded` | `EM` | `low_level` | No | Embedded Systems & IoT | سیستم‌های نهفته و IoT |
| 19 | `gamedev` | `GD` | `low_level` | Yes | Game Development & Graphics | بازی‌سازی و گرافیک |
| 20 | `web3` | `W3` | `low_level` | No | Blockchain & Web3 Engineering | بلاک‌چین و Web3 |
| 21 | `compiler` | `CM` | `low_level` | No | Compiler & Language Engineering | مهندسی کامپایلر و زبان |
| 22 | `enterprise` | `EN` | `enterprise` | No | Enterprise Software & Integration | نرم‌افزار سازمانی و یکپارچه‌سازی |
| 23 | `automation` | `AU` | `enterprise` | No | Automation & Workflow Engineering | مهندسی اتوماسیون و گردش‌کار |
| 24 | `leadership` | `LD` | `enterprise` | No | Technical Leadership & Staff+ | رهبری فنی و Staff+ |
| 25 | `developer_tools` | `DT` | `enterprise` | No | Developer Tooling, SDKs & API Platforms | ابزارهای توسعه‌دهنده و SDK |

## Specializations (20)

- **Frontend (`frontend`):** `core-web`, `frameworks-ui`, `state-perf-sec`
- **Backend (`backend`):** `be-runtimes`, `be-concepts`
- **Full-Stack (`fullstack`):** `fs-frameworks`, `fs-capabilities`
- **Mobile (`mobile`):** `mb-native`, `mb-cross`
- **Database (`database`):** `db-engines`, `db-internals`
- **AI & ML (`aiml`):** `ml-dl`, `genai-llm`
- **DevOps (`devops`):** `do-infra`, `do-cicd-obs`
- **QA (`qa`):** `qa-automation`, `qa-perf-strat`
- **Algorithms & CS (`algorithms`):** `cs-ds`, `cs-algo`, `cs-os`

Source of truth: [`src/config/taxonomy/domains.ts`](../src/config/taxonomy/domains.ts).
