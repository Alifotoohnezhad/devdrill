import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  renderBilingualReportPdf,
  shapeBidiLine,
  splitBidiRuns,
  type PdfReportInput,
} from "@/services/evaluation/pdf-report.service";
import { reportNeedsLocalization } from "@/services/evaluation/report-translation.service";
import { hasPdfMagicBytes } from "@/lib/security/sanitize";

function buildSampleReport(locale: "en" | "fa"): PdfReportInput {
  return {
    sessionId: "cm1234567890abcdef123456",
    domain: "frontend",
    techStack: ["React", "Next.js", "Tailwind CSS", "TypeScript"],
    createdAt: "2026-12-15T12:00:00.000Z",
    locale,
    overallScore: 76,
    assessedLevel: "MID_LEVEL",
    confidence: "HIGH",
    levelSummary:
      locale === "fa"
        ? "تسلط قوی بر ساختار کامپوننت‌های React، مدیریت وضعیت با useState و استایل‌دهی با Tailwind CSS. برای ارتقا به سطح Senior لازم است مدیریت لغو درخواست‌ها با AbortController و اصول دسترسی‌پذیری (Accessibility/a11y) تقویت شود."
        : "Solid command of React component architecture, useState state management, and Tailwind CSS styling. Strengthening AbortController request cancellation and Web Accessibility (a11y) will prepare you for Senior level.",
    nextLevelAdvice:
      locale === "fa"
        ? "روی چرخه حیات useEffect، مدیریت خطا و وضعیت‌های بارگذاری (Loading) و استانداردهای ARIA تمرین کنید."
        : "Focus on useEffect lifecycle cleanup, error and loading state patterns, and WCAG/ARIA accessibility practices.",
    technicalAccuracy: 80,
    problemSolving: 74,
    codeQuality: 78,
    communication: 72,
    strengths:
      locale === "fa"
        ? [
            "تسلط خوب بر ساختار کامپوننت‌های ری‌اکت و استفاده از هوک useState",
            "آشنایی مناسب با کلاس‌های کاربردی Tailwind CSS",
            "استفاده صحیح از تابع بروزرسانی در setState (prevCount)",
          ]
        : [
            "Strong grasp of React component structure and useState hooks",
            "Clean, maintainable usage of Tailwind CSS utility classes",
            "Correct functional state updater usage in setState (prevCount)",
          ],
    weakTopics:
      locale === "fa"
        ? [
            "مدیریت پاسخ‌دهی و انطباق جواب‌ها با صورت سؤال‌ها",
            "اصول دسترسی‌پذیری (Accessibility/a11y) و استانداردهای UX",
            "پیاده‌سازی کامل useEffect و مدیریت لغو درخواست‌ها (AbortController)",
          ]
        : [
            "Directly addressing all parts of conceptual questions",
            "Web Accessibility (a11y) standards and semantic HTML",
            "Complete useEffect cleanup and AbortController request cancellation",
          ],
    evidence:
      locale === "fa"
        ? [
            "پیاده‌سازی تمیز کامپوننت Counter با Tailwind CSS در سؤال اول",
            "نیاز به توضیح دقیق‌تر درباره پاک‌سازی اثرهای جانبی در useEffect",
          ]
        : [
            "Clean implementation of the Counter component using Tailwind CSS in Q1",
            "Needs deeper explanation of side-effect cleanup inside useEffect",
          ],
    recommendedNextSkills:
      locale === "fa"
        ? [
            "تسلط عمیق بر هوک useEffect و پاک‌سازی درخواست‌ها در React",
            "استانداردهای دسترسی‌پذیری وب (Accessibility/a11y) و صفات ARIA",
            "الگوهای مدیریت خطا و وضعیت بارگذاری (Error & Loading States)",
          ]
        : [
            "React useEffect lifecycle and AbortController cleanup",
            "Web Accessibility (a11y) standards and ARIA attributes",
            "Error and Loading state handling patterns",
          ],
    practiceRecommendations:
      locale === "fa"
        ? [
            "مطالعه مستندات رسمی React درباره هوک useEffect و پاک‌سازی اثرهای جانبی",
            "تمرین نوشتن فرم‌های دسترس‌پذیر با Semantic HTML و برچسب‌های label/htmlFor",
          ]
        : [
            "Review official React documentation on useEffect cleanup and race conditions",
            "Practice building accessible forms with Semantic HTML and label/htmlFor bindings",
          ],
    questionReviews: [
      {
        questionIndex: 0,
        topic:
          locale === "fa"
            ? "مدیریت وضعیت و کامپوننت در React"
            : "React State & Component Architecture",
        question:
          locale === "fa"
            ? "چگونه یک کامپوننت Counter با useState و Tailwind CSS می‌سازید که از مشکلات بروزرسانی هم‌زمان جلوگیری کند؟"
            : "How would you build a Counter component with useState and Tailwind CSS that avoids stale state updates?",
        userAnswer:
          locale === "fa"
            ? "از تابع بروزرسانی setCount(prev => prev + 1) استفاده کردم تا همیشه آخرین مقدار state خوانده شود."
            : "I used functional updates setCount(prev => prev + 1) so the latest state value is always read.",
        idealAnswer:
          locale === "fa"
            ? "استفاده از فرم تابعی setState (prev => prev + 1) به همراه کلیدهای دسترس‌پذیر و تفکیک منطق، روش استاندارد و مطمئن است."
            : "Using the functional updater setState(prev => prev + 1) alongside accessible button labels is the standard safe pattern.",
        critique:
          locale === "fa"
            ? ["پاسخ دقیق و کاربردی بود."]
            : ["Accurate and practical answer."],
        evidenceReferences:
          locale === "fa"
            ? ["استفاده درست از prevCount"]
            : ["Correctly used functional state updater"],
        improvementSuggestions:
          locale === "fa"
            ? ["به ویژگی‌های aria-label برای دکمه‌ها نیز اشاره کنید."]
            : ["Mention aria-label attributes for assistive technologies."],
        score: 9,
        technicalCorrectness: 9,
        reasoning: 8,
        completeness: 9,
        codeQuality: 9,
        communication: 8,
      },
      {
        questionIndex: 1,
        topic:
          locale === "fa"
            ? "لغو درخواست‌ها با AbortController در useEffect"
            : "Request Cancellation with AbortController in useEffect",
        question:
          locale === "fa"
            ? "در یک کامپوننت جستجو در React چگونه از Race Condition هنگام تایپ سریع کاربر جلوگیری می‌کنید؟"
            : "How do you prevent race conditions in a React search component when the user types rapidly?",
        userAnswer:
          locale === "fa"
            ? "در cleanup مربوط به useEffect درخواست قبلی را کنسل می‌کنیم."
            : "Cancel the previous request inside the useEffect cleanup function.",
        idealAnswer:
          locale === "fa"
            ? "ترکیب debounce با AbortController در cleanup مربوط به useEffect و نادیده گرفتن خطای AbortError از بروز Race Condition جلوگیری می‌کند."
            : "Combining debouncing with AbortController.abort() inside useEffect cleanup and ignoring AbortError prevents stale responses from overwriting state.",
        critique:
          locale === "fa"
            ? ["ایده اصلی درست بود اما جزئیات AbortController و AbortError ذکر نشد."]
            : ["Right core idea, but missed AbortController signal and AbortError handling."],
        evidenceReferences:
          locale === "fa"
            ? ["اشاره کوتاه به cleanup در useEffect"]
            : ["Brief mention of useEffect cleanup"],
        improvementSuggestions:
          locale === "fa"
            ? [
                "نمونه کد استفاده از controller.signal در fetch و بررسی err.name !== 'AbortError' را توضیح دهید.",
              ]
            : [
                "Demonstrate passing controller.signal to fetch and checking err.name !== 'AbortError'.",
              ],
        score: 6,
        technicalCorrectness: 6,
        reasoning: 6,
        completeness: 5,
        codeQuality: 7,
        communication: 6,
      },
    ],
    assistedWithHints: false,
    evaluationVersion: "v1.0.0",
  };
}

