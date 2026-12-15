import type { SeniorityLevel } from "@/types";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatSeniorityLabel(
  level: SeniorityLevel,
  locale: "en" | "fa" = "en",
): string {
  const labels: Record<SeniorityLevel, Record<"en" | "fa", string>> = {
    JUNIOR: { en: "Junior Engineer", fa: "جونیور (Junior)" },
    MID_LEVEL: { en: "Mid-Level Engineer", fa: "میدلول (Mid-Level)" },
    SENIOR: { en: "Senior Engineer", fa: "سینیور (Senior)" },
    STAFF: { en: "Staff / Lead Engineer", fa: "لید / Staff" },
  };
  return labels[level][locale];
}
