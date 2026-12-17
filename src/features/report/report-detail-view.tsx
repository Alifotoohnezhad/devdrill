"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  ChevronDown,
  Download,
  Loader2,
  Printer,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { getDomainById } from "@/config/domains";
import {
  SENIORITY_META,
  getSeniorityStepperWindow,
} from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatLocalizedDate, formatLocalizedNumber } from "@/lib/i18n";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import type {
  AssessmentConfidence,
  DomainScoreBreakdown,
  Locale,
  QuestionFeedback,
  SeniorityLevel,
} from "@/types";
import { cn } from "@/lib/utils";

export interface ReportDetailDTO {
  sessionId: string;
  domain: string;
  techStack: string[];
  mode: string;
  createdAt: string;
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
  domainScores?: DomainScoreBreakdown[];
  assistedWithHints: boolean;
  evaluationVersion: string;
  parentComparison: {
    parentSessionId: string;
    previousOverallScore: number;
    previousAssessedLevel: string;
    scoreDelta: number;
  } | null;
}

export function ReportDetailView({
  report: initialReport,
  initialLocale = "en",
}: {
  report: ReportDetailDTO;
  initialLocale?: Locale;
}) {
  const router = useRouter();
  const { locale, dict, toast } = useApp();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [startingPractice, setStartingPractice] = useState(false);
  const [cachedByLocale, setCachedByLocale] = useState<
    Partial<Record<Locale, ReportDetailDTO>>
  >(() => ({ [initialLocale]: initialReport }));
  const [failedLocales, setFailedLocales] = useState<
    Partial<Record<Locale, boolean>>
  >({});

  const report = cachedByLocale[locale] ?? initialReport;
  const isTranslating = !cachedByLocale[locale] && !failedLocales[locale];

  useEffect(() => {
    if (cachedByLocale[locale] || failedLocales[locale]) return;
    const controller = new AbortController();

    async function loadLocalized() {
      try {
        const res = await fetch(
          `/api/evaluation/${initialReport.sessionId}?locale=${locale}`,
          { signal: controller.signal },
        );
        const json = (await res.json().catch(() => null)) as {
          success?: boolean;
          data?: {
            report: {
              levelSummary: string;
              nextLevelAdvice: string;
              strengths: string[];
              weakTopics: string[];
              evidence: string[];
              recommendedNextSkills: string[];
              practiceRecommendations: string[];
              questionReviews: QuestionFeedback[];
            };
          };
        } | null;

        if (!res.ok || !json?.success || !json.data?.report) {
          if (!controller.signal.aborted) {
            setFailedLocales((prev) => ({ ...prev, [locale]: true }));
          }
          return;
        }
        const localized = json.data.report;
        setCachedByLocale((prev) => ({
          ...prev,
          [locale]: {
            ...initialReport,
            levelSummary: localized.levelSummary,
            nextLevelAdvice: localized.nextLevelAdvice,
            strengths: localized.strengths,
            weakTopics: localized.weakTopics,
            evidence: localized.evidence,
            recommendedNextSkills: localized.recommendedNextSkills,
            practiceRecommendations: localized.practiceRecommendations,
            questionReviews: localized.questionReviews,
          },
        }));
      } catch {
        if (!controller.signal.aborted) {
          setFailedLocales((prev) => ({ ...prev, [locale]: true }));
        }
      }
    }

    void loadLocalized();
    return () => controller.abort();
  }, [locale, cachedByLocale, failedLocales, initialReport]);

  const domain = getDomainById(report.domain);

  const rubricBars = [
    {
      label: dict.dashboard.charts.technicalAccuracy,
      score: report.technicalAccuracy,
    },
    {
      label: dict.dashboard.charts.problemSolving,
      score: report.problemSolving,
    },
    {
      label: dict.dashboard.charts.codeQuality,
      score: report.codeQuality,
    },
    {
      label: dict.dashboard.charts.communication,
      score: report.communication,
    },
  ];

  // Radial SVG gauge calculation
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (Math.min(100, Math.max(0, report.overallScore)) / 100) * circumference;

  async function handleStartWeakTopicPractice() {
    setStartingPractice(true);
    try {
      const res = await fetch(`/api/evaluation/${report.sessionId}/practice`, {
        method: "POST",
        headers: {
          "X-Idempotency-Key": crypto.randomUUID(),
        },
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: { sessionId: string };
      } | null;
      if (!res.ok || !json?.success || !json.data?.sessionId) {
        toast({
          title: getLocalizedErrorMessage(json?.errorCode, dict),
          variant: "error",
        });
        setStartingPractice(false);
        return;
      }
      router.push(`/interview/${json.data.sessionId}`);
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
      setStartingPractice(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Link href="/reports" className="hover:text-foreground">
              {dict.report.breadcrumb}
            </Link>
            <span>/</span>
            <span>{domain.shortName[locale]}</span>
            <span>·</span>
            <span>{formatLocalizedDate(report.createdAt, locale)}</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {dict.report.title}: {domain.name[locale]}
          </h1>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <a href={`/api/evaluation/${report.sessionId}/pdf?locale=${locale}`}>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
              <span>{dict.report.downloadPdf}</span>
            </Button>
          </a>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            <span>{dict.report.printPdf}</span>
          </Button>
          <Button
            size="sm"
            loading={startingPractice}
            onClick={handleStartWeakTopicPractice}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {startingPractice
                ? dict.report.startingPractice
                : dict.report.practiceWeakTopics}
            </span>
          </Button>
        </div>
      </div>

      {/* Live Language Sync Indicator */}
      {isTranslating ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-brand/30 bg-brand-soft/40 px-4 py-3 text-xs font-medium text-brand-soft-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-brand shrink-0" />
          <span>{dict.report.translatingReport}</span>
        </div>
      ) : null}

      {/* Assisted Disclosure Banner */}
      {report.assistedWithHints ? (
        <div className="flex items-start gap-3 rounded-xl border border-warn-text/35 bg-warn-bg/50 p-4 text-xs text-warn-text">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{dict.report.assistedNotice}</p>
        </div>
      ) : null}

      {/* Weak-Topic Practice Progress Comparison Banner */}
      {report.parentComparison ? (
        <Card className="border-brand/35 bg-brand-soft/30 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/20 text-brand">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  {dict.report.comparisonTitle}
                </h2>
                <p className="text-xs text-muted">
                  {dict.report.previousScore}:{" "}
                  <strong>
                    {formatLocalizedNumber(
                      report.parentComparison.previousOverallScore,
                      locale,
                    )}
                    %
                  </strong>{" "}
                  → {dict.report.currentScore}:{" "}
                  <strong>
                    {formatLocalizedNumber(report.overallScore, locale)}%
                  </strong>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge
                variant={
                  report.parentComparison.scoreDelta >= 0 ? "emerald" : "warn"
                }
                className="text-sm py-1 px-3"
              >
                {report.parentComparison.scoreDelta >= 0 ? "+" : ""}
                {formatLocalizedNumber(
                  report.parentComparison.scoreDelta,
                  locale,
                )}{" "}
                pts
              </Badge>
              <Link href={`/reports/${report.parentComparison.parentSessionId}`}>
                <Button variant="outline" size="sm">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span>{dict.report.previousScore}</span>
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Top Summary Grid: Score Gauge + Seniority Verdict + 4-Pillar Rubric */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Overall Radial Gauge */}
        <Card className="p-6 lg:col-span-4 flex flex-col items-center justify-center text-center gap-3">
          <span className="text-xs font-semibold text-muted">
            {dict.report.overallScore}
          </span>
          <div className="relative flex h-36 w-36 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="var(--bg-surface-alt)"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="var(--brand-primary)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-foreground">
                {formatLocalizedNumber(report.overallScore, locale)}
              </span>
              <span className="text-[11px] text-muted">
                / {formatLocalizedNumber(100, locale)}
              </span>
            </div>
          </div>
          <Badge variant="neutral">
            {dict.report.confidenceLevels[report.confidence]}
          </Badge>
        </Card>

        {/* Seniority Level Verdict Card */}
        <Card className="p-6 lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
                <Award className="h-4 w-4 text-brand" />
                {dict.report.levelCardTitle}
              </span>
              <SeniorityBadge level={report.assessedLevel} locale={locale} short />
            </div>
            <p className="text-lg font-extrabold text-foreground">
              {SENIORITY_META[report.assessedLevel].label[locale]}
            </p>
            <p className="text-xs leading-relaxed text-muted">
              {report.levelSummary}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {getSeniorityStepperWindow(report.assessedLevel).map((tier) => {
              const active = tier === report.assessedLevel;
              return (
                <div
                  key={tier}
                  className={cn(
                    "rounded-lg border px-1.5 py-2 text-center text-[10px] font-bold",
                    active
                      ? "border-brand bg-brand-soft text-brand-soft-foreground"
                      : "border-border-subtle bg-canvas text-muted",
                  )}
                >
                  {SENIORITY_META[tier].shortLabel[locale]}
                </div>
              );
            })}
          </div>
        </Card>

        {/* 4-Pillar Rubric */}
        <Card className="p-6 lg:col-span-4 space-y-4">
          <h2 className="text-sm font-bold text-foreground">
            {dict.report.rubricTitle}
          </h2>
          <div className="space-y-3.5">
            {rubricBars.map((bar) => (
              <div key={bar.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-secondary">{bar.label}</span>
                  <span className="font-bold text-foreground">
                    {formatLocalizedNumber(bar.score, locale)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${bar.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Multi-Domain Score Breakdown (when multiple domains were evaluated) */}
      {report.domainScores && report.domainScores.length > 1 ? (
        <Card className="p-5 space-y-4">
          <h2 className="text-sm font-bold text-foreground">
            {dict.report.domainBreakdownTitle}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {report.domainScores.map((ds) => {
              const dInfo = getDomainById(ds.domainId);
              return (
                <div
                  key={ds.domainId}
                  className="space-y-2 rounded-xl border border-border-subtle bg-canvas p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-extrabold text-foreground">
                      {dInfo.name[locale]}
                    </span>
                    <Badge variant={ds.score >= 70 ? "emerald" : "warn"}>
                      {formatLocalizedNumber(ds.score, locale)}%
                    </Badge>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-alt">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${Math.min(100, Math.max(0, ds.score))}%` }}
                    />
                  </div>
                  {ds.skillsCovered.length > 0 ? (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {ds.skillsCovered.slice(0, 4).map((sk) => (
                        <span
                          key={sk}
                          className="rounded-md border border-border-subtle bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* Strengths, Weaknesses, Evidence & Next-Level Roadmap */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle>{dict.report.takeawaysTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand">
                {dict.report.strengths}
              </h3>
              <ul className="space-y-2">
                {report.strengths.map((s) => (
                  <li
                    key={s}
                    className="flex items-start gap-2 text-xs leading-relaxed text-secondary"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span className="min-w-0 break-words">{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            {report.weakTopics.length > 0 ? (
              <div className="space-y-2 border-t border-border-subtle pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-warn-text">
                  {dict.report.weakTopics}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {report.weakTopics.map((topic) => (
                    <Badge key={topic} variant="warn" wrap>
                      <Target className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="min-w-0 break-words">{topic}</span>
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {report.evidence.length > 0 ? (
              <div className="space-y-2 border-t border-border-subtle pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  {dict.report.evidenceTitle}
                </h3>
                <ul className="list-disc ps-4 space-y-1.5 text-xs leading-relaxed text-muted">
                  {report.evidence.map((ev) => (
                    <li key={ev} className="break-words">{ev}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="min-w-0 overflow-hidden">
          <CardHeader>
            <CardTitle>{dict.report.roadmapTitle}</CardTitle>
            <CardDescription className="break-words">
              {report.nextLevelAdvice}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {report.recommendedNextSkills.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand">
                  {dict.report.nextSkillsTitle}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {report.recommendedNextSkills.map((skill) => (
                    <Badge key={skill} variant="emerald" wrap>
                      <span className="min-w-0 break-words">{skill}</span>
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {report.practiceRecommendations.length > 0 ? (
              <div className="space-y-2 border-t border-border-subtle pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  {dict.report.practiceRecs}
                </h3>
                <ul className="list-disc ps-4 space-y-1.5 text-xs leading-relaxed text-secondary">
                  {report.practiceRecommendations.map((rec) => (
                    <li key={rec} className="break-words">{rec}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Question-by-Question Review Accordion */}
      <Card>
        <CardHeader>
          <CardTitle>{dict.report.qaTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {report.questionReviews.map((review, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-xl border border-border-subtle bg-canvas"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 p-4 text-start hover:bg-surface-alt/40 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground sm:text-sm">
                      Q{formatLocalizedNumber(review.questionIndex + 1, locale)}:{" "}
                      {review.topic}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                      {review.question}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge
                      variant={
                        review.score >= 7
                          ? "emerald"
                          : review.score >= 5
                            ? "warn"
                            : "danger"
                      }
                    >
                      {formatLocalizedNumber(review.score, locale)} /{" "}
                      {formatLocalizedNumber(10, locale)}
                    </Badge>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-muted transition-transform",
                        isOpen && "rotate-180",
                      )}
                    />
                  </div>
                </button>

                {isOpen ? (
                  <div className="border-t border-border-subtle p-4 space-y-4">
                    <p className="text-xs font-medium text-foreground">
                      {review.question}
                    </p>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="min-w-0 rounded-xl border border-border-subtle bg-surface p-4 space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                          {dict.report.yourAnswer}
                        </span>
                        <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-secondary">
                          {review.userAnswer || dict.report.noAnswerProvided}
                        </p>
                      </div>

                      <div className="min-w-0 rounded-xl border border-brand/30 bg-brand-soft/30 p-4 space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                          {dict.report.idealAnswer}
                        </span>
                        <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground">
                          {review.idealAnswer}
                        </p>
                      </div>
                    </div>

                    {review.improvementSuggestions.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-warn-text">
                          {dict.report.improvementTips}
                        </p>
                        <ul className="list-disc ps-4 space-y-1 text-xs text-muted">
                          {review.improvementSuggestions.map((tip) => (
                            <li key={tip}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
