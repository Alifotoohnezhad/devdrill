import { stripControlChars } from "@/lib/security/sanitize";

const MAX_EXTRACTED_CHARS = 28_000;

export type ResumeLanguageProfile = "persian" | "english" | "bilingual";

const PERSIAN_DIGIT_MAP: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

/**
 * High-accuracy bilingual PDF text normalizer (Persian, English & mixed PDFs).
 * Independent of UI language:
 * - Decodes Arabic Presentation Forms (FB50-FDFF, FE70-FEFF) via NFKC
 * - Unifies Arabic Yeh/Kaf/Alef variants into standard Persian letters
 * - Normalizes Persian/Arabic-Indic numerals to ASCII digits for clean metric & date parsing
 * - Strips invisible BiDi directional isolates while preserving Persian ZWNJ (\u200C)
 * - Cleans bullet artifacts and whitespace without losing section structure
 */
export function normalizeExtractedPdfText(raw: string): string {
  const nfkc = raw.normalize("NFKC");
  const unifiedPersian = nfkc
    .replace(/\u064A|\u0649|\u06D2/g, "ی")
    .replace(/\u0643/g, "ک")
    .replace(/\u0629/g, "ه")
    .replace(/\u06C0/g, "ه")
    .replace(/[۰-۹٠-٩]/g, (d) => PERSIAN_DIGIT_MAP[d] ?? d)
    // Remove invisible BiDi direction markers & BOM, keep \u200C (ZWNJ)
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u00AD]/g, "")
    .replace(/\u200C{2,}/g, "\u200C")
    // Normalize common PDF bullet symbols to clean hyphens
    .replace(/[\u2022\u25AA\u25CF\u25E6\u2043]/g, "- ");

  return stripControlChars(unifiedPersian)
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

/**
 * Detects whether a resume PDF is written in Persian, English, or mixed bilingual text.
 * Used to give the AI explicit cross-language comprehension instructions independent of UI locale.
 */
export function detectResumeLanguageProfile(text: string): ResumeLanguageProfile {
  const persianMatches = text.match(/[\u0600-\u06FF]/g) ?? [];
  const latinMatches = text.match(/[A-Za-z]/g) ?? [];
  const pCount = persianMatches.length;
  const lCount = latinMatches.length;

  if (pCount >= 25 && lCount >= 25) {
    const ratio = pCount / (pCount + lCount);
    if (ratio >= 0.12 && ratio <= 0.88) return "bilingual";
    return ratio > 0.88 ? "persian" : "english";
  }
  return pCount > lCount ? "persian" : "english";
}
