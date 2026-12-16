# DevDrill — AI Engineering Architecture

## Provider Abstraction

Business logic never couples directly to a vendor SDK. All LLM requests pass through `src/lib/ai/provider.ts`:

```mermaid
flowchart LR
    SVC["Domain AI Services\n(Questions, Follow-Up, ATS, Evaluation, Hints)"]
    LAYER["AI Provider Abstraction\n(generateStructuredAI / createAIStream)"]
    GEM["GeminiProvider\n(@ai-sdk/google)"]
    GROQ["GroqProvider\n(@ai-sdk/groq)"]

    SVC --> LAYER
    LAYER --> GEM
    LAYER --> GROQ
```

- Switch primary provider via `AI_PRIMARY_PROVIDER="gemini" | "groq"`.
- If both keys are configured, automatic failover occurs if the primary provider fails after bounded retries.

## Structured Output Reliability

- Every non-streaming AI call (`InterviewGeneration`, `ResumeATS`, `LiveHint`, `InterviewEvaluation`) validates the parsed JSON response through strict Zod schemas (`src/validators/index.ts`).
- Malformed JSON or schema mismatches trigger bounded retries (max 2) with exponential backoff + jitter.
- Hard timeouts (`AbortSignal.timeout`) prevent hung requests.

## Prompt Security & Versioning

- Versioned prompt builders live in `src/lib/ai/prompts.ts` (`PROMPT_VERSIONS`).
- All untrusted user answers and extracted resume PDFs are isolated inside `<UNTRUSTED_CANDIDATE_ANSWER>` and `<UNTRUSTED_RESUME_DATA>` tags via `wrapUntrustedContent()`.
- Prompt-injection heuristics log suspicious attempts to `AuditLog` without allowing prompt override.
- AI models have **zero** direct database access or privileged tool execution.

## Atomic Usage & Cost Control

- Before every AI call, `reserveUsage()` verifies daily limits (`DAILY_FREE_INTERVIEWS`, `GUEST_DAILY_INTERVIEWS`) inside a Prisma transaction and creates a `RESERVED` `UsageLedger` row.
- On completion, `finalizeUsage()` records server-measured input/output tokens and estimated USD cost.
- On failure, `refundUsage()` marks the reservation `REFUNDED` so users are not penalized for upstream errors.
