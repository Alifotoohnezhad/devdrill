# DevDrill — Taxonomy Architecture

## Normalized Relational Model (PostgreSQL + Prisma 7)

```mermaid
erDiagram
  DomainCategory ||--o{ Domain : contains
  Domain ||--o{ Specialization : defines
  Domain ||--o{ DomainTechnology : links
  Technology ||--o{ DomainTechnology : belongs_to
  Domain ||--o{ DomainLanguage : uses
  ProgrammingLanguage ||--o{ DomainLanguage : mapped_to
  Domain ||--o{ InterviewTopic : scopes
  Specialization ||--o{ InterviewTopic : refines
  InterviewTopic ||--o{ TopicTechnology : covers
  Technology ||--o{ TopicTechnology : referenced_by
  InterviewTopic ||--o{ TopicSkill : evaluates
  InterviewSkill ||--o{ TopicSkill : assessed_in
```

## Key Architectural Decisions

1. **Canonical Deduplication:** Every technology (`React`, `PostgreSQL`, `Docker`, `TypeScript`, etc.) is stored once in `Technology` with a unique `slug` and mapped to multiple domains via `DomainTechnology`. A candidate can never accidentally select the same technology twice.
2. **Separation of Concerns:** Programming Languages (`ProgrammingLanguage`), Engineering Domains (`Domain`), Specializations (`Specialization`), Technologies (`Technology`), and Interview Topics/Skills (`InterviewTopic` / `InterviewSkill`) are distinct tables.
3. **Non-Destructive Schema Evolution:**
   - `20261217000000_expand_seniority_levels` safely adds `INTERN`, `LEAD`, `PRINCIPAL`, and `DISTINGUISHED` to the `SeniorityLevel` enum without touching historical records.
   - `20261217000001_part29_engineering_taxonomy` creates all taxonomy tables and adds nullable/defaulted multi-domain fields (`secondaryDomains`, `selectedSpecializationSlug`, `selectedLanguages`, `selectedSkillsByDomain`, `domainWeights` on `InterviewSession`, plus `domainScores` on `EvaluationReport`).
4. **C+ Skill Studio UX Architecture:**
   - Parent `/setup` stays minimal (`SelectedSkillsSummary` + `ExperienceLevelSelector` + `QuestionCountSelector`).
   - Full 25-domain browsing happens inside the reusable 2-pane `SkillStudioModal` with alias-aware global search, per-group select-all, unobtrusive related suggestions, and an on-demand slide-up **"My Selection"** footer drawer.
   - Landing Page (`/`) intentionally stays uncluttered as a 3×3 grid of 9 featured domains (`FEATURED_LANDING_DOMAINS`).
5. **Bilingual PDF Resume Pipeline:**
   - `normalizeExtractedPdfText()` decodes Arabic Presentation Forms (NFKC), unifies Persian Yeh/Kaf, preserves Persian ZWNJ (`\u200C`), strips BiDi control markers, and normalizes Persian/Arabic numerals.
   - `detectResumeLanguageProfile()` identifies `persian`, `english`, or `bilingual` resumes independently of the UI language so AI ATS review and resume-based questions achieve high factual accuracy across any language combination.
