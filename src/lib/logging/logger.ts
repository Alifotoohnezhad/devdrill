import "server-only";

export type LogLevel = "info" | "warn" | "error";

const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "currentpassword",
  "newpassword",
  "token",
  "sessiontoken",
  "accesstoken",
  "refreshtoken",
  "id_token",
  "secret",
  "auth_secret",
  "authorization",
  "cookie",
  "set-cookie",
  "apikey",
  "api_key",
  "gemini_api_key",
  "groq_api_key",
  "resend_api_key",
  "supabase_service_role_key",
  "upstash_redis_rest_token",
  "database_url",
  "direct_url",
  "supabase_ca_cert",
  "extractedtext",
  "rawtext",
  "codesnippet",
  "email",
  "actoremail",
]);

const SENSITIVE_VALUE_PATTERNS: readonly RegExp[] = [
  /postgres(?:ql)?:\/\/[^\s"'`]+/gi,
  /Bearer\s+[A-Za-z0-9._~+/=-]+/gi,
  /\bAIza[0-9A-Za-z_-]{20,}\b/g,
  /\bgsk_[0-9A-Za-z_-]{20,}\b/g,
  /\bre_[0-9A-Za-z_-]{16,}\b/g,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
];

export function redactSensitiveString(input: string): string {
  let out = input;
  for (const pattern of SENSITIVE_VALUE_PATTERNS) {
    out = out.replace(pattern, "[REDACTED]");
  }
  if (out.length > 500) {
    return `${out.slice(0, 500)}...[truncated]`;
  }
  return out;
}

export function sanitizeLogValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[max-depth]";
  if (value === null || value === undefined) return value;
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactSensitiveString(value.message),
    };
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeLogValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(key.toLowerCase())) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = sanitizeLogValue(val, depth + 1);
      }
    }
    return out;
  }
  if (typeof value === "string") {
    return redactSensitiveString(value);
  }
  return value;
}

export interface LogEntry {
  level: LogLevel;
  operation: string;
  message: string;
  requestId?: string;
  userId?: string;
  durationMs?: number;
  metadata?: Record<string, unknown>;
}

export function logEvent(entry: LogEntry): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level: entry.level,
    operation: entry.operation,
    message: entry.message,
    ...(entry.requestId ? { requestId: entry.requestId } : {}),
    ...(entry.userId ? { userId: entry.userId } : {}),
    ...(typeof entry.durationMs === "number"
      ? { durationMs: entry.durationMs }
      : {}),
    ...(entry.metadata
      ? { metadata: sanitizeLogValue(entry.metadata) }
      : {}),
  };

  const serialized = JSON.stringify(payload);
  if (entry.level === "error") {
    console.error(serialized);
  } else if (entry.level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

export const logger = {
  info: (
    operation: string,
    message: string,
    extra?: Omit<LogEntry, "level" | "operation" | "message">,
  ) => logEvent({ level: "info", operation, message, ...extra }),
  warn: (
    operation: string,
    message: string,
    extra?: Omit<LogEntry, "level" | "operation" | "message">,
  ) => logEvent({ level: "warn", operation, message, ...extra }),
  error: (
    operation: string,
    message: string,
    extra?: Omit<LogEntry, "level" | "operation" | "message">,
  ) => logEvent({ level: "error", operation, message, ...extra }),
};
