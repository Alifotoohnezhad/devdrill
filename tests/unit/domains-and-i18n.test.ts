import { describe, expect, it } from "vitest";
import {
  ENGINEERING_DOMAINS,
  FEATURED_LANDING_DOMAINS,
  getDomainById,
  isDomainId,
} from "@/config/domains";
import {
  formatDuration,
  formatLocalizedNumber,
  getDictionary,
  getDirection,
} from "@/lib/i18n";
import { buildPaginationTokens } from "@/components/ui/pagination";
import { shouldPreserveDashboardTableState } from "@/lib/utils/dashboard-table-memory";

describe("Engineering Domains Configuration", () => {
  it("defines 25 distinct engineering domains (with 9 featured on landing) and bilingual copy/personas", () => {
    expect(ENGINEERING_DOMAINS).toHaveLength(25);
    expect(FEATURED_LANDING_DOMAINS).toHaveLength(9);
    const ids = new Set(ENGINEERING_DOMAINS.map((d) => d.id));
    expect(ids.size).toBe(25);

    for (const domain of ENGINEERING_DOMAINS) {
      expect(domain.name.en.length).toBeGreaterThan(2);
      expect(domain.name.fa.length).toBeGreaterThan(2);
      expect(domain.stacks.length).toBeGreaterThanOrEqual(3);
      expect(domain.defaultStacks.length).toBeGreaterThanOrEqual(3);
      expect(domain.interviewerPersona.en.length).toBeGreaterThan(10);
      expect(domain.evaluationFocus.en.length).toBeGreaterThanOrEqual(3);
      expect(domain.evaluationFocus.fa.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("validates domain IDs and falls back safely for unknown values", () => {
    expect(isDomainId("frontend")).toBe(true);
    expect(isDomainId("security")).toBe(true);
    expect(isDomainId("unknown-domain")).toBe(false);
    expect(getDomainById("nonexistent").id).toBe("fullstack");
  });
});

describe("Bilingual i18n Utilities", () => {
  it("returns LTR for English and RTL for Persian", () => {
    expect(getDirection("en")).toBe("ltr");
    expect(getDirection("fa")).toBe("rtl");
  });

  it("provides matching top-level sections in both English and Persian dictionaries", () => {
    const en = getDictionary("en");
    const fa = getDictionary("fa");
    expect(Object.keys(fa).sort()).toEqual(Object.keys(en).sort());
    expect(fa.brand).toBe("DevDrill");
    expect(en.nav.dashboard).toBe("Dashboard");
    expect(fa.nav.dashboard).toBe("داشبورد");
  });

  it("formats numbers and durations accurately for both locales", () => {
    expect(formatLocalizedNumber(86, "en")).toBe("86");
    expect(formatLocalizedNumber(86, "fa")).toBe("۸۶");
    expect(formatDuration(125, "en")).toBe("02:05");
    expect(formatDuration(125, "fa")).toBe("۰۲:۰۵");
  });
});

describe("Pagination & Dashboard Table Memory", () => {
  it("generates compact numbered tokens with ellipsis for large page counts", () => {
    expect(buildPaginationTokens(2, 4)).toEqual([1, 2, 3, 4]);
    expect(buildPaginationTokens(2, 9)).toEqual([1, 2, 3, "ellipsis-right", 9]);
    expect(buildPaginationTokens(5, 9)).toEqual([
      1,
      "ellipsis-left",
      4,
      5,
      6,
      "ellipsis-right",
      9,
    ]);
    expect(buildPaginationTokens(8, 9)).toEqual([1, "ellipsis-left", 7, 8, 9]);
  });

  it("preserves dashboard pagination only for report/interview drill-downs and resets on other routes", () => {
    expect(shouldPreserveDashboardTableState("/dashboard")).toBe(true);
    expect(shouldPreserveDashboardTableState("/reports/cm123")).toBe(true);
    expect(shouldPreserveDashboardTableState("/interview/cm123")).toBe(true);
    expect(shouldPreserveDashboardTableState("/reports")).toBe(false);
    expect(shouldPreserveDashboardTableState("/setup")).toBe(false);
    expect(shouldPreserveDashboardTableState("/settings")).toBe(false);
    expect(shouldPreserveDashboardTableState("/")).toBe(false);
  });
});
