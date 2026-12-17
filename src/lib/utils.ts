import { SENIORITY_META } from "@/constants";
import type { SeniorityLevel } from "@/types";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatSeniorityLabel(
  level: SeniorityLevel,
  locale: "en" | "fa" = "en",
): string {
  return SENIORITY_META[level].label[locale];
}
