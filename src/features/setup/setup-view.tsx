"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Info,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { getDomainById, isDomainId } from "@/config/domains";
import {
  computeMultiDomainWeights,
  getTaxonomyCatalog,
} from "@/config/taxonomy";
import {
  MAX_GUEST_QUESTION_COUNT,
  MAX_QUESTION_COUNT,
  MIN_QUESTION_COUNT,
  SENIORITY_META,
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
import { ExperienceLevelSelector } from "@/features/setup/experience-level-selector";
import { QuestionCountSelector } from "@/features/setup/question-count-selector";
import { SelectedSkillsSummary } from "@/features/setup/selected-skills-summary";
import {
  SkillStudioModal,
  type SkillSelectionMap,
} from "@/features/setup/skill-studio-modal";
import { formatLocalizedNumber } from "@/lib/i18n";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import type {
  DomainId,
  InterviewMode,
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

function buildDefaultSelectionForDomain(domainId: DomainId): SkillSelectionMap {
  const catalog = getTaxonomyCatalog();
  const domain = catalog.domains.find((d) => d.id === domainId);
  if (!domain) return {};

  const map: SkillSelectionMap = {};
  const defaultLower = new Set(domain.defaultStacks.map((s) => s.toLowerCase()));

  for (const group of domain.groups) {
    for (const item of group.items) {
      if (defaultLower.has(item.name.toLowerCase())) {
        map[item.slug] = domainId;
      }
    }
  }

  // Ensure at least 3 skills are selected from the domain if defaults didn't match exact names
  if (Object.keys(map).length === 0) {
    for (const group of domain.groups) {
      for (const item of group.items) {
        if (Object.keys(map).length >= 4) break;
        map[item.slug] = domainId;
      }
    }
  }
  return map;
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
  const catalog = useMemo(() => getTaxonomyCatalog(), []);

  const urlDomain = searchParams.get("domain");
  const isGuestDemo = !isAuthenticated || searchParams.get("demo") === "1";

  const initialDomainId: DomainId =
    urlDomain && isDomainId(urlDomain) ? urlDomain : defaultDomain;

  const firstReadyResume =
    initialResumes.find((r) => r.processingStatus === "COMPLETED") ?? null;

  const [mode, setMode] = useState<InterviewMode>("STANDARD");
  const [selectedSkills, setSelectedSkills] = useState<SkillSelectionMap>(() =>
    buildDefaultSelectionForDomain(initialDomainId),
  );
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioFocusDomain, setStudioFocusDomain] = useState<DomainId | null>(
    initialDomainId,
  );
  const [targetLevel, setTargetLevel] = useState<SeniorityLevel>("MID_LEVEL");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [resumes, setResumes] = useState<ResumeSummaryItem[]>(initialResumes);
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(
    firstReadyResume?.id ?? null,
  );
  const [formErrorCode, setFormErrorCode] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [launching, setLaunching] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derive grouped domain -> skill names & weights cleanly from canonical selection map
  const {
    primaryDomainId,
    secondaryDomains,
    selectedSkillsByDomain,
    flatTechStack,
    domainWeights,
  } = useMemo(() => {
    const byDomain: Record<string, string[]> = {};
    const names: string[] = [];

    for (const [slug, domId] of Object.entries(selectedSkills)) {
      const skill = catalog.skillsBySlug[slug];
      if (!skill) continue;
      if (!byDomain[domId]) byDomain[domId] = [];
      byDomain[domId].push(skill.name);
      names.push(skill.name);
    }

    const orderedDomains = Object.entries(byDomain).sort(
      (a, b) => b[1].length - a[1].length,
    );
    const primary: DomainId =
      (orderedDomains[0]?.[0] as DomainId | undefined) ?? initialDomainId;
    const secondary = orderedDomains
      .slice(1)
      .map(([domId]) => domId as DomainId);

    const weights = computeMultiDomainWeights(byDomain, questionCount);

    return {
      primaryDomainId: primary,
      secondaryDomains: secondary,
      selectedSkillsByDomain: byDomain,
      flatTechStack: names,
      domainWeights: weights,
    };
  }, [selectedSkills, catalog.skillsBySlug, initialDomainId, questionCount]);

  const activeDomain = getDomainById(primaryDomainId);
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
    if (
      nextMode === "STANDARD" &&
      activeResume &&
      activeResume.processingStatus !== "COMPLETED"
    ) {
      setSelectedResumeId(null);
    }
  }

  function handleQuestionCountChange(nextCount: number) {
    const clamped = Math.max(
      MIN_QUESTION_COUNT,
      Math.min(maxAllowedQuestions, Math.round(nextCount)),
    );
    setQuestionCount(clamped);
    setFormErrorCode(null);
  }

  function handleRemoveDomain(domId: DomainId) {
    setSelectedSkills((prev) => {
      const next: SkillSelectionMap = {};
      for (const [slug, d] of Object.entries(prev)) {
        if (d !== domId) next[slug] = d;
      }
      return next;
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
      formData.append("domain", primaryDomainId);
      formData.append("locale", locale);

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

    if (flatTechStack.length === 0) {
      setFormErrorCode("VALIDATION_ERROR");
      toast({ title: dict.setup.skillStudio.emptyValidation, variant: "warning" });
      return;
    }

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
          domain: primaryDomainId,
          secondaryDomains,
          selectedSkillsByDomain,
          techStack: flatTechStack,
          targetLevel,
          mode,
          questionCount,
          resumeId: effectiveResumeId,
          // Interview language automatically follows active Settings / UI language
          language: locale,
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
  const isLaunchDisabled = isResumeBasedBlocked || flatTechStack.length === 0;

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
                    "cursor-pointer space-y-2 rounded-2xl border p-4 text-start transition-all",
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
                    "cursor-pointer space-y-2 rounded-2xl border p-4 text-start transition-all",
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

          {/* 2. C+ Compact Selected Domains & Skills Summary (Opens 2-Pane Skill Studio) */}
          <SelectedSkillsSummary
            selectedSkills={selectedSkills}
            onOpenStudio={(focusDom) => {
              setStudioFocusDomain(focusDom ?? primaryDomainId);
              setStudioOpen(true);
            }}
            onRemoveDomain={handleRemoveDomain}
          />

          {/* 3. Clean 8-Level Experience Selector */}
          <ExperienceLevelSelector
            value={targetLevel}
            onChange={setTargetLevel}
          />

          {/* 4. Clean Question Count Selector (duration badge in header only) */}
          <QuestionCountSelector
            value={questionCount}
            isGuestDemo={isGuestDemo}
            onChange={handleQuestionCountChange}
          />
        </div>

        {/* Right Column: Resume Card (Preserved) + Session Summary */}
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
                className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-brand/50 bg-surface-alt/60 p-5 text-center transition-colors hover:bg-brand-soft/30 disabled:opacity-50"
              >
                <UploadCloud className="h-6 w-6 text-brand" />
                <span className="text-xs font-semibold text-foreground">
                  {uploading ? dict.setup.resumeUploading : dict.setup.resumeDrop}
                </span>
              </button>

              <p className="text-[11px] leading-relaxed text-muted">
                {dict.setup.resumeBilingualNote}
              </p>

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
                            className="min-w-0 flex-1 cursor-pointer text-start"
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
                            className="cursor-pointer rounded-lg p-1.5 text-muted hover:bg-danger-bg hover:text-danger-text"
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
                <div className="space-y-1.5 rounded-xl border border-border-subtle bg-canvas p-3">
                  <p className="text-[11px] font-bold text-foreground">
                    {dict.setup.atsSuggestions}
                  </p>
                  <ul className="list-disc space-y-1 ps-4 text-[11px] text-muted">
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

          {/* Session Summary & Multi-Domain Blueprint */}
          <Card className="border-brand/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand" />
                {dict.setup.summaryTitle}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">{dict.setup.modeLabel}</span>
                  <span className="font-bold text-foreground">
                    {dict.setup.modes[mode]}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">
                    {dict.dashboard.history.domain}
                  </span>
                  <span className="font-bold text-foreground">
                    {secondaryDomains.length > 0
                      ? `${activeDomain.shortName[locale]} (+${formatLocalizedNumber(secondaryDomains.length, locale)})`
                      : activeDomain.shortName[locale]}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">
                    {dict.dashboard.history.level}
                  </span>
                  <span className="font-bold text-foreground">
                    {SENIORITY_META[targetLevel].shortLabel[locale]}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted">
                    {dict.setup.questionCountLabel}
                  </span>
                  <span className="font-bold text-foreground">
                    {formatLocalizedNumber(questionCount, locale)}
                  </span>
                </div>
              </div>

              {/* Multi-domain question weighting breakdown */}
              {domainWeights.length > 1 ? (
                <div className="space-y-2 rounded-xl border border-border-subtle bg-canvas p-3">
                  <p className="text-[11px] font-bold text-foreground">
                    {dict.setup.domainShareLabel}
                  </p>
                  <div className="space-y-2">
                    {domainWeights.map((w) => {
                      const d = getDomainById(w.domainId);
                      return (
                        <div key={w.domainId} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="truncate font-semibold text-secondary">
                              {d.shortName[locale]}
                            </span>
                            <span className="shrink-0 font-bold text-brand">
                              {formatLocalizedNumber(w.weightPercent, locale)}% (
                              {formatLocalizedNumber(
                                w.allocatedQuestions,
                                locale,
                              )}{" "}
                              {dict.setup.questionsShortUnit})
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-alt">
                            <div
                              className="h-full rounded-full bg-brand transition-all"
                              style={{ width: `${w.weightPercent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 rounded-xl border border-border-subtle bg-canvas p-3">
                  <p className="text-[11px] font-bold text-foreground">
                    {dict.setup.evaluationFocus}
                  </p>
                  <ul className="space-y-1 text-[11px] text-muted">
                    {activeDomain.evaluationFocus[locale].map((focus) => (
                      <li key={focus} className="flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                        <span>{focus}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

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
                disabled={isLaunchDisabled}
                onClick={handleLaunchInterview}
                className="w-full"
              >
                <span>
                  {launching ? dict.setup.launching : dict.setup.launchBtn}
                </span>
                {!launching ? <ArrowIcon className="h-4 w-4" /> : null}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Reusable C+ 2-Pane Skill Studio Modal */}
      <SkillStudioModal
        open={studioOpen}
        initialFocusDomainId={studioFocusDomain}
        selectedSkills={selectedSkills}
        onClose={() => setStudioOpen(false)}
        onConfirm={(nextSelection) => {
          setSelectedSkills(nextSelection);
          setStudioOpen(false);
          setFormErrorCode(null);
        }}
      />
    </div>
  );
}
