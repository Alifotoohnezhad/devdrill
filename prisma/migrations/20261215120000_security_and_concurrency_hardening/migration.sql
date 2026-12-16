-- Incremental Security & Concurrency Hardening Migration (Non-Destructive)

-- 1. Server-side JWT session revocation counter
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 1;

-- 2. Interview session expiration and active stream concurrency lock
ALTER TABLE "InterviewSession" ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);
ALTER TABLE "InterviewSession" ADD COLUMN IF NOT EXISTS "activeStreamLockUntil" TIMESTAMP(3);

-- 3. Deterministic client message deduplication
ALTER TABLE "InterviewMessage" ADD COLUMN IF NOT EXISTS "clientMessageId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "InterviewMessage_sessionId_clientMessageId_key"
  ON "InterviewMessage"("sessionId", "clientMessageId");

-- 4. Idempotency payload hash and in-flight concurrency lock
ALTER TABLE "IdempotencyKey" ADD COLUMN IF NOT EXISTS "requestHash" TEXT;
ALTER TABLE "IdempotencyKey" ADD COLUMN IF NOT EXISTS "inProgress" BOOLEAN NOT NULL DEFAULT true;
