# DevDrill — Privacy & Data Retention Policy

## Data Collected
DevDrill collects only the minimum data necessary for product functionality:
- Account identity (`name`, normalized `email`, optional `image`, password hash or OAuth provider link)
- Optional uploaded PDF resumes (`extractedText`, detected skills/projects, ATS suggestions)
- Interview transcripts, answers, code snippets, and generated evaluation reports
- Security audit logs (`AuditLog`) and token-usage accounting (`UsageLedger`)

## External AI Processing Disclosure
Interview answers and uploaded resume text are transmitted server-side to the configured external AI provider (**Google Gemini** or **Groq**) solely to generate interview questions, follow-ups, ATS estimates, and evaluation reports.

## Retention & Deletion
- **Active accounts**: Retained until the user deletes individual resumes (`DELETE /api/resume/[resumeId]`) or deletes their entire account (`DELETE /api/user/account`).
- **Guest demo sessions**: Isolated via hashed HttpOnly cookie and expire automatically after 24 hours; eligible for periodic cleanup after 7 days.
- **Verification & password-reset tokens**: Single-use; expire in 24 hours (verification) or 1 hour (password reset).
- **Idempotency keys**: Expire after 24 hours.
- **GDPR Export**: Users can export all their profile, resume metadata, transcripts, and evaluation reports at any time via `GET /api/user/export`.
- **Permanent Account Deletion**: `DELETE /api/user/account` removes private resume objects from Supabase Storage and cascades deletion across all user-owned PostgreSQL records.
