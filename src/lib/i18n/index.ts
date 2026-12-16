import type { Locale } from "@/types";
import { enDictionary, type Dictionary } from "./en";
import { faDictionary } from "./fa";

export type { Dictionary };

export function getDictionary(locale: Locale): Dictionary {
  return locale === "fa" ? faDictionary : enDictionary;
}

export function getDirection(locale: Locale): "ltr" | "rtl" {
  return locale === "fa" ? "rtl" : "ltr";
}

export function formatLocalizedNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions,
): string {
  const tag = locale === "fa" ? "fa-IR" : "en-US";
  return new Intl.NumberFormat(tag, options).format(value);
}

export function formatLocalizedDate(
  input: Date | string,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions,
): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "—";
  const tag = locale === "fa" ? "fa-IR" : "en-US";
  return new Intl.DateTimeFormat(
    tag,
    options ?? {
      year: "numeric",
      month: "short",
      day: "numeric",
    },
  ).format(date);
}

export function formatDuration(seconds: number, locale: Locale): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  if (locale === "fa") {
    return `${formatLocalizedNumber(mins, "fa", { minimumIntegerDigits: 2 })}:${formatLocalizedNumber(secs, "fa", { minimumIntegerDigits: 2 })}`;
  }
  return `${mm}:${ss}`;
}
