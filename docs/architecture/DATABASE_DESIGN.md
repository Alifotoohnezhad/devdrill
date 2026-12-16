# DevDrill — Database Design & ER Diagram

## Overview

DevDrill uses **PostgreSQL** (hosted on Supabase) with **Prisma ORM 7** and the `@prisma/adapter-pg` PostgreSQL driver adapter.

- **Runtime queries** use `DATABASE_URL` (pooled pgBouncer connection on port `6543`).
- **Schema migrations** use `DIRECT_URL` (direct/session connection on port `5432`) via `prisma.config.ts`.
- All user-owned tables enforce server-side ownership checks and include compound indexes `(userId, createdAt)` for efficient paginated queries.

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Account : "has OAuth"
    User ||--o{ Session : "has sessions"
    User ||--o{ Resume : "uploads"
    User ||--o{ InterviewSession : "takes"
    User ||--o{ UsageLedger : "consumes"
    User ||--o| Subscription : "has plan"
    User ||--o{ AuditLog : "triggers"

    Resume ||--o{ InterviewSession : "informs"
    InterviewSession ||--o{ InterviewSession : "parentSession -> weak-topic drill"
    InterviewSession ||--o{ InterviewQuestion : "contains"
    InterviewSession ||--o{ InterviewMessage : "records"
    InterviewSession ||--o| EvaluationReport : "produces"
    InterviewQuestion ||--o{ InterviewMessage : "answered by"
    EvaluationReport ||--o{ QuestionEvaluation : "details"
    InterviewQuestion ||--o{ QuestionEvaluation : "evaluated in"

    User {
        string id PK
        string name
        string email UK
        datetime emailVerified
        string passwordHash
        string image
        string primaryDomain
        Locale language
        ThemeMode theme
    }

    Resume {
        string id PK
        string userId FK
        string filePath
        string originalFileName
        string mimeType
        int fileSize
        text extractedText
        string[] detectedSkills
        json detectedProjects
        int atsScore
        ResumeProcessingStatus processingStatus
    }

    InterviewSession {
        string id PK
        string userId FK
        string guestTokenHash
        string resumeId FK
        string parentSessionId FK
        string domain
        string[] techStack
        SeniorityLevel targetLevel
        SeniorityLevel assessedLevel
        InterviewMode mode
        InterviewStatus status
        int currentQuestionIndex
        boolean assistedWithHints
    }

    InterviewQuestion {
        string id PK
        string sessionId FK
        text questionText
        string topic
        SeniorityLevel difficulty
        int orderIndex
    }

    InterviewMessage {
        string id PK
        string sessionId FK
        string questionId FK
        MessageRole role
        text content
        text codeSnippet
        int orderIndex
    }

    EvaluationReport {
        string id PK
        string sessionId FK
        int overallScore
        SeniorityLevel assessedLevel
        AssessmentConfidence confidence
        int technicalAccuracy
        int problemSolving
        int codeQuality
        int communication
        string[] weakTopics
        string evaluationVersion
    }

    QuestionEvaluation {
        string id PK
        string reportId FK
        string questionId FK
        int score
        int technicalCorrectness
        int reasoning
        int completeness
        int codeQuality
        int communication
    }
```

## Key Data Integrity Guarantees

1. **Email Normalization**: All emails are trimmed and lowercased before persistence or lookup.
2. **One Report Per Session**: `EvaluationReport.sessionId` has a `@unique` constraint, preventing duplicate evaluation reports.
3. **Deterministic Ordering**: `InterviewQuestion` and `InterviewMessage` enforce `@@unique([sessionId, orderIndex])`.
4. **Immutable Historical Reports**: Weak-topic practice creates a new child `InterviewSession` pointing to `parentSessionId`; original reports are never mutated.
5. **Guest Session Isolation**: Guest demo sessions store a SHA-256 hash (`guestTokenHash`) of an HttpOnly guest cookie, ensuring guests can only access their own demo sessions.
6. **Transactional Evaluation Persistence**: Report creation, `QuestionEvaluation` rows, and session status transition (`EVALUATING -> COMPLETED`) run inside `prisma.$transaction`.
7. **Distributed Idempotency & Rate Limiting**: `IdempotencyKey` and `RateLimitBucket` tables protect expensive AI endpoints across serverless/multi-instance deployments.
