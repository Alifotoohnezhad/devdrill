import "server-only";

export type LogLevel = "info" | "warn" | "error";

const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "accesstoken",
  "refreshtoken",
  "secret",
  "authorization",
  "cookie",
  "apikey",
  "gemini_api_key",
  "groq_api_key",
  "extractedtext",
  "rawtext",
]);

function sanitizeLogValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[max-depth]";
  if (value === null || value === undefined) return value;
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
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
  if (typeof value === "string" && value.length > 500) {
    return `${value.slice(0, 500)}...[truncated]`;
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
