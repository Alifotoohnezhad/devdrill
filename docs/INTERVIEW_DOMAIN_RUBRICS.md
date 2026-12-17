# DevDrill — Domain-Specific Interview Rubrics & 8-Level Calibration

DevDrill evaluates candidates using **domain-specific rubric weights** (`Domain.rubric` + `getDomainRubric()`) and an **8-tier engineering seniority ladder** (`INTERN` through `DISTINGUISHED`).

## 8 Seniority Levels

| Level | English | Persian | Min Score Hint | Evidence & Calibration Guardrails |
|---|---|---|---:|---|
| `INTERN` | Intern Engineer | کارآموز | 0 | Core syntax, clean fundamentals, step-by-step reasoning |
| `JUNIOR` | Junior Engineer | جونیور | 35 | Guided feature delivery, basic debugging, core tools |
| `MID_LEVEL` | Mid-Level Engineer | میدلول | 55 | Independent ownership, edge cases, testing, production debugging |
| `SENIOR` | Senior Engineer | سنیور | 74 | Architectural trade-offs, scalability, security, ≥75 score & ≥72 accuracy/problem-solving |
| `LEAD` | Lead Engineer | تیم‌لید | 82 | Team technical leadership, tech-debt strategy, ≥82 score & ≥3 answered questions |
| `STAFF` | Staff Engineer | استف | 88 | Cross-team systems architecture, unassisted only, ≥88 score, ≥85 accuracy/problem-solving, ≥2 evidence items |
| `PRINCIPAL` | Principal Engineer | پرینسیپال | 93 | Org-wide platform architecture, unassisted only, ≥93 score, ≥90 accuracy/problem-solving, ≥4 answered questions |
| `DISTINGUISHED` | Distinguished Engineer | برجسته | 96 | Multi-year technical vision & industry-grade systems, same strict unassisted evidence gate |

## Domain-Specific Rubric Weights

| Domain Group | Technical Accuracy | Problem Solving | Code Quality | Communication |
|---|---:|---:|---:|---:|
| Frontend / Mobile / UX & a11y | 35% | 25% | 25% | 15% |
| Backend / DevOps / QA / Automation | 35% | 30–35% | 15–20% | 15% |
| Full-Stack | 32% | 30% | 23% | 15% |
| Database / Security / Embedded / Web3 / Compilers | 40% | 30–35% | 15–20% | 10–15% |
| Algorithms & CS | 35% | 40% | 15% | 10% |
| Architecture & System Design | 30% | 40% | 10% | 20% |
| Data Science / Enterprise | 30–35% | 30–35% | 15% | 20% |
| Technical Leadership (Staff+) | 25% | 35% | 10% | 30% |

Every domain also injects its own `coreDimensions`, `seniorSignals`, and `staffSignals` into `buildEvaluationPrompt` (`src/lib/ai/prompts.ts`) and computes weighted overall scores via `computeWeightedRubricScore(rubric, domainId)`.