describe("Bilingual Binary PDF Report Generation (English LTR & Persian RTL)", () => {
  it("isolates Persian RTL runs, LTR English tokens, and Persian digits cleanly without reversing English words", () => {
    const runs = splitBidiRuns(
      "گزارش عملکرد مصاحبه — DevDrill | اصول دسترسی‌پذیری (Accessibility/a11y) و ۵۸ از ۱۰۰ در ۱۴۰۵",
      true,
    );

    const ltrTexts = runs
      .filter((r) => r.kind === "ltr")
      .map((r) => r.renderText);
    const faNumRender = runs
      .filter((r) => r.kind === "fa_num")
      .map((r) => r.renderText);

    // Embedded English tokens must stay strictly forward LTR
    expect(ltrTexts).toContain("DevDrill");
    expect(ltrTexts).toContain("(Accessibility/a11y)");

    // Persian digits are pre-reversed once so fontkit's arab layout draws them LTR ("۵۸", "۱۰۰", "۱۴۰۵")
    expect(faNumRender).toContain("۸۵");
    expect(faNumRender).toContain("۰۰۱");
    expect(faNumRender).toContain("۵۰۴۱");

    // Legacy shapeBidiLine preserves readable English terms
    const shaped = shapeBidiLine("معماری Next.js و PostgreSQL در سال 2026", true);
    expect(shaped).toContain("Next.js");
    expect(shaped).toContain("PostgreSQL");
    expect(shaped).toContain("2026");
  });

  it("detects mixed-language report leakage accurately for both EN and FA targets", () => {
    const persianWithEnglishSkills = {
      levelSummary: "عملکرد خوب در سطح جونیور",
      nextLevelAdvice: "تمرین بیشتر روی React و دسترسی‌پذیری",
      strengths: ["تسلط خوب بر useState"],
      weakTopics: ["اصول دسترسی‌پذیری"],
      evidence: ["پاسخ مناسب در سؤال اول"],
      recommendedNextSkills: ["React useEffect Deep Dive"],
      practiceRecommendations: ["مطالعه مستندات رسمی React"],
      questionReviews: [],
    };

    // Pure English multi-word skill inside Persian report should trigger FA cleanup
    expect(reportNeedsLocalization(persianWithEnglishSkills, "fa")).toBe(true);
    // Persian text inside EN view must trigger EN translation
    expect(reportNeedsLocalization(persianWithEnglishSkills, "en")).toBe(true);

    const cleanPersian = {
      ...persianWithEnglishSkills,
      recommendedNextSkills: ["تسلط عمیق بر هوک useEffect در React"],
    };
    expect(reportNeedsLocalization(cleanPersian, "fa")).toBe(false);
    expect(reportNeedsLocalization(cleanPersian, "en")).toBe(true);
  });

  it("renders a valid loadable English LTR binary PDF with embedded Vazirmatn font", async () => {
    const bytes = await renderBilingualReportPdf(buildSampleReport("en"));
    expect(hasPdfMagicBytes(bytes)).toBe(true);
    expect(bytes.byteLength).toBeGreaterThan(10_000);

    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBeGreaterThanOrEqual(1);
  });

  it("renders a valid loadable Persian RTL mixed-language binary PDF with embedded Vazirmatn TTF", async () => {
    const bytes = await renderBilingualReportPdf(buildSampleReport("fa"));
    expect(hasPdfMagicBytes(bytes)).toBe(true);
    expect(bytes.byteLength).toBeGreaterThan(15_000);

    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBeGreaterThanOrEqual(1);
  });
});
