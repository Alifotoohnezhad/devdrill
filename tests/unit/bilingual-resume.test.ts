import { describe, expect, it } from "vitest";
import {
  detectResumeLanguageProfile,
  normalizeExtractedPdfText,
} from "@/services/resume/pdf-text-normalizer";

describe("Bilingual PDF Resume Normalization & Language Detection", () => {
  it("decodes Arabic Presentation Forms, unifies Persian Yeh/Kaf, preserves ZWNJ, and normalizes digits", () => {
    const raw =
      "\u200Fتوسعه\u200Cدهنده فرانت\u200Cاند با ٤ سال تجربه در \u0643ار با React و PostgreSQL • بهبود سرعت تا ۴۵%\u200E";
    const normalized = normalizeExtractedPdfText(raw);

    // ZWNJ preserved so Persian compound words remain accurate
    expect(normalized).toContain("توسعه‌دهنده");
    expect(normalized).toContain("فرانت‌اند");
    // Arabic Kaf converted to Persian ک
    expect(normalized).toContain("کار");
    // Digits normalized to ASCII for reliable metric extraction
    expect(normalized).toContain("4 سال");
    expect(normalized).toContain("45%");
    // BiDi markers stripped
    expect(normalized).not.toMatch(/[\u200E\u200F]/);
    // Bullet normalized
    expect(normalized).toContain("- بهبود سرعت");
  });

  it("detects Persian, English, and Bilingual resume profiles accurately independent of UI locale", () => {
    const persianResume =
      "علی فتوح‌نژاد مهندس نرم‌افزار ارشد با پنج سال سابقه کار در توسعه سامانه‌های تحت وب و طراحی معماری نرم‌افزار و پایگاه داده.";
    const englishResume =
      "Senior Full-Stack Software Engineer with 6 years of production experience building distributed TypeScript, Next.js, and PostgreSQL systems.";
    const mixedResume =
      "مهندس ارشد فرانت‌اند و فول‌استک با تجربه در پیاده‌سازی پروژه‌های مقیاس‌پذیر — Built multi-tenant SaaS architecture with React, Next.js, TypeScript, Prisma, Redis, and Docker.";

    expect(detectResumeLanguageProfile(persianResume)).toBe("persian");
    expect(detectResumeLanguageProfile(englishResume)).toBe("english");
    expect(detectResumeLanguageProfile(mixedResume)).toBe("bilingual");
  });
});
