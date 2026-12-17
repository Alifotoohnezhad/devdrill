import "server-only";
import fs from "node:fs";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { getDomainById } from "@/config/domains";
import { SENIORITY_META, getSeniorityStepperWindow } from "@/constants";
import {
  formatLocalizedDate,
  formatLocalizedNumber,
  getDictionary,
} from "@/lib/i18n";
import type {
  AssessmentConfidence,
  Locale,
  QuestionFeedback,
  SeniorityLevel,
} from "@/types";

const RTL_LETTER_RE =
  /[\u0600-\u06EF\u06FA-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * Tokenizes a logical line into strictly single-direction runs:
 *  - "fa_num": Persian/Arabic-Indic digit runs (e.g. "۵۸", "۱۴۰۵", "۶۰")
 *  - "ltr": Latin/ASCII identifiers, code expressions (e.g. "setCount(prev => prev + 1)",
 *           "controller.abort()"), English phrases, or ASCII-wrapped expressions like
 *           "(Accessibility/a11y)", "(Junior)", "Tailwind CSS, React"
 *  - "rtl": Persian/Arabic text and neutral punctuation/whitespace
 */
const LTR_ATOM =
  "(?:\\([A-Za-z0-9_./:#%+\\- ,&=>*<!'\"`]*\\)|\\[[A-Za-z0-9_./:#%+\\- ,&=>*<!'\"`]*\\]|[A-Za-z0-9][A-Za-z0-9_./:#%+\\-]*(?:\\([A-Za-z0-9_./:#%+\\- ,&=>*<!'\"`]*\\))?)";

const BIDI_TOKEN_RE = new RegExp(
  `([\\u06F0-\\u06F9\\u0660-\\u0669]+(?:[.,٬٫][\\u06F0-\\u06F9\\u0660-\\u0669]+)*)|(${LTR_ATOM}(?:(?:,\\s*|\\s+|\\/|&)${LTR_ATOM})*)`,
  "g",
);

export interface BidiRun {
  kind: "rtl" | "ltr" | "fa_num";
  logicalText: string;
  renderText: string;
}

function mirrorBrackets(text: string): string {
  return text.replace(/[()[\]{}]/g, (ch) => {
    switch (ch) {
      case "(":
        return ")";
      case ")":
        return "(";
      case "[":
        return "]";
      case "]":
        return "[";
      case "{":
        return "}";
      case "}":
        return "{";
      default:
        return ch;
    }
  });
}

function sanitizePdfText(input: string): string {
  return input
    .replace(/[\r\t]+/g, " ")
    .replace(
      /\u200F|\u200E|\u202A|\u202B|\u202C|\u2066|\u2067|\u2068|\u2069/g,
      "",
    )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits a logical line into isolated runs ready for @pdf-lib/fontkit + Vazirmatn.
 * - Pure Persian runs are passed in logical Unicode (with mirrored brackets) so
 *   fontkit performs native OpenType Arabic/Persian GSUB shaping and RTL reversal once.
 * - Persian digit runs are pre-reversed once so fontkit's arab-script reversal draws
 *   them visually left-to-right ("۵۸", "۱۰۰", "۱۴۰۵").
 * - Pure LTR/English runs contain zero Arabic characters so fontkit draws them
 *   strictly left-to-right without reversal.
 */
export function splitBidiRuns(input: string, isRtlContext: boolean): BidiRun[] {
  const cleaned = sanitizePdfText(input);
  if (!cleaned) return [];

  const hasRtlChars =
    RTL_LETTER_RE.test(cleaned) || /[\u06F0-\u06F9\u0660-\u0669]/.test(cleaned);

  if (!hasRtlChars && !isRtlContext) {
    return [{ kind: "ltr", logicalText: cleaned, renderText: cleaned }];
  }

  const runs: BidiRun[] = [];
  let lastIndex = 0;

  for (const match of cleaned.matchAll(BIDI_TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      const gap = cleaned.slice(lastIndex, start);
      const renderGap = isRtlContext ? mirrorBrackets(gap) : gap;
      runs.push({ kind: "rtl", logicalText: gap, renderText: renderGap });
    }

    if (match[1]) {
      const rawNum = match[1];
      runs.push({
        kind: "fa_num",
        logicalText: rawNum,
        renderText: Array.from(rawNum).reverse().join(""),
      });
    } else if (match[2]) {
      const rawLtr = match[2];
      runs.push({
        kind: "ltr",
        logicalText: rawLtr,
        renderText: rawLtr,
      });
    }

    lastIndex = start + match[0].length;
  }

  if (lastIndex < cleaned.length) {
    const tail = cleaned.slice(lastIndex);
    const renderTail = isRtlContext ? mirrorBrackets(tail) : tail;
    runs.push({ kind: "rtl", logicalText: tail, renderText: renderTail });
  }

  return runs;
}

/**
 * Helper returning visual run text joined in visual left-to-right order.
 */
export function shapeBidiLine(input: string, isRtlContext: boolean): string {
  const runs = splitBidiRuns(input, isRtlContext);
  if (runs.length === 0) return "";
  const ordered = isRtlContext ? [...runs].reverse() : runs;
  return ordered.map((r) => r.renderText).join("");
}

function roundedRectSvgPath(w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2);
  return [
    `M ${rr} 0`,
    `L ${w - rr} 0`,
    `Q ${w} 0 ${w} ${rr}`,
    `L ${w} ${h - rr}`,
    `Q ${w} ${h} ${w - rr} ${h}`,
    `L ${rr} ${h}`,
    `Q 0 ${h} 0 ${h - rr}`,
    `L 0 ${rr}`,
    `Q 0 0 ${rr} 0`,
    "Z",
  ].join(" ");
}

function arcSvgPath(radius: number, startDeg: number, endDeg: number): string {
  const steps = Math.max(12, Math.ceil(Math.abs(endDeg - startDeg) / 5));
  const parts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const deg = startDeg + ((endDeg - startDeg) * i) / steps;
    const rad = ((deg - 90) * Math.PI) / 180;
    const x = radius * Math.cos(rad);
    const y = radius * Math.sin(rad);
    parts.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return parts.join(" ");
}

let cachedRegularFont: Uint8Array | null = null;
let cachedBoldFont: Uint8Array | null = null;

function loadVazirmatnFonts(): { regular: Uint8Array; bold: Uint8Array } {
  if (!cachedRegularFont || !cachedBoldFont) {
    const baseDir = path.join(
      process.cwd(),
      "node_modules",
      "vazirmatn",
      "fonts",
      "ttf",
    );
    cachedRegularFont = fs.readFileSync(
      path.join(baseDir, "Vazirmatn-Regular.ttf"),
    );
    cachedBoldFont = fs.readFileSync(path.join(baseDir, "Vazirmatn-Bold.ttf"));
  }
  return { regular: cachedRegularFont, bold: cachedBoldFont };
}

export interface PdfReportInput {
  sessionId: string;
  domain: string;
  techStack: string[];
  createdAt: Date | string;
  locale: Locale;
  overallScore: number;
  assessedLevel: SeniorityLevel;
  confidence: AssessmentConfidence;
  levelSummary: string;
  nextLevelAdvice: string;
  technicalAccuracy: number;
  problemSolving: number;
  codeQuality: number;
  communication: number;
  strengths: string[];
  weakTopics: string[];
  evidence: string[];
  recommendedNextSkills: string[];
  practiceRecommendations: string[];
  questionReviews: QuestionFeedback[];
  assistedWithHints: boolean;
  evaluationVersion: string;
}

export async function renderBilingualReportPdf(
  input: PdfReportInput,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const { regular, bold } = loadVazirmatnFonts();
  const fontRegular = await pdfDoc.embedFont(regular, { subset: true });
  const fontBold = await pdfDoc.embedFont(bold, { subset: true });

  const isRtl = input.locale === "fa";
  const dict = getDictionary(input.locale);
  const domain = getDomainById(input.domain);

  const PAGE_W = 595.28; // A4 portrait
  const PAGE_H = 841.89;
  const MARGIN = 36;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const FOOTER_H = 42;

  const C = {
    obsidian: rgb(0.035, 0.055, 0.067), // #090E11
    slate900: rgb(0.059, 0.09, 0.165), // #0F172A
    slate800: rgb(0.118, 0.161, 0.231), // #1E293B
    slate700: rgb(0.2, 0.255, 0.333), // #334155
    slate500: rgb(0.392, 0.455, 0.545), // #64748B
    slate300: rgb(0.796, 0.835, 0.882), // #CBD5E1
    slate200: rgb(0.886, 0.91, 0.941), // #E2E8F0
    slate100: rgb(0.945, 0.961, 0.976), // #F1F5F9
    slate50: rgb(0.973, 0.98, 0.988), // #F8FAFC
    white: rgb(1, 1, 1),
    brand: rgb(0.063, 0.725, 0.506), // #10B981
    brandDark: rgb(0.024, 0.471, 0.341), // #067857
    brandDeep: rgb(0.024, 0.373, 0.275), // #065F46
    brandSoft: rgb(0.925, 0.992, 0.961), // #ECFDF5
    brandBorder: rgb(0.655, 0.953, 0.816), // #A7F3D0
    warnBg: rgb(1.0, 0.984, 0.922), // #FFFBEB
    warnBorder: rgb(0.988, 0.827, 0.302), // #FCD34D
    warnAccent: rgb(0.851, 0.467, 0.024), // #D97706
    warnText: rgb(0.573, 0.251, 0.055), // #92400E
    dangerBg: rgb(0.996, 0.949, 0.949), // #FEF2F2
    dangerBorder: rgb(0.988, 0.647, 0.647), // #FCA5A5
    dangerText: rgb(0.725, 0.11, 0.11), // #B91C1C
  };

  type Color = ReturnType<typeof rgb>;

  const pages: PDFPage[] = [];
  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = PAGE_H;

  const drawRoundedBox = (
    x: number,
    topY: number,
    w: number,
    h: number,
    radius: number,
    opts: {
      fill?: Color;
      opacity?: number;
      borderColor?: Color;
      borderWidth?: number;
      borderOpacity?: number;
    } = {},
  ) => {
    page.drawSvgPath(roundedRectSvgPath(w, h, radius), {
      x,
      y: topY,
      color: opts.fill,
      opacity: opts.opacity,
      borderColor: opts.borderColor,
      borderWidth: opts.borderWidth ?? 0,
      borderOpacity: opts.borderOpacity,
    });
  };

  const measureRuns = (
    rawText: string,
    size: number,
    font: PDFFont,
    lineRtl: boolean,
  ) => {
    const runs = splitBidiRuns(rawText, lineRtl);
    const measured = runs.map((run) => ({
      ...run,
      width: font.widthOfTextAtSize(run.renderText, size),
    }));
    const totalWidth = measured.reduce((sum, r) => sum + r.width, 0);
    return { measured, totalWidth };
  };

  const drawBidiLine = (
    rawText: string,
    opts: {
      x?: number;
      y: number;
      size?: number;
      font?: PDFFont;
      color?: Color;
      align?: "left" | "right" | "center";
      boxWidth?: number;
      rtl?: boolean;
    },
  ) => {
    const font = opts.font ?? fontRegular;
    const size = opts.size ?? 9.5;
    const color = opts.color ?? C.slate900;
    const lineRtl = opts.rtl ?? isRtl;
    const { measured, totalWidth } = measureRuns(rawText, size, font, lineRtl);
    if (measured.length === 0) return;

    const align = opts.align ?? (lineRtl ? "right" : "left");
    const boxX = opts.x ?? MARGIN;
    const boxW = opts.boxWidth ?? CONTENT_W;

    let startX = boxX;
    if (align === "right") {
      startX = boxX + boxW - totalWidth;
    } else if (align === "center") {
      startX = boxX + (boxW - totalWidth) / 2;
    }

    if (lineRtl) {
      let cursorX = startX + totalWidth;
      for (const run of measured) {
        cursorX -= run.width;
        page.drawText(run.renderText, {
          x: cursorX,
          y: opts.y,
          size,
          font,
          color,
        });
      }
    } else {
      let cursorX = startX;
      for (const run of measured) {
        page.drawText(run.renderText, {
          x: cursorX,
          y: opts.y,
          size,
          font,
          color,
        });
        cursorX += run.width;
      }
    }
  };

  const wrapWords = (
    raw: string,
    size: number,
    font: PDFFont,
    maxWidth: number,
    lineRtl: boolean = isRtl,
  ): string[] => {
    const paragraphs = raw.replace(/\r\n/g, "\n").split("\n");
    const out: string[] = [];

    for (const para of paragraphs) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) continue;

      let current = "";
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (
          measureRuns(candidate, size, font, lineRtl).totalWidth > maxWidth &&
          current
        ) {
          out.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      if (current) out.push(current);
    }

    return out;
  };

  const drawBrandIcon = (x: number, topY: number, size: number) => {
    drawRoundedBox(x, topY, size, size, 6, {
      fill: C.brand,
      opacity: 0.16,
      borderColor: C.brand,
      borderWidth: 1.1,
    });
    page.drawSvgPath("M 7 8 L 12 12 L 7 16 M 13.5 16 L 18.5 16", {
      x,
      y: topY,
      borderColor: C.brand,
      borderWidth: 1.8,
      scale: size / 24,
    });
  };

  const addNewPage = () => {
    page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    pages.push(page);

    page.drawRectangle({
      x: 0,
      y: PAGE_H - 42,
      width: PAGE_W,
      height: 42,
      color: C.obsidian,
    });
    page.drawRectangle({
      x: 0,
      y: PAGE_H - 44,
      width: PAGE_W,
      height: 2,
      color: C.brand,
    });
    drawBrandIcon(isRtl ? PAGE_W - MARGIN - 20 : MARGIN, PAGE_H - 11, 20);
    drawBidiLine(
      isRtl
        ? `${domain.name.fa} — DevDrill`
        : `DevDrill — ${domain.name.en}`,
      {
        x: isRtl ? MARGIN : MARGIN + 28,
        boxWidth: CONTENT_W - 28,
        y: PAGE_H - 25,
        size: 9.5,
        font: fontBold,
        color: C.white,
      },
    );
    drawBidiLine(formatLocalizedDate(input.createdAt, input.locale), {
      x: MARGIN,
      boxWidth: CONTENT_W,
      y: PAGE_H - 25,
      size: 8.5,
      color: C.slate300,
      align: isRtl ? "left" : "right",
    });

    y = PAGE_H - 64;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < FOOTER_H + 14) {
      addNewPage();
    }
  };

  const drawSectionLabel = (title: string, accentColor: Color = C.brand) => {
    ensureSpace(34);
    y -= 6;
    const pillW = 3.5;
    const pillX = isRtl ? PAGE_W - MARGIN - pillW : MARGIN;
    drawRoundedBox(pillX, y + 11, pillW, 13, 1.5, { fill: accentColor });
    drawBidiLine(title, {
      x: isRtl ? MARGIN : MARGIN + 10,
      boxWidth: CONTENT_W - 10,
      y,
      size: 11.5,
      font: fontBold,
      color: C.slate900,
    });
    y -= 16;
  };

  const scoreColors = (score10: number) => {
    if (score10 >= 7) {
      return { bg: C.brandSoft, border: C.brandBorder, text: C.brandDeep };
    }
    if (score10 >= 5) {
      return { bg: C.warnBg, border: C.warnBorder, text: C.warnText };
    }
    return { bg: C.dangerBg, border: C.dangerBorder, text: C.dangerText };
  };

  // ==================== 1. PREMIUM HERO HEADER BAND ====================
  const headerH = 122;
  page.drawRectangle({
    x: 0,
    y: PAGE_H - headerH,
    width: PAGE_W,
    height: headerH,
    color: C.obsidian,
  });

  const glowX = isRtl ? 46 : PAGE_W - 46;
  page.drawCircle({
    x: glowX,
    y: PAGE_H - 28,
    size: 72,
    color: C.brand,
    opacity: 0.08,
  });
  page.drawCircle({
    x: glowX + (isRtl ? 35 : -35),
    y: PAGE_H - 96,
    size: 46,
    color: C.brand,
    opacity: 0.05,
  });

  page.drawRectangle({
    x: 0,
    y: PAGE_H - headerH - 3,
    width: PAGE_W,
    height: 3,
    color: C.brand,
  });

  const iconSize = 30;
  const iconX = isRtl ? PAGE_W - MARGIN - iconSize : MARGIN;
  drawBrandIcon(iconX, PAGE_H - 24, iconSize);

  const titleX = isRtl ? MARGIN : MARGIN + iconSize + 12;
  const titleW = CONTENT_W - iconSize - 12;

  drawBidiLine(
    isRtl
      ? `${dict.report.title} — ${dict.brand}`
      : `${dict.brand} — ${dict.report.title}`,
    {
      x: titleX,
      boxWidth: titleW,
      y: PAGE_H - 42,
      size: 16.5,
      font: fontBold,
      color: C.white,
    },
  );

  drawBidiLine(dict.brandSub, {
    x: titleX,
    boxWidth: titleW,
    y: PAGE_H - 59,
    size: 9,
    font: fontBold,
    color: C.brand,
  });

  const metaPills = [
    { text: domain.name[input.locale], accent: true },
    { text: formatLocalizedDate(input.createdAt, input.locale), accent: false },
    ...input.techStack.slice(0, 4).map((t) => ({ text: t, accent: false })),
  ];

  let pillCursorX = isRtl ? PAGE_W - MARGIN : MARGIN;
  const pillTopY = PAGE_H - 80;
  const pillH = 20;

  for (const pill of metaPills) {
    const isAsciiOnly = /^[A-Za-z0-9._\-\s/+]+$/.test(pill.text);
    const pillRtl = isAsciiOnly ? false : isRtl;
    const textW = measureRuns(pill.text, 8, fontBold, pillRtl).totalWidth;
    const pillW = textW + 16;

    const px = isRtl ? pillCursorX - pillW : pillCursorX;
    if (px < MARGIN || px + pillW > PAGE_W - MARGIN) break;

    drawRoundedBox(px, pillTopY, pillW, pillH, 10, {
      fill: pill.accent ? C.brand : C.slate800,
      opacity: pill.accent ? 0.2 : 0.9,
      borderColor: pill.accent ? C.brand : C.slate700,
      borderWidth: 0.7,
    });
    drawBidiLine(pill.text, {
      x: px + 8,
      boxWidth: pillW - 16,
      y: pillTopY - 13,
      size: 8,
      font: fontBold,
      color: pill.accent ? C.brand : C.slate300,
      align: "center",
      rtl: pillRtl,
    });
    pillCursorX = isRtl ? px - 6 : px + pillW + 6;
  }

  y = PAGE_H - headerH - 20;

  // ==================== ASSISTED WITH HINTS BANNER ====================
  if (input.assistedWithHints) {
    const noticeLines = wrapWords(
      dict.report.assistedNotice,
      8.4,
      fontBold,
      CONTENT_W - 24,
    );
    const bannerH = Math.max(28, noticeLines.length * 13 + 12);
    ensureSpace(bannerH + 10);
    drawRoundedBox(MARGIN, y, CONTENT_W, bannerH, 10, {
      fill: C.warnBg,
      borderColor: C.warnBorder,
      borderWidth: 0.9,
    });
    let ny = y - 16;
    for (const line of noticeLines) {
      drawBidiLine(line, {
        x: MARGIN + 12,
        boxWidth: CONTENT_W - 24,
        y: ny,
        size: 8.4,
        font: fontBold,
        color: C.warnText,
      });
      ny -= 13;
    }
    y -= bannerH + 12;
  }

  // ==================== 2. EXECUTIVE BENTO HERO (SCORE RING + LEVEL VERDICT) ====================
  const bentoGap = 12;
  const scoreCardW = 166;
  const levelCardW = CONTENT_W - scoreCardW - bentoGap;

  const summaryLines = wrapWords(
    input.levelSummary,
    8.8,
    fontRegular,
    levelCardW - 28,
  ).slice(0, 8);
  const bentoH = Math.max(146, 98 + summaryLines.length * 14);
  ensureSpace(bentoH + 10);

  const scoreCardX = isRtl ? PAGE_W - MARGIN - scoreCardW : MARGIN;
  const levelCardX = isRtl ? MARGIN : MARGIN + scoreCardW + bentoGap;

  // Score Card
  drawRoundedBox(scoreCardX, y, scoreCardW, bentoH, 12, {
    fill: C.slate50,
    borderColor: C.slate200,
    borderWidth: 1,
  });

  drawBidiLine(dict.report.overallScore, {
    x: scoreCardX + 10,
    boxWidth: scoreCardW - 20,
    y: y - 19,
    size: 9,
    font: fontBold,
    color: C.slate500,
    align: "center",
  });

  // Circular Radial Progress Ring
  const ringCx = scoreCardX + scoreCardW / 2;
  const ringCy = y - 66;
  const ringR = 32;

  page.drawCircle({
    x: ringCx,
    y: ringCy,
    size: ringR,
    borderColor: C.slate200,
    borderWidth: 7,
  });

  const clampedOverall = Math.max(0, Math.min(100, input.overallScore));
  if (clampedOverall > 0) {
    const endDeg = Math.min(359.5, (clampedOverall / 100) * 360);
    page.drawSvgPath(arcSvgPath(ringR, 0, endDeg), {
      x: ringCx,
      y: ringCy,
      borderColor: clampedOverall >= 60 ? C.brand : C.warnAccent,
      borderWidth: 7,
    });
  }

  drawBidiLine(formatLocalizedNumber(clampedOverall, input.locale), {
    x: scoreCardX,
    boxWidth: scoreCardW,
    y: ringCy - 5,
    size: 20,
    font: fontBold,
    color: C.slate900,
    align: "center",
  });

  drawBidiLine(isRtl ? "از ۱۰۰" : "/ 100", {
    x: scoreCardX,
    boxWidth: scoreCardW,
    y: ringCy - 18,
    size: 8,
    color: C.slate500,
    align: "center",
  });

  const confText = dict.report.confidenceLevels[input.confidence];
  const confW = Math.min(
    scoreCardW - 24,
    measureRuns(confText, 8, fontBold, isRtl).totalWidth + 20,
  );
  drawRoundedBox(
    scoreCardX + (scoreCardW - confW) / 2,
    y - bentoH + 30,
    confW,
    19,
    9.5,
    {
      fill: C.white,
      borderColor: C.slate200,
      borderWidth: 0.8,
    },
  );
  drawBidiLine(confText, {
    x: scoreCardX,
    boxWidth: scoreCardW,
    y: y - bentoH + 17.5,
    size: 8,
    font: fontBold,
    color: C.slate700,
    align: "center",
  });

  // Seniority Verdict Card
  drawRoundedBox(levelCardX, y, levelCardW, bentoH, 12, {
    fill: C.white,
    borderColor: C.slate200,
    borderWidth: 1,
  });

  drawBidiLine(dict.report.levelCardTitle, {
    x: levelCardX + 14,
    boxWidth: levelCardW - 28,
    y: y - 20,
    size: 8.8,
    font: fontBold,
    color: C.brandDark,
  });

  drawBidiLine(SENIORITY_META[input.assessedLevel].label[input.locale], {
    x: levelCardX + 14,
    boxWidth: levelCardW - 28,
    y: y - 39,
    size: 13.5,
    font: fontBold,
    color: C.slate900,
  });

  let sy = y - 57;
  for (const line of summaryLines) {
    drawBidiLine(line, {
      x: levelCardX + 14,
      boxWidth: levelCardW - 28,
      y: sy,
      size: 8.8,
      color: C.slate700,
    });
    sy -= 14;
  }

  // 4-Tier Seniority Stepper (adapts cleanly across all 8 levels)
  const tierGap = 6;
  const tierW = (levelCardW - 28 - tierGap * 3) / 4;
  const visibleTiers = getSeniorityStepperWindow(input.assessedLevel);
  const orderedTiers = isRtl ? [...visibleTiers].reverse() : [...visibleTiers];
  const tierTopY = y - bentoH + 33;

  orderedTiers.forEach((tier, idx) => {
    const tx = levelCardX + 14 + idx * (tierW + tierGap);
    const active = tier === input.assessedLevel;
    drawRoundedBox(tx, tierTopY, tierW, 21, 7, {
      fill: active ? C.brand : C.slate50,
      borderColor: active ? C.brandDark : C.slate200,
      borderWidth: active ? 1 : 0.7,
    });
    drawBidiLine(SENIORITY_META[tier].shortLabel[input.locale], {
      x: tx + 3,
      boxWidth: tierW - 6,
      y: tierTopY - 13.5,
      size: 8,
      font: active ? fontBold : fontRegular,
      color: active ? C.white : C.slate500,
      align: "center",
    });
  });

  y -= bentoH + 14;

  // ==================== 3. PERFORMANCE METRICS (2x2 MINI-CARDS) ====================
  drawSectionLabel(dict.report.rubricTitle);

  const metrics = [
    {
      label: dict.dashboard.charts.technicalAccuracy,
      val: input.technicalAccuracy,
    },
    { label: dict.dashboard.charts.problemSolving, val: input.problemSolving },
    { label: dict.dashboard.charts.codeQuality, val: input.codeQuality },
    { label: dict.dashboard.charts.communication, val: input.communication },
  ];

  const mGap = 10;
  const mColW = (CONTENT_W - mGap) / 2;
  const mRowH = 44;
  ensureSpace(mRowH * 2 + mGap + 8);

  metrics.forEach((m, idx) => {
    const row = Math.floor(idx / 2);
    const col = idx % 2;
    const visualCol = isRtl ? 1 - col : col;
    const mx = MARGIN + visualCol * (mColW + mGap);
    const my = y - row * (mRowH + mGap);
    const pct = Math.max(0, Math.min(100, m.val));
    const barColor =
      pct >= 65 ? C.brand : pct >= 50 ? C.warnAccent : C.dangerText;

    drawRoundedBox(mx, my, mColW, mRowH, 10, {
      fill: C.slate50,
      borderColor: C.slate200,
      borderWidth: 0.85,
    });

    drawBidiLine(m.label, {
      x: mx + 12,
      boxWidth: mColW - 24,
      y: my - 16,
      size: 9,
      font: fontBold,
      color: C.slate900,
      align: isRtl ? "right" : "left",
    });

    const pctStr = isRtl
      ? `${formatLocalizedNumber(pct, "fa")}%`
      : `${pct}%`;

    drawBidiLine(pctStr, {
      x: mx + 12,
      boxWidth: mColW - 24,
      y: my - 16,
      size: 9.5,
      font: fontBold,
      color: barColor,
      align: isRtl ? "left" : "right",
    });

    const trackW = mColW - 24;
    const trackX = mx + 12;
    const trackTopY = my - 27;
    drawRoundedBox(trackX, trackTopY, trackW, 7, 3.5, { fill: C.slate200 });
    const fillW = Math.max(7, (trackW * pct) / 100);
    const fillX = isRtl ? trackX + (trackW - fillW) : trackX;
    drawRoundedBox(fillX, trackTopY, fillW, 7, 3.5, { fill: barColor });
  });

  y -= mRowH * 2 + mGap + 14;

  // ==================== 4. SIDE-BY-SIDE STRENGTHS & AREAS TO IMPROVE ====================
  if (input.strengths.length > 0 || input.weakTopics.length > 0) {
    const colGap = 12;
    const halfW = (CONTENT_W - colGap) / 2;
    const listTextW = halfW - 36;

    const strengthWrapped = input.strengths
      .slice(0, 6)
      .map((s) => wrapWords(s, 8.6, fontRegular, listTextW));
    const weakWrapped = input.weakTopics
      .slice(0, 6)
      .map((w) => wrapWords(w, 8.6, fontRegular, listTextW));

    const calcListCardH = (items: string[][]) =>
      38 +
      items.reduce((sum, lines) => sum + lines.length * 13 + 5, 0) +
      6;

    const pairCardH = Math.max(
      calcListCardH(strengthWrapped),
      calcListCardH(weakWrapped),
      100,
    );
    ensureSpace(pairCardH + 12);

    const strX = isRtl ? PAGE_W - MARGIN - halfW : MARGIN;
    const weakX = isRtl ? MARGIN : MARGIN + halfW + colGap;

    // Strengths Card
    drawRoundedBox(strX, y, halfW, pairCardH, 12, {
      fill: C.white,
      borderColor: C.brandBorder,
      borderWidth: 1,
    });
    drawRoundedBox(strX, y, halfW, 30, 12, { fill: C.brandSoft });
    page.drawRectangle({
      x: strX + 0.5,
      y: y - 30,
      width: halfW - 1,
      height: 12,
      color: C.brandSoft,
    });
    drawBidiLine(dict.report.strengths, {
      x: strX + 12,
      boxWidth: halfW - 24,
      y: y - 19,
      size: 9.8,
      font: fontBold,
      color: C.brandDeep,
    });

    let curY = y - 46;
    for (const lines of strengthWrapped) {
      const iconDotX = isRtl ? strX + halfW - 16 : strX + 16;
      page.drawCircle({
        x: iconDotX,
        y: curY + 3,
        size: 4.5,
        color: C.brandSoft,
        borderColor: C.brand,
        borderWidth: 0.8,
      });
      page.drawSvgPath("M -2 0 L -0.5 1.8 L 2.2 -1.8", {
        x: iconDotX,
        y: curY + 3,
        borderColor: C.brandDark,
        borderWidth: 1.1,
      });
      for (const ln of lines) {
        drawBidiLine(ln, {
          x: isRtl ? strX + 12 : strX + 26,
          boxWidth: listTextW,
          y: curY,
          size: 8.6,
          color: C.slate800,
        });
        curY -= 13;
      }
      curY -= 5;
    }

    // Weak Topics Card
    drawRoundedBox(weakX, y, halfW, pairCardH, 12, {
      fill: C.white,
      borderColor: C.warnBorder,
      borderWidth: 1,
    });
    drawRoundedBox(weakX, y, halfW, 30, 12, { fill: C.warnBg });
    page.drawRectangle({
      x: weakX + 0.5,
      y: y - 30,
      width: halfW - 1,
      height: 12,
      color: C.warnBg,
    });
    drawBidiLine(dict.report.weakTopics, {
      x: weakX + 12,
      boxWidth: halfW - 24,
      y: y - 19,
      size: 9.8,
      font: fontBold,
      color: C.warnText,
    });

    curY = y - 46;
    for (const lines of weakWrapped) {
      const iconDotX = isRtl ? weakX + halfW - 16 : weakX + 16;
      page.drawCircle({
        x: iconDotX,
        y: curY + 3,
        size: 4.5,
        color: C.warnBg,
        borderColor: C.warnAccent,
        borderWidth: 0.9,
      });
      page.drawCircle({
        x: iconDotX,
        y: curY + 3,
        size: 1.6,
        color: C.warnAccent,
      });
      for (const ln of lines) {
        drawBidiLine(ln, {
          x: isRtl ? weakX + 12 : weakX + 26,
          boxWidth: listTextW,
          y: curY,
          size: 8.6,
          color: C.slate800,
        });
        curY -= 13;
      }
      curY -= 5;
    }

    y -= pairCardH + 14;
  }

  // ==================== 5. GROWTH ROADMAP, SKILLS & PRACTICE ====================
  const adviceLines = wrapWords(
    input.nextLevelAdvice,
    8.8,
    fontRegular,
    CONTENT_W - 32,
  );
  const recWrapped = input.practiceRecommendations
    .slice(0, 5)
    .map((r) => wrapWords(r, 8.6, fontRegular, CONTENT_W - 54));

  const skillsRows: Array<Array<{ text: string; w: number }>> = [];
  let rowChips: Array<{ text: string; w: number }> = [];
  let rowUsedW = 0;
  for (const sk of input.recommendedNextSkills.slice(0, 6)) {
    const cw = Math.min(
      CONTENT_W - 32,
      measureRuns(sk, 8.1, fontBold, isRtl).totalWidth + 20,
    );
    if (rowUsedW + cw + 6 > CONTENT_W - 32 && rowChips.length > 0) {
      skillsRows.push(rowChips);
      rowChips = [{ text: sk, w: cw }];
      rowUsedW = cw;
    } else {
      rowChips.push({ text: sk, w: cw });
      rowUsedW += cw + 6;
    }
  }
  if (rowChips.length > 0) skillsRows.push(rowChips);

  const roadmapH =
    26 +
    adviceLines.length * 13.5 +
    8 +
    (skillsRows.length > 0 ? 16 + skillsRows.length * 24 : 0) +
    (recWrapped.length > 0
      ? 18 + recWrapped.reduce((s, l) => s + l.length * 13 + 5, 0)
      : 0) +
    6;

  ensureSpace(roadmapH + 8);
  drawRoundedBox(MARGIN, y, CONTENT_W, roadmapH, 12, {
    fill: C.slate50,
    borderColor: C.slate200,
    borderWidth: 1,
  });

  drawRoundedBox(
    isRtl ? PAGE_W - MARGIN - 4 : MARGIN,
    y - 10,
    4,
    roadmapH - 20,
    2,
    { fill: C.brand },
  );

  let ry = y - 20;
  drawBidiLine(dict.report.roadmapTitle, {
    x: MARGIN + 16,
    boxWidth: CONTENT_W - 32,
    y: ry,
    size: 10.8,
    font: fontBold,
    color: C.slate900,
  });
  ry -= 17;

  for (const ln of adviceLines) {
    drawBidiLine(ln, {
      x: MARGIN + 16,
      boxWidth: CONTENT_W - 32,
      y: ry,
      size: 8.8,
      color: C.slate700,
    });
    ry -= 13.5;
  }

  if (skillsRows.length > 0) {
    ry -= 6;
    drawBidiLine(dict.report.nextSkillsTitle, {
      x: MARGIN + 16,
      boxWidth: CONTENT_W - 32,
      y: ry,
      size: 8.5,
      font: fontBold,
      color: C.brandDark,
    });
    ry -= 8;

    for (const chipRow of skillsRows) {
      let cx = isRtl ? PAGE_W - MARGIN - 16 : MARGIN + 16;
      for (const chip of chipRow) {
        const bx = isRtl ? cx - chip.w : cx;
        drawRoundedBox(bx, ry, chip.w, 19, 9.5, {
          fill: C.brandSoft,
          borderColor: C.brandBorder,
          borderWidth: 0.8,
        });
        drawBidiLine(chip.text, {
          x: bx + 8,
          boxWidth: chip.w - 16,
          y: ry - 12.5,
          size: 8.1,
          font: fontBold,
          color: C.brandDeep,
          align: "center",
        });
        cx = isRtl ? bx - 6 : bx + chip.w + 6;
      }
      ry -= 24;
    }
  }

  if (recWrapped.length > 0) {
    ry -= 3;
    drawBidiLine(dict.report.practiceRecs, {
      x: MARGIN + 16,
      boxWidth: CONTENT_W - 32,
      y: ry,
      size: 8.5,
      font: fontBold,
      color: C.slate500,
    });
    ry -= 15;

    recWrapped.forEach((lines, idx) => {
      const badgeX = isRtl ? PAGE_W - MARGIN - 24 : MARGIN + 24;
      page.drawCircle({
        x: badgeX,
        y: ry + 3,
        size: 6.5,
        color: C.slate900,
      });
      drawBidiLine(formatLocalizedNumber(idx + 1, input.locale), {
        x: badgeX - 7,
        boxWidth: 14,
        y: ry,
        size: 7.5,
        font: fontBold,
        color: C.white,
        align: "center",
      });
      for (const ln of lines) {
        drawBidiLine(ln, {
          x: isRtl ? MARGIN + 16 : MARGIN + 38,
          boxWidth: CONTENT_W - 54,
          y: ry,
          size: 8.6,
          color: C.slate800,
        });
        ry -= 13;
      }
      ry -= 5;
    });
  }

  y -= roadmapH + 14;

  // ==================== 6. HIGHLIGHTS / EVIDENCE CARD (OPTIONAL) ====================
  if (input.evidence.length > 0) {
    const evWrapped = input.evidence
      .slice(0, 6)
      .map((e) => wrapWords(e, 8.6, fontRegular, CONTENT_W - 44));
    const evH =
      36 +
      evWrapped.reduce((s, lines) => s + lines.length * 13 + 5, 0) +
      8;
    ensureSpace(evH + 10);

    drawRoundedBox(MARGIN, y, CONTENT_W, evH, 12, {
      fill: C.white,
      borderColor: C.slate200,
      borderWidth: 1,
    });
    drawBidiLine(dict.report.evidenceTitle, {
      x: MARGIN + 14,
      boxWidth: CONTENT_W - 28,
      y: y - 20,
      size: 9.8,
      font: fontBold,
      color: C.slate900,
    });
    let ey = y - 38;
    for (const lines of evWrapped) {
      const dotX = isRtl ? PAGE_W - MARGIN - 18 : MARGIN + 18;
      page.drawCircle({ x: dotX, y: ey + 3, size: 2.3, color: C.slate500 });
      for (const ln of lines) {
        drawBidiLine(ln, {
          x: isRtl ? MARGIN + 14 : MARGIN + 28,
          boxWidth: CONTENT_W - 44,
          y: ey,
          size: 8.6,
          color: C.slate700,
        });
        ey -= 13;
      }
      ey -= 5;
    }
    y -= evH + 14;
  }

  // ==================== 7. QUESTION SCORES TABLE & REVIEW CARDS ====================
  if (input.questionReviews.length > 0) {
    if (y < 230) addNewPage();
    drawSectionLabel(dict.report.qaTitle);

    const rowH = 26;
    const cols = isRtl
      ? [
          { key: "score", label: "نمره", w: 66, align: "center" as const },
          { key: "code", label: "کیفیت کد", w: 62, align: "center" as const },
          { key: "reason", label: "استدلال", w: 62, align: "center" as const },
          { key: "tech", label: "دقت فنی", w: 62, align: "center" as const },
          {
            key: "topic",
            label: "مبحث سؤال",
            w: CONTENT_W - 294,
            align: "right" as const,
          },
          { key: "q", label: "سؤال", w: 42, align: "center" as const },
        ]
      : [
          { key: "q", label: "Q#", w: 42, align: "center" as const },
          {
            key: "topic",
            label: "Question Topic",
            w: CONTENT_W - 294,
            align: "left" as const,
          },
          { key: "tech", label: "Tech", w: 62, align: "center" as const },
          { key: "reason", label: "Logic", w: 62, align: "center" as const },
          { key: "code", label: "Code", w: 62, align: "center" as const },
          { key: "score", label: "Score", w: 66, align: "center" as const },
        ];

    const tableH = rowH * (input.questionReviews.length + 1);
    ensureSpace(Math.min(tableH + 12, 260));

    drawRoundedBox(MARGIN, y, CONTENT_W, tableH, 10, {
      fill: C.white,
      borderColor: C.slate200,
      borderWidth: 1,
    });
    drawRoundedBox(MARGIN, y, CONTENT_W, rowH, 10, { fill: C.slate900 });
    page.drawRectangle({
      x: MARGIN,
      y: y - rowH,
      width: CONTENT_W,
      height: 10,
      color: C.slate900,
    });

    let colX = MARGIN;
    for (const col of cols) {
      drawBidiLine(col.label, {
        x: colX + 4,
        boxWidth: col.w - 8,
        y: y - 16,
        size: 8.4,
        font: fontBold,
        color: C.white,
        align: col.align,
      });
      colX += col.w;
    }

    let ty = y - rowH;
    input.questionReviews.forEach((rev, rowIdx) => {
      if (rowIdx % 2 === 1) {
        page.drawRectangle({
          x: MARGIN + 1,
          y: ty - rowH + 1,
          width: CONTENT_W - 2,
          height: rowH - 1,
          color: C.slate50,
        });
      }
      page.drawLine({
        start: { x: MARGIN, y: ty },
        end: { x: PAGE_W - MARGIN, y: ty },
        thickness: 0.5,
        color: C.slate200,
      });

      const fmt = (n: number) =>
        isRtl ? `${formatLocalizedNumber(n, "fa")} از ۱۰` : `${n}/10`;
      const topicShort =
        rev.topic.length > 34
          ? `${rev.topic
              .slice(0, 33)
              .replace(/\s+\S*$/, "")
              .replace(/\([^)]*$/, "")
              .trim()}…`
          : rev.topic;

      const cells: Record<string, string> = {
        q: isRtl
          ? formatLocalizedNumber(rev.questionIndex + 1, "fa")
          : `Q${rev.questionIndex + 1}`,
        topic: topicShort,
        tech: fmt(rev.technicalCorrectness),
        reason: fmt(rev.reasoning),
        code: fmt(rev.codeQuality),
        score: fmt(rev.score),
      };

      let cx = MARGIN;
      for (const col of cols) {
        if (col.key === "score") {
          const sc = scoreColors(rev.score);
          drawRoundedBox(cx + 8, ty - 4, col.w - 16, 18, 9, {
            fill: sc.bg,
            borderColor: sc.border,
            borderWidth: 0.7,
          });
          drawBidiLine(cells.score, {
            x: cx + 8,
            boxWidth: col.w - 16,
            y: ty - 16,
            size: 8.1,
            font: fontBold,
            color: sc.text,
            align: "center",
          });
        } else {
          drawBidiLine(cells[col.key] ?? "", {
            x: cx + 6,
            boxWidth: col.w - 12,
            y: ty - 16,
            size: 8.3,
            font: col.key === "q" ? fontBold : fontRegular,
            color: col.key === "q" ? C.slate900 : C.slate700,
            align: col.align,
          });
        }
        cx += col.w;
      }
      ty -= rowH;
    });

    y -= tableH + 16;

    // Rounded Review Cards per Question
    for (const rev of input.questionReviews) {
      const innerW = CONTENT_W - 28;
      const qLines = wrapWords(rev.question, 9.2, fontBold, innerW).slice(0, 6);
      const ansLines = rev.userAnswer
        ? wrapWords(rev.userAnswer, 8.6, fontRegular, innerW - 20).slice(0, 10)
        : [];
      const idealLines = wrapWords(
        rev.idealAnswer,
        8.6,
        fontRegular,
        innerW - 24,
      ).slice(0, 12);
      const tipLines = rev.improvementSuggestions
        .slice(0, 4)
        .flatMap((t) => wrapWords(t, 8.4, fontRegular, innerW - 24))
        .slice(0, 8);

      const ansBoxH = ansLines.length > 0 ? 22 + ansLines.length * 13 + 8 : 0;
      const idealBoxH = 22 + idealLines.length * 13 + 8;
      const tipBoxH = tipLines.length > 0 ? 22 + tipLines.length * 13 + 8 : 0;

      const cardTotalH =
        34 +
        qLines.length * 14 +
        10 +
        (ansBoxH > 0 ? ansBoxH + 8 : 0) +
        idealBoxH +
        (tipBoxH > 0 ? tipBoxH + 8 : 0) +
        14;

      ensureSpace(cardTotalH + 10);

      drawRoundedBox(MARGIN, y, CONTENT_W, cardTotalH, 12, {
        fill: C.white,
        borderColor: C.slate200,
        borderWidth: 1,
      });

      drawRoundedBox(MARGIN, y, CONTENT_W, 30, 12, { fill: C.slate100 });
      page.drawRectangle({
        x: MARGIN + 0.5,
        y: y - 30,
        width: CONTENT_W - 1,
        height: 11,
        color: C.slate100,
      });

      const sc = scoreColors(rev.score);
      const scoreBadgeStr = isRtl
        ? `${formatLocalizedNumber(rev.score, "fa")} از ۱۰`
        : `${rev.score} / 10`;
      const badgeW = 54;
      const badgeX = isRtl ? MARGIN + 12 : PAGE_W - MARGIN - 12 - badgeW;

      drawRoundedBox(badgeX, y - 6, badgeW, 18, 9, {
        fill: sc.bg,
        borderColor: sc.border,
        borderWidth: 0.8,
      });
      drawBidiLine(scoreBadgeStr, {
        x: badgeX,
        boxWidth: badgeW,
        y: y - 18,
        size: 8,
        font: fontBold,
        color: sc.text,
        align: "center",
      });

      const qHead = isRtl
        ? `سؤال ${formatLocalizedNumber(rev.questionIndex + 1, "fa")}: ${rev.topic}`
        : `Question ${rev.questionIndex + 1}: ${rev.topic}`;

      drawBidiLine(qHead, {
        x: isRtl ? MARGIN + badgeW + 20 : MARGIN + 14,
        boxWidth: CONTENT_W - badgeW - 34,
        y: y - 19,
        size: 9.4,
        font: fontBold,
        color: C.slate900,
      });

      let qy = y - 46;
      for (const ln of qLines) {
        drawBidiLine(ln, {
          x: MARGIN + 14,
          boxWidth: innerW,
          y: qy,
          size: 9.2,
          font: fontBold,
          color: C.slate800,
        });
        qy -= 14;
      }
      qy -= 4;

      if (ansBoxH > 0) {
        drawRoundedBox(MARGIN + 14, qy, innerW, ansBoxH, 8, {
          fill: C.slate50,
          borderColor: C.slate200,
          borderWidth: 0.7,
        });
        drawBidiLine(dict.report.yourAnswer, {
          x: MARGIN + 24,
          boxWidth: innerW - 20,
          y: qy - 14,
          size: 8,
          font: fontBold,
          color: C.slate500,
        });
        let ay = qy - 28;
        for (const ln of ansLines) {
          drawBidiLine(ln, {
            x: MARGIN + 24,
            boxWidth: innerW - 20,
            y: ay,
            size: 8.6,
            color: C.slate700,
          });
          ay -= 13;
        }
        qy -= ansBoxH + 8;
      }

      // Ideal Answer Emerald Callout
      drawRoundedBox(MARGIN + 14, qy, innerW, idealBoxH, 8, {
        fill: C.brandSoft,
        borderColor: C.brandBorder,
        borderWidth: 0.8,
      });
      drawRoundedBox(
        isRtl ? MARGIN + 14 + innerW - 3.5 : MARGIN + 14,
        qy - 4,
        3.5,
        idealBoxH - 8,
        1.5,
        { fill: C.brand },
      );
      drawBidiLine(dict.report.idealAnswer, {
        x: MARGIN + 26,
        boxWidth: innerW - 24,
        y: qy - 14,
        size: 8,
        font: fontBold,
        color: C.brandDeep,
      });
      let iy = qy - 28;
      for (const ln of idealLines) {
        drawBidiLine(ln, {
          x: MARGIN + 26,
          boxWidth: innerW - 24,
          y: iy,
          size: 8.6,
          color: C.slate900,
        });
        iy -= 13;
      }
      qy -= idealBoxH + 8;

      if (tipBoxH > 0) {
        drawRoundedBox(MARGIN + 14, qy, innerW, tipBoxH, 8, {
          fill: C.warnBg,
          borderColor: C.warnBorder,
          borderWidth: 0.7,
        });
        drawBidiLine(dict.report.improvementTips, {
          x: MARGIN + 24,
          boxWidth: innerW - 20,
          y: qy - 14,
          size: 8,
          font: fontBold,
          color: C.warnText,
        });
        let tiy = qy - 28;
        for (const ln of tipLines) {
          drawBidiLine(ln, {
            x: MARGIN + 24,
            boxWidth: innerW - 20,
            y: tiy,
            size: 8.4,
            color: C.warnText,
          });
          tiy -= 13;
        }
      }

      y -= cardTotalH + 12;
    }
  }

  // ==================== 8. EDITORIAL PAGE FOOTERS ====================
  const totalPages = pages.length;
  pages.forEach((pg, idx) => {
    page = pg;
    pg.drawLine({
      start: { x: MARGIN, y: FOOTER_H },
      end: { x: PAGE_W - MARGIN, y: FOOTER_H },
      thickness: 0.6,
      color: C.slate200,
    });

    const dotX = isRtl ? PAGE_W - MARGIN - 3 : MARGIN + 3;
    pg.drawCircle({ x: dotX, y: 22.5, size: 2.5, color: C.brand });

    drawBidiLine(`DevDrill · ${dict.report.title}`, {
      x: isRtl ? MARGIN : MARGIN + 10,
      boxWidth: CONTENT_W - 10,
      y: 20,
      size: 8,
      font: fontBold,
      color: C.slate500,
      align: isRtl ? "right" : "left",
    });

    const pageStr = isRtl
      ? `صفحه ${formatLocalizedNumber(idx + 1, "fa")} از ${formatLocalizedNumber(totalPages, "fa")}`
      : `Page ${idx + 1} of ${totalPages}`;
    const pillW = measureRuns(pageStr, 8, fontBold, isRtl).totalWidth + 16;
    const pillX = isRtl ? MARGIN : PAGE_W - MARGIN - pillW;
    drawRoundedBox(pillX, 31, pillW, 17, 8.5, {
      fill: C.slate100,
      borderColor: C.slate200,
      borderWidth: 0.6,
    });
    drawBidiLine(pageStr, {
      x: pillX,
      boxWidth: pillW,
      y: 19.5,
      size: 8,
      font: fontBold,
      color: C.slate700,
      align: "center",
    });
  });

  return pdfDoc.save();
}
