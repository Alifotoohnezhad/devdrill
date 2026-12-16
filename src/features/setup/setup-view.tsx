"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  FileText,
  Info,
  Lock,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  ENGINEERING_DOMAINS,
  getDomainById,
  isDomainId,
} from "@/config/domains";
import {
  ALLOWED_QUESTION_COUNTS,
  MAX_GUEST_QUESTION_COUNT,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  SENIORITY_META,
  SENIORITY_ORDER,
} from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SegmentedTabs } from "@/components/ui/tabs";
import { formatLocalizedNumber } from "@/lib/i18n";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import type {
  DomainId,
  InterviewMode,
  Locale,
  ResumeProcessingStatus,
  SeniorityLevel,
} from "@/types";
import { cn } from "@/lib/utils";

export interface ResumeSummaryItem {
  id: string;
  originalFileName: string;
  fileSize: number;
  detectedSkills: string[];
  detectedProjects: unknown;
  atsScore: number | null;
  atsSuggestions: string[];
  processingStatus: string;
  createdAt: string;
}

export function SetupView({
  initialResumes,
  isAuthenticated,
  defaultDomain = "fullstack",
}: {
  initialResumes: ResumeSummaryItem[];
  isAuthenticated: boolean;
  defaultDomain?: DomainId;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, dir, dict, toast } = useApp();

  const urlDomain = searchParams.get("domain");
  const isGuestDemo = !isAuthenticated || searchParams.get("demo") === "1";

  const initialDomainId: DomainId =
    urlDomain && isDomainId(urlDomain) ? urlDomain : defaultDomain;
  const initialDomainObj = getDomainById(initialDomainId);

  const firstReadyResume =
    initialResumes.find((r) => r.processingStatus === "COMPLETED") ?? null;

  const [mode, setMode] = useState<InterviewMode>("STANDARD");
  const [domainId, setDomainId] = useState<DomainId>(initialDomainObj.id);
  const [selectedStacks, setSelectedStacks] = useState<string[]>(
    initialDomainObj.defaultStacks,
  );
  const [targetLevel, setTargetLevel] = useState<SeniorityLevel>("MID_LEVEL");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [interviewLang, setInterviewLang] = useState<Locale>(locale);
  const [resumes, setResumes] = useState<ResumeSummaryItem[]>(initialResumes);
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(
    firstReadyResume?.id ?? null,
  );
  const [formErrorCode, setFormErrorCode] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [launching, setLaunching] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeDomain = getDomainById(domainId);
  const activeResume = resumes.find((r) => r.id === selectedResumeId) ?? null;
  const hasReadyResume = Boolean(
    activeResume && activeResume.processingStatus === "COMPLETED",
  );
  const maxAllowedQuestions = isGuestDemo
    ? MAX_GUEST_QUESTION_COUNT
    : MAX_QUESTION_COUNT;
  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;

  function handleSelectMode(nextMode: InterviewMode) {
    setMode(nextMode);
    setFormErrorCode(null);
    // When switching to STANDARD, clear any invalid/failed resume selection so it never leaks
    if (nextMode === "STANDARD" && activeResume && activeResume.processingStatus !== "COMPLETED") {
      setSelectedResumeId(null);
    }
  }

  function handleSelectDomain(nextId: DomainId) {
    setDomainId(nextId);
    const domain = getDomainById(nextId);
    setSelectedStacks(domain.defaultStacks);
    setFormErrorCode(null);
  }

  function handleQuestionCountChange(nextCount: number) {
    const clamped = Math.max(
      MIN_QUESTION_COUNT,
      Math.min(maxAllowedQuestions, Math.round(nextCount)),
    );
    setQuestionCount(clamped);
    setFormErrorCode(null);
  }

  function toggleStack(tech: string) {
    setSelectedStacks((prev) => {
      if (prev.includes(tech)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== tech);
      }
      if (prev.length >= 10) return prev;
      return [...prev, tech];
    });
  }

  async function handleResumeUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAuthenticated) {
      setFormErrorCode("UNAUTHORIZED");
      toast({ title: dict.errors.UNAUTHORIZED, variant: "warning" });
      return;
    }

    setUploading(true);
    setFormErrorCode(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("domain", domainId);
      formData.append("locale", interviewLang);

      const res = await fetch("/api/resume", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: ResumeSummaryItem;
      } | null;

      if (!res.ok || !json?.success || !json.data) {
        const code = json?.errorCode ?? "FILE_VALIDATION_ERROR";
        setFormErrorCode(code);
        toast({
          title: getLocalizedErrorMessage(code, dict),
          variant: "error",
        });
        return;
      }

      const uploaded = json.data;
      setResumes((prev) => [uploaded, ...prev]);
      setSelectedResumeId(uploaded.id);
      toast({
        title: dict.setup.resumeUploadSuccess,
        variant: "success",
      });
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDeleteResume(resumeId: string) {
    try {
      const res = await fetch(`/api/resume/${resumeId}`, { method: "DELETE" });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
      } | null;
      if (!res.ok || !json?.success) {
        toast({
          title: getLocalizedErrorMessage(json?.errorCode, dict),
          variant: "error",
        });
        return;
      }
      setResumes((prev) => prev.filter((r) => r.id !== resumeId));
      if (selectedResumeId === resumeId) {
        setSelectedResumeId(null);
      }
      toast({ title: dict.setup.resumeDeleteSuccess, variant: "info" });
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
    }
  }

  async function handleLaunchInterview() {
    setFormErrorCode(null);

    if (
      questionCount < MIN_QUESTION_COUNT ||
      questionCount > maxAllowedQuestions
    ) {
      const code = isGuestDemo
        ? "GUEST_QUESTION_LIMIT"
        : "QUESTION_COUNT_INVALID";
      setFormErrorCode(code);
      toast({ title: getLocalizedErrorMessage(code, dict), variant: "error" });
      return;
    }

    if (mode === "RESUME_BASED") {
      if (!isAuthenticated) {
        setFormErrorCode("UNAUTHORIZED");
        toast({ title: dict.errors.UNAUTHORIZED, variant: "warning" });
        return;
      }
      if (!activeResume) {
        setFormErrorCode("RESUME_REQUIRED");
        toast({ title: dict.errors.RESUME_REQUIRED, variant: "warning" });
        return;
      }
      if (activeResume.processingStatus !== "COMPLETED") {
        setFormErrorCode("RESUME_NOT_PROCESSED");
        toast({ title: dict.errors.RESUME_NOT_PROCESSED, variant: "error" });
        return;
      }
    }

    const effectiveResumeId =
      mode === "RESUME_BASED"
        ? activeResume?.id ?? null
        : hasReadyResume
          ? activeResume?.id ?? null
          : null;

    setLaunching(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": idempotencyKey,
        },
        body: JSON.stringify({
          domain: domainId,
          techStack: selectedStacks,
          targetLevel,
          mode,
          questionCount,
          resumeId: effectiveResumeId,
          language: interviewLang,
          guestDemo: isGuestDemo,
        }),
      });

      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: { sessionId: string };
      } | null;

      if (!res.ok || !json?.success || !json.data?.sessionId) {
        const code = json?.errorCode ?? "INTERNAL_ERROR";
        setFormErrorCode(code);
        toast({
          title: getLocalizedErrorMessage(code, dict),
          variant: "error",
        });
        setLaunching(false);
        return;
      }

      router.push(`/interview/${json.data.sessionId}`);
    } catch {
      setFormErrorCode("networkError");
      toast({ title: dict.errors.networkError, variant: "error" });
      setLaunching(false);
    }
  }

  const formErrorText = formErrorCode
    ? getLocalizedErrorMessage(formErrorCode, dict)
    : null;

  const isResumeBasedBlocked =
    mode === "RESUME_BASED" && (!isAuthenticated || !hasReadyResume);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {dict.setup.title}
          </h1>
          <p className="mt-1 text-sm text-muted">{dict.setup.subtitle}</p>
        </div>
        {isGuestDemo ? (
          <Badge variant="warn" className="py-1 px-3">
            {dict.common.guestMode}
          </Badge>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Configuration Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* 1. Interview Type: Standard vs Resume-Based */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.setup.stepMode}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSelectMode("STANDARD")}
                  aria-pressed={mode === "STANDARD"}
                  className={cn(
                    "rounded-2xl border p-4 text-start transition-all cursor-pointer space-y-2",
                    mode === "STANDARD"
                      ? "border-brand bg-brand-soft/50 shadow-xs"
                      : "border-border-subtle bg-canvas hover:border-border-strong",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
                      <Briefcase className="h-4 w-4 text-brand" />
                      {dict.setup.modeCards.standardTitle}
                    </span>
                    <Badge variant={mode === "STANDARD" ? "emerald" : "neutral"}>
                      {dict.setup.modeCards.standardBadge}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {dict.setup.modeCards.standardDesc}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectMode("RESUME_BASED")}
                  aria-pressed={mode === "RESUME_BASED"}
                  className={cn(
                    "rounded-2xl border p-4 text-start transition-all cursor-pointer space-y-2",
                    mode === "RESUME_BASED"
                      ? "border-brand bg-brand-soft/50 shadow-xs"
                      : "border-border-subtle bg-canvas hover:border-border-strong",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-foreground">
                      <FileText className="h-4 w-4 text-brand" />
                      {dict.setup.modeCards.resumeTitle}
                    </span>
                    <Badge
                      variant={mode === "RESUME_BASED" ? "warn" : "neutral"}
                    >
                      {dict.setup.modeCards.resumeBadge}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted">
                    {dict.setup.modeCards.resumeDesc}
                  </p>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* 2. All 9 Engineering Fields */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.setup.step1}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ENGINEERING_DOMAINS.map((domain) => {
                  const active = domain.id === domainId;
                  return (
                    <button
                      key={domain.id}
                      type="button"
                      onClick={() => handleSelectDomain(domain.id)}
                      className={cn(
                        "rounded-xl border p-3.5 text-start transition-all cursor-pointer",
                        active
                          ? "border-brand bg-brand-soft/60 shadow-xs"
                          : "border-border-subtle bg-canvas hover:border-border-strong",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-foreground">
                          {domain.shortName[locale]}
                        </span>
                        {active ? (
                          <Check className="h-3.5 w-3.5 text-brand shrink-0" />
                        ) : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-muted">
                        {domain.description[locale]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 3. Dynamic Tech Stack */}
          <Card>
            <CardHeader>
              <CardTitle>
                {dict.setup.step2} ({activeDomain.shortName[locale]})
              </CardTitle>
              <CardDescription>
                {activeDomain.interviewerPersona[locale]}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {activeDomain.stacks.map((tech) => {
                  const active = selectedStacks.includes(tech);
                  return (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => toggleStack(tech)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                        active
                          ? "border-brand bg-brand-soft text-brand-soft-foreground"
                          : "border-border-subtle bg-canvas text-muted hover:text-foreground",
                      )}
                    >
                      {active ? <Check className="h-3 w-3" /> : null}
                      <span>{tech}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 4. Target Level, Question Count & Interview Language */}
          <Card>
            <CardHeader>
              <CardTitle>{dict.setup.step3}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <SegmentedTabs
                value={targetLevel}
                onChange={setTargetLevel}
                options={SENIORITY_ORDER.map((lvl) => ({
                  value: lvl,
                  label: SENIORITY_META[lvl].shortLabel[locale],
                }))}
              />

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {/* Interactive Question Count Selection (Preset buttons + slider) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span>{dict.setup.questionCountLabel}</span>
                    <Badge variant="emerald" data-testid="question-count-badge">
                      {formatLocalizedNumber(questionCount, locale)}
                    </Badge>
                  </div>

                  <div
                    className="grid grid-cols-4 gap-2"
                    role="radiogroup"
                    aria-label={dict.setup.questionCountLabel}
                  >
                    {ALLOWED_QUESTION_COUNTS.map((count) => {
                      const locked = isGuestDemo && count > MAX_GUEST_QUESTION_COUNT;
                      const active = questionCount === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={locked}
                          onClick={() => handleQuestionCountChange(count)}
                          className={cn(
                            "flex h-10 items-center justify-center gap-1 rounded-xl border text-xs font-bold transition-all",
                            locked
                              ? "border-border-subtle bg-surface-alt/50 text-muted/50 cursor-not-allowed"
                              : active
                                ? "border-brand bg-brand-soft text-brand-soft-foreground cursor-pointer"
                                : "border-border-subtle bg-canvas text-foreground hover:border-border-strong cursor-pointer",
                          )}
                        >
                          <span>{formatLocalizedNumber(count, locale)}</span>
                          {locked ? <Lock className="h-3 w-3" /> : null}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="range"
                    aria-label={dict.setup.questionCountLabel}
                    min={MIN_QUESTION_COUNT}
                    max={maxAllowedQuestions}
                    step={1}
                    value={questionCount}
                    onChange={(e) =>
                      handleQuestionCountChange(Number(e.target.value))
                    }
                    className="w-full accent-brand cursor-pointer"
                  />

                  <p className="text-[11px] text-muted">
                    {isGuestDemo
                      ? dict.setup.guestQuestionHint
                      : dict.setup.questionCountHint}
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-foreground">
                    {dict.setup.languageLabel}
                  </span>
                  <SegmentedTabs
                    value={interviewLang}
                    onChange={setInterviewLang}
                    options={[
                      { value: "en", label: "English" },
                      { value: "fa", label: "فارسی" },
                    ]}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Resume Card + Summary */}
        <div className="space-y-6 lg:col-span-4">
          <Card
            className={cn(
              mode === "RESUME_BASED" && !hasReadyResume
                ? "border-warn-text/50"
                : "",
            )}
          >
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-brand" />
                  {dict.setup.resumeTitle}
                </CardTitle>
                <Badge variant={mode === "RESUME_BASED" ? "warn" : "neutral"}>
                  {mode === "RESUME_BASED"
                    ? dict.common.required
                    : dict.common.optional}
                </Badge>
              </div>
              <CardDescription>
                {mode === "RESUME_BASED"
                  ? dict.setup.resumeRequiredHint
                  : dict.setup.resumeOptionalHint}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleResumeUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading || !isAuthenticated}
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-brand/50 bg-surface-alt/60 p-5 text-center transition-colors hover:bg-brand-soft/30 disabled:opacity-50 cursor-pointer"
              >
                <UploadCloud className="h-6 w-6 text-brand" />
                <span className="text-xs font-semibold text-foreground">
                  {uploading ? dict.setup.resumeUploading : dict.setup.resumeDrop}
                </span>
              </button>

              {!isAuthenticated ? (
                <p className="text-xs text-warn-text">
                  {dict.setup.resumeSignInNeeded}
                </p>
              ) : null}

              {resumes.length > 0 ? (
                <div className="space-y-2">
                  {resumes.map((r) => {
                    const selected = r.id === selectedResumeId;
                    const statusKey = (r.processingStatus ||
                      "PENDING") as ResumeProcessingStatus;
                    const isReady = statusKey === "COMPLETED";
                    return (
                      <div
                        key={r.id}
                        className={cn(
                          "rounded-xl border p-3 transition-colors",
                          selected
                            ? "border-brand bg-brand-soft/40"
                            : "border-border-subtle bg-canvas",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedResumeId(selected ? null : r.id);
                              setFormErrorCode(null);
                            }}
                            className="min-w-0 flex-1 text-start cursor-pointer"
                          >
                            <p className="truncate text-xs font-bold text-foreground">
                              {r.originalFileName}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant={
                                  isReady
                                    ? "emerald"
                                    : statusKey === "FAILED"
                                      ? "danger"
                                      : "warn"
                                }
                              >
                                {isReady ? (
                                  <CheckCircle2 className="h-3 w-3" />
                                ) : null}
                                {dict.setup.resumeStatus[statusKey] ??
                                  statusKey}
                              </Badge>
                              {r.atsScore !== null ? (
                                <Badge variant="neutral">
                                  {dict.setup.atsScore}:{" "}
                                  {formatLocalizedNumber(r.atsScore, locale)}/
                                  {formatLocalizedNumber(100, locale)}
                                </Badge>
                              ) : null}
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteResume(r.id)}
                            className="rounded-lg p-1.5 text-muted hover:bg-danger-bg hover:text-danger-text cursor-pointer"
                            aria-label={dict.setup.resumeDelete}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted">{dict.setup.resumeNone}</p>
              )}

              {activeResume && activeResume.atsSuggestions.length > 0 ? (
                <div className="rounded-xl border border-border-subtle bg-canvas p-3 space-y-1.5">
                  <p className="text-[11px] font-bold text-foreground">
                    {dict.setup.atsSuggestions}
                  </p>
                  <ul className="list-disc ps-4 space-y-1 text-[11px] text-muted">
                    {activeResume.atsSuggestions.slice(0, 3).map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                <span>{dict.setup.resumeDisclaimer}</span>
              </p>
            </CardContent>
          </Card>

          {/* Session Summary & Launch CTA */}
          <Card className="border-brand/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand" />
                {dict.setup.summaryTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">{dict.setup.modeLabel}</span>
                  <span className="font-bold text-foreground">
                    {dict.setup.modes[mode]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">{dict.dashboard.history.domain}</span>
                  <span className="font-bold text-foreground">
                    {activeDomain.shortName[locale]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">{dict.dashboard.history.level}</span>
                  <span className="font-bold text-foreground">
                    {SENIORITY_META[targetLevel].shortLabel[locale]}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">{dict.setup.questionCountLabel}</span>
                  <span className="font-bold text-foreground">
                    {formatLocalizedNumber(questionCount, locale)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-border-subtle bg-canvas p-3 space-y-1.5">
                <p className="text-[11px] font-bold text-foreground">
                  {dict.setup.evaluationFocus}
                </p>
                <ul className="space-y-1 text-[11px] text-muted">
                  {activeDomain.evaluationFocus[locale].map((focus) => (
                    <li key={focus} className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand shrink-0" />
                      <span>{focus}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {isResumeBasedBlocked ? (
                <div className="flex items-start gap-2 rounded-xl border border-warn-text/40 bg-warn-bg/40 p-3 text-xs text-warn-text">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {!isAuthenticated
                      ? dict.setup.resumeSignInNeeded
                      : dict.setup.resumeSelectPrompt}
                  </span>
                </div>
              ) : null}

              {formErrorText ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-danger-text/40 bg-danger-bg/40 p-3 text-xs text-danger-text"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formErrorText}</span>
                </div>
              ) : null}

              <Button
                size="lg"
                loading={launching}
                disabled={isResumeBasedBlocked}
                onClick={handleLaunchInterview}
                className="w-full"
              >
                <span>
                  {launching ? dict.setup.launching : dict.setup.launchBtn}
                </span>
                {!launching ? <ArrowIcon className="h-4 w-4" /> : null}
              </Button>

              <p className="text-[11px] leading-relaxed text-muted">
                {dict.common.privacyNotice}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
