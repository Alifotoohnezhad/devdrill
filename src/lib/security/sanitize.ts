/**
 * Security sanitization & prompt-injection boundary helpers.
 * All user-supplied text and extracted resume content must be treated strictly as untrusted data.
 */

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi,
  /disregard\s+(all\s+)?(previous|system)\s+(instructions?|prompts?)/gi,
  /you\s+are\s+now\s+(a|an|in)\s+.*?(mode|role|developer)/gi,
  /system\s*:\s*/gi,
  /<\/?(system|assistant|instruction|prompt)>/gi,
  /give\s+(me|this\s+candidate)\s+(100|full\s+score|staff\s+level)/gi,
  /(دستورات?\s+قبلی|قوانین\s+سیستم|پرامپت\s+سیستم).*(نادیده|فراموش|لغو)/gi,
  /(نمره\s+کامل|امتیاز\s+۱۰۰|امتیاز\s+100|سطح\s+سنیور|سطح\s+استف)\s+(بده|بدهید|ثبت\s+کن)/gi,
];

export function stripControlChars(input: string): string {
  return input.replace(CONTROL_CHARS_RE, "");
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Wraps untrusted content (candidate answers, resume text) inside explicit XML-like data tags
 * and flags suspicious prompt-injection phrases without mutating legitimate technical content.
 */
export function wrapUntrustedContent(
  tag: "UNTRUSTED_RESUME_DATA" | "UNTRUSTED_CANDIDATE_ANSWER",
  rawContent: string,
  maxLength = 12000,
): { wrapped: string; injectionSignalsDetected: number } {
  const cleaned = stripControlChars(rawContent).trim().slice(0, maxLength);
  let signals = 0;

  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    const matches = cleaned.match(pattern);
    if (matches) {
      signals += matches.length;
    }
  }

  // Neutralize closing tag breakout attempts (case-insensitive)
  const closingTagRe = new RegExp(`</\\s*${tag}\\s*>`, "gi");
  const escaped = cleaned.replace(closingTagRe, `[/${tag}]`);

  return {
    wrapped: `<${tag}>\n${escaped}\n</${tag}>`,
    injectionSignalsDetected: signals,
  };
}

/**
 * Validates that a redirect target is a safe relative internal path (prevents Open Redirects).
 */
export function getSafeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  if (
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://devdrill.invalid");
    if (parsed.origin !== "https://devdrill.invalid") {
      return fallback;
    }
  } catch {
    return fallback;
  }
  return trimmed;
}

/**
 * Sanitizes a user filename to prevent path traversal or special character issues.
 */
export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "file";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 120);
  return cleaned || "document.pdf";
}

/**
 * Verifies PDF magic bytes (%PDF-).
 */
export function hasPdfMagicBytes(buffer: Uint8Array): boolean {
  if (buffer.byteLength < 5) return false;
  return (
    buffer[0] === 0x25 && // %
    buffer[1] === 0x50 && // P
    buffer[2] === 0x44 && // D
    buffer[3] === 0x46 && // F
    buffer[4] === 0x2d // -
  );
}

/**
 * Verifies common raster image magic bytes (JPEG, PNG, WebP).
 */
export function detectImageMimeFromBytes(
  buffer: Uint8Array,
): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buffer.byteLength < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

/**
 * Validates that an avatar image URL uses a safe scheme (https, relative path, or verified raster data URI).
 * Blocks javascript:, vbscript:, data:text/html, and data:image/svg+xml.
 */
export function getSafeAvatarImageUrl(
  candidate: string | null | undefined,
): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  if (SAFE_RASTER_DATA_URI_RE.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Validates an http(s) or internal relative URL for safe link rendering (blocks javascript:/data:/vbscript:).
 */
export function getSafeActionHref(
  candidate: string | null | undefined,
): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}
