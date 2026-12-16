import type { Dictionary } from "@/lib/i18n/en";

type ErrorDictKey = keyof Dictionary["errors"];

/**
 * Translates any backend errorCode or Auth.js error identifier into the active UI language.
 * Never exposes raw English server fallback messages inside Persian UI (or vice versa).
 */
export function getLocalizedErrorMessage(
  errorCode: string | null | undefined,
  dict: Dictionary,
): string {
  if (!errorCode) return dict.errors.generic;

  const normalized = errorCode.trim();

  // Map Auth.js built-in codes to our localized catalog
  if (normalized === "CredentialsSignin") {
    return dict.errors.INVALID_CREDENTIALS;
  }
  if (normalized === "Configuration") {
    return dict.errors.DATABASE_UNAVAILABLE;
  }
  if (normalized === "AccessDenied") {
    return dict.errors.FORBIDDEN;
  }

  const errorsMap = dict.errors as Record<string, string>;
  if (normalized in errorsMap) {
    return errorsMap[normalized as ErrorDictKey];
  }

  return dict.errors.generic;
}
