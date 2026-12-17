"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  Flag,
  Lightbulb,
  PanelRightOpen,
  Send,
  StopCircle,
  User as UserIcon,
  WifiOff,
} from "lucide-react";
import { getDomainById } from "@/config/domains";
import { estimateInterviewMinutes } from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { Drawer } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { formatDuration, formatLocalizedNumber } from "@/lib/i18n";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import type { InterviewSessionStatus, Locale, SeniorityLevel } from "@/types";
import { cn } from "@/lib/utils";

export interface InterviewRoomMessage {
  id: string;
  role: "SYSTEM" | "ASSISTANT" | "USER";
  content: string;
  codeSnippet: string | null;
  orderIndex: number;
}

export interface InterviewRoomQuestion {
  id: string;
  questionText: string;
  topic: string;
  difficulty: SeniorityLevel;
  orderIndex: number;
}

export interface InterviewRoomSession {
  id: string;
  domain: string;
  techStack: string[];
  targetLevel: SeniorityLevel;
  mode: string;
  status: InterviewSessionStatus;
  language: Locale;
  questionCount: number;
  currentQuestionIndex: number;
  durationSeconds: number;
  assistedWithHints: boolean;
  hintsUsedCount: number;
  questions: InterviewRoomQuestion[];
  messages: InterviewRoomMessage[];
  hasReport: boolean;
}

interface SavedLocalSessionDraft {
  elapsedSeconds: number;
  draftAnswer: string;
  draftCode: string;
}

function getDraftStorageKey(sessionId: string): string {
  return `devdrill_interview_state_${sessionId}`;
}

function readSavedDraft(sessionId: string): SavedLocalSessionDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getDraftStorageKey(sessionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLocalSessionDraft>;
    return {
      elapsedSeconds:
        typeof parsed.elapsedSeconds === "number" &&
        Number.isFinite(parsed.elapsedSeconds) &&
        parsed.elapsedSeconds >= 0
          ? Math.floor(parsed.elapsedSeconds)
          : 0,
      draftAnswer:
        typeof parsed.draftAnswer === "string" ? parsed.draftAnswer : "",
      draftCode: typeof parsed.draftCode === "string" ? parsed.draftCode : "",
    };
  } catch {
    return null;
  }
}

function writeSavedDraft(
  sessionId: string,
  payload: SavedLocalSessionDraft,
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getDraftStorageKey(sessionId),
      JSON.stringify(payload),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function clearSavedDraft(sessionId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getDraftStorageKey(sessionId));
  } catch {
    // Ignore
  }
}

/**
 * Splits markdown content into plain text segments and fenced code blocks (always LTR).
 */
function renderFormattedContent(content: string) {
  const parts = content.split(/(```[\w-]*\n[\s\S]*?```)/g);
  return parts.map((segment, index) => {
    const match = segment.match(/^```([\w-]*)\n([\s\S]*?)```$/);
    if (match) {
      return (
        <CodeBlock
          key={index}
          language={match[1] || "ts"}
          code={match[2].trimEnd()}
          className="my-2.5"
        />
      );
    }
    if (!segment.trim()) return null;
    return (
      <p key={index} className="whitespace-pre-wrap text-sm leading-relaxed">
        {segment}
      </p>
    );
  });
}

export function InterviewRoomView({
  initialSession,
}: {
  initialSession: InterviewRoomSession;
}) {
  const router = useRouter();
  const { locale, dir, dict, toast } = useApp();

  const totalQuestions = Math.max(1, initialSession.questions.length);
  const totalAllocatedSeconds = estimateInterviewMinutes(totalQuestions) * 60;

  // Restore saved local state (survives refresh / browser crash / reconnect without resetting timer!)
  const [messages, setMessages] = useState<InterviewRoomMessage[]>(
    initialSession.messages,
  );
  const [currentIndex, setCurrentIndex] = useState(
    initialSession.currentQuestionIndex,
  );
  const [status, setStatus] = useState<InterviewSessionStatus>(
    initialSession.status,
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() =>
    Math.min(totalAllocatedSeconds, initialSession.durationSeconds),
  );
  const [assisted, setAssisted] = useState(initialSession.assistedWithHints);
  const [hintsEnabled, setHintsEnabled] = useState(false);
  const [activeHint, setActiveHint] = useState<{
    hint: string;
    keyConceptsToMention: string[];
  } | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);

  const [answer, setAnswer] = useState<string>("");
  const [codeSnippet, setCodeSnippet] = useState<string>("");
  const [showCodeEditor, setShowCodeEditor] = useState<boolean>(false);
  const [streamingReply, setStreamingReply] = useState("");
  const [sending, setSending] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const hydratedDraftRef = useRef(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef(elapsedSeconds);
  const answerRef = useRef(answer);
  const codeRef = useRef(codeSnippet);
  const finishingRef = useRef(false);
  const lastSyncedElapsedRef = useRef(initialSession.durationSeconds);

  useEffect(() => {
    elapsedRef.current = elapsedSeconds;
  }, [elapsedSeconds]);

  useEffect(() => {
    answerRef.current = answer;
    codeRef.current = codeSnippet;
  }, [answer, codeSnippet]);

  const domain = getDomainById(initialSession.domain);
  const completedCount = Math.min(currentIndex, totalQuestions);
  const displayStep = Math.min(currentIndex + 1, totalQuestions);
  const progressPct = Math.round(
    (Math.min(
      status === "COMPLETED" ? totalQuestions : Math.max(completedCount, displayStep - 1),
      totalQuestions,
    ) /
      totalQuestions) *
      100,
  );
  const remainingSeconds = Math.max(0, totalAllocatedSeconds - elapsedSeconds);
  const isLowTime = remainingSeconds > 0 && remainingSeconds <= 120;
  const isCriticalTime = remainingSeconds > 0 && remainingSeconds <= 30;

  // Hydrate saved local timer & unsaved draft safely after mount (prevents SSR hydration mismatch)
  useEffect(() => {
    const id = window.setTimeout(() => {
      const saved = readSavedDraft(initialSession.id);
      if (saved) {
        setElapsedSeconds((prev) =>
          Math.min(totalAllocatedSeconds, Math.max(prev, saved.elapsedSeconds)),
        );
        if (saved.draftAnswer) setAnswer(saved.draftAnswer);
        if (saved.draftCode) {
          setCodeSnippet(saved.draftCode);
          setShowCodeEditor(true);
        }
      }
      if (!navigator.onLine) {
        setIsOnline(false);
      }
      hydratedDraftRef.current = true;
    }, 0);
    return () => window.clearTimeout(id);
  }, [initialSession.id, totalAllocatedSeconds]);

  // Persist timer & unsaved draft to localStorage continuously (only after hydration completes)
  useEffect(() => {
    if (status !== "IN_PROGRESS" || !hydratedDraftRef.current) return;
    writeSavedDraft(initialSession.id, {
      elapsedSeconds,
      draftAnswer: answer,
      draftCode: codeSnippet,
    });
  }, [initialSession.id, status, elapsedSeconds, answer, codeSnippet]);

  const syncProgressToServer = useCallback(
    (seconds: number, useKeepalive = false) => {
      if (status !== "IN_PROGRESS") return;
      if (seconds <= lastSyncedElapsedRef.current) return;
      lastSyncedElapsedRef.current = seconds;
      void fetch(`/api/interview/${initialSession.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ durationSeconds: seconds }),
        keepalive: useKeepalive,
      }).catch(() => {
        // Allow retry on next heartbeat
        lastSyncedElapsedRef.current = Math.max(0, seconds - 1);
      });
    },
    [initialSession.id, status],
  );

  // Track browser online / offline status — pauses timer immediately when disconnected!
  useEffect(() => {
    function handleOffline() {
      setIsOnline(false);
    }
    function handleOnline() {
      setIsOnline(true);
      toast({ title: dict.interview.backOnlineToast, variant: "success" });
      syncProgressToServer(elapsedRef.current, false);
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [dict.interview.backOnlineToast, syncProgressToServer, toast]);

  // Save elapsed duration on tab hide / page unload so refresh or browser close never loses seconds
  useEffect(() => {
    if (status !== "IN_PROGRESS") return;

    function handleBeforeLeave() {
      writeSavedDraft(initialSession.id, {
        elapsedSeconds: elapsedRef.current,
        draftAnswer: answerRef.current,
        draftCode: codeRef.current,
      });
      syncProgressToServer(elapsedRef.current, true);
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        handleBeforeLeave();
      }
    }

    window.addEventListener("pagehide", handleBeforeLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", handleBeforeLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [initialSession.id, status, syncProgressToServer]);

  // Server heartbeat every 10s while online and active
  useEffect(() => {
    if (status !== "IN_PROGRESS" || !isOnline) return;
    const heartbeat = window.setInterval(() => {
      syncProgressToServer(elapsedRef.current, false);
    }, 10_000);
    return () => window.clearInterval(heartbeat);
  }, [status, isOnline, syncProgressToServer]);

  // Active countdown timer — PAUSES automatically while offline or evaluating!
  useEffect(() => {
    if (status !== "IN_PROGRESS" || !isOnline || evaluating) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) =>
        prev < totalAllocatedSeconds ? prev + 1 : prev,
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status, isOnline, evaluating, totalAllocatedSeconds]);

  // Auto-scroll to newest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingReply]);

  const handleFinishAndEvaluate = useCallback(
    async (options?: { reason?: "manual" | "timeout" | "completed" }) => {
      if (finishingRef.current) return;
      finishingRef.current = true;
      abortControllerRef.current?.abort();
      setEvaluating(true);
      router.prefetch(`/reports/${initialSession.id}`);

      try {
        // If timer expired mid-answer and user had typed text, save it silently first so it counts!
        if (
          options?.reason === "timeout" &&
          answerRef.current.trim().length > 0 &&
          !sending
        ) {
          await fetch(`/api/interview/${initialSession.id}/answer`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: answerRef.current.trim(),
              codeSnippet: codeRef.current.trim() || null,
              durationSeconds: elapsedRef.current,
              clientMessageId: `timeout-final-${initialSession.id}`,
            }),
          }).catch(() => undefined);
        }

        const res = await fetch(`/api/evaluation/${initialSession.id}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Idempotency-Key": `eval-${initialSession.id}`,
          },
          body: JSON.stringify({ durationSeconds: elapsedRef.current }),
        });
        const json = (await res.json().catch(() => null)) as {
          success?: boolean;
          errorCode?: string;
        } | null;

        if (!res.ok || !json?.success) {
          toast({
            title: getLocalizedErrorMessage(json?.errorCode, dict),
            variant: "error",
          });
          setEvaluating(false);
          finishingRef.current = false;
          return;
        }

        clearSavedDraft(initialSession.id);
        setStatus("COMPLETED");
        router.push(`/reports/${initialSession.id}`);
      } catch {
        toast({ title: dict.errors.networkError, variant: "error" });
        setEvaluating(false);
        finishingRef.current = false;
      }
    },
    [dict, initialSession.id, router, sending, toast],
  );

  // Auto-finish interview immediately when allocated countdown reaches 00:00!
  useEffect(() => {
    if (
      status === "IN_PROGRESS" &&
      isOnline &&
      !evaluating &&
      remainingSeconds === 0 &&
      !finishingRef.current
    ) {
      toast({
        title: dict.interview.timeExpiredAutoFinish,
        variant: "warning",
      });
      void handleFinishAndEvaluate({ reason: "timeout" });
    }
  }, [
    status,
    isOnline,
    evaluating,
    remainingSeconds,
    dict.interview.timeExpiredAutoFinish,
    handleFinishAndEvaluate,
    toast,
  ]);

  async function handleSendAnswer(e: FormEvent) {
    e.preventDefault();
    if (
      !answer.trim() ||
      sending ||
      evaluating ||
      !isOnline ||
      status !== "IN_PROGRESS"
    ) {
      return;
    }

    const candidateText = answer.trim();
    const candidateCode = codeSnippet.trim() || null;
    const isAnsweringLastQuestion = currentIndex >= totalQuestions - 1;

    const optimisticUserMsg: InterviewRoomMessage = {
      id: `local-${Date.now()}`,
      role: "USER",
      content: candidateText,
      codeSnippet: candidateCode,
      orderIndex: messages.length,
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setAnswer("");
    setCodeSnippet("");
    setActiveHint(null);
    setSending(true);
    setStreamingReply("");

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch(`/api/interview/${initialSession.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: candidateText,
          codeSnippet: candidateCode,
          durationSeconds: elapsedRef.current,
          clientMessageId: crypto.randomUUID(),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as {
          errorCode?: string;
        } | null;
        // Restore text so the user never loses their answer on error
        setAnswer(candidateText);
        if (candidateCode) setCodeSnippet(candidateCode);
        toast({
          title: getLocalizedErrorMessage(errJson?.errorCode, dict),
          variant: "error",
        });
        setSending(false);
        return;
      }

      const nextIdxHeader = res.headers.get("X-Next-Question-Index");
      const readyToEvaluateHeader = res.headers.get(
        "X-Interview-Ready-To-Evaluate",
      );

      if (nextIdxHeader !== null) {
        const parsedIdx = Number(nextIdxHeader);
        if (!Number.isNaN(parsedIdx)) setCurrentIndex(parsedIdx);
      } else if (isAnsweringLastQuestion) {
        setCurrentIndex(totalQuestions);
      }

      const allAnswered =
        readyToEvaluateHeader === "1" || isAnsweringLastQuestion;

      const reader = res.body?.getReader();
      let accumulated = "";
      if (reader) {
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          accumulated += chunk;
          setStreamingReply(accumulated);
        }
      }

      if (accumulated.trim()) {
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            role: "ASSISTANT",
            content: accumulated.trim(),
            codeSnippet: null,
            orderIndex: prev.length,
          },
        ]);
      }
      setStreamingReply("");
      setSending(false);
      abortControllerRef.current = null;

      // Mark final question checked & automatically finish + evaluate!
      if (allAnswered) {
        setCurrentIndex(totalQuestions);
        toast({
          title: dict.interview.allAnsweredAutoFinish,
          variant: "success",
        });
        window.setTimeout(() => {
          void handleFinishAndEvaluate({ reason: "completed" });
        }, 900);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setAnswer(candidateText);
        if (candidateCode) setCodeSnippet(candidateCode);
        toast({ title: dict.errors.networkError, variant: "error" });
      }
      setSending(false);
      abortControllerRef.current = null;
    }
  }

  async function handleRequestHint() {
    if (!isOnline) {
      toast({ title: dict.interview.offlineTitle, variant: "warning" });
      return;
    }
    setLoadingHint(true);
    try {
      const res = await fetch(`/api/interview/${initialSession.id}/hint`, {
        method: "POST",
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: { hint: string; keyConceptsToMention: string[] };
      } | null;
      if (!res.ok || !json?.success || !json.data) {
        toast({
          title: getLocalizedErrorMessage(json?.errorCode, dict),
          variant: "error",
        });
        return;
      }
      setAssisted(true);
      setActiveHint(json.data);
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
    } finally {
      setLoadingHint(false);
    }
  }

  const contextPanelContent = (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <SeniorityBadge level={initialSession.targetLevel} locale={locale} />
          {assisted ? (
            <Badge variant="warn">
              <AlertTriangle className="h-3 w-3" />
              {dict.interview.assistedBadge}
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {initialSession.techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] font-medium text-secondary"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      {/* Live Hints Card */}
      <div className="space-y-3 rounded-xl border border-border-subtle bg-canvas p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Lightbulb className="h-4 w-4 text-amber-400" />
            {dict.interview.liveHintsTitle}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={hintsEnabled}
            onClick={() => setHintsEnabled((prev) => !prev)}
            className={cn(
              "h-6 w-11 cursor-pointer rounded-full p-0.5 transition-colors",
              hintsEnabled
                ? "bg-brand"
                : "border border-border-subtle bg-surface-alt",
            )}
          >
            <span
              className={cn(
                "block h-5 w-5 rounded-full bg-white transition-transform",
                hintsEnabled
                  ? "translate-x-5 rtl:-translate-x-5"
                  : "translate-x-0",
              )}
            />
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-muted">
          {dict.interview.liveHintsWarning}
        </p>

        {hintsEnabled &&
        status === "IN_PROGRESS" &&
        currentIndex < totalQuestions ? (
          <Button
            size="sm"
            variant="secondary"
            loading={loadingHint}
            disabled={!isOnline || evaluating}
            onClick={handleRequestHint}
            className="w-full"
          >
            {loadingHint
              ? dict.interview.hintLoading
              : dict.interview.requestHint}
          </Button>
        ) : null}

        {activeHint ? (
          <div className="space-y-2 rounded-lg border border-warn-text/30 bg-warn-bg/40 p-3 text-xs">
            <p className="break-words leading-relaxed text-foreground">
              {activeHint.hint}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {activeHint.keyConceptsToMention.map((c) => (
                <Badge key={c} variant="warn" wrap>
                  <span className="min-w-0 break-words">{c}</span>
                </Badge>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Interview Question Roadmap with Custom Tooltips */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
          {dict.interview.questionsList}
        </h3>
        <div className="space-y-2">
          {initialSession.questions.map((q, idx) => {
            const state =
              status === "COMPLETED" || idx < currentIndex
                ? "done"
                : idx === currentIndex
                  ? "active"
                  : "upcoming";
            const fullLabel = `${formatLocalizedNumber(idx + 1, locale)}. ${q.topic}`;
            return (
              <div
                key={q.id}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-2.5 text-xs transition-colors",
                  state === "active"
                    ? "border-brand bg-brand-soft/50"
                    : state === "done"
                      ? "border-brand/30 bg-brand-soft/20"
                      : "border-border-subtle bg-canvas",
                )}
              >
                {state === "done" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                ) : (
                  <Circle
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0",
                      state === "active" ? "text-brand" : "text-muted/50",
                    )}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <Tooltip content={fullLabel} className="w-full">
                    <p className="truncate font-semibold text-foreground">
                      {fullLabel}
                    </p>
                  </Tooltip>
                  <p className="text-[10px] text-muted">
                    {state === "done"
                      ? dict.interview.stepDone
                      : state === "active"
                        ? dict.interview.stepActive
                        : dict.interview.stepUpcoming}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100vh-2rem)] flex-col gap-4 lg:h-[calc(100vh-3.5rem)]">
      {/* Offline Pause Banner */}
      {!isOnline && status === "IN_PROGRESS" ? (
        <div
          role="alert"
          className="flex shrink-0 items-start gap-3 rounded-2xl border border-warn-text/45 bg-warn-bg/50 px-4 py-3 text-xs text-warn-text shadow-sm"
        >
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-0.5">
            <p className="font-extrabold">{dict.interview.offlineTitle}</p>
            <p className="opacity-90">{dict.interview.offlineDesc}</p>
          </div>
        </div>
      ) : null}

      {/* Top Distraction-Free Session Header */}
      <Card className="flex shrink-0 flex-wrap items-center justify-between gap-3 p-3.5 sm:px-5">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-2 w-2 shrink-0 rounded-full",
                isOnline ? "animate-pulse bg-brand" : "bg-warn-text",
              )}
            />
            <Tooltip
              content={`${domain.name[locale]} · ${initialSession.techStack.join(", ")}`}
              side="bottom"
            >
              <h1 className="truncate text-sm font-extrabold text-foreground sm:text-base">
                {domain.name[locale]} ·{" "}
                {initialSession.techStack.slice(0, 3).join(", ")}
              </h1>
            </Tooltip>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span>
              {dict.interview.progress}{" "}
              {formatLocalizedNumber(displayStep, locale)} {dict.interview.of}{" "}
              {formatLocalizedNumber(totalQuestions, locale)}
            </span>
            <div className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-surface-alt sm:block">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${Math.max(progressPct, 8)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Countdown Timer Pill */}
          <Tooltip content={dict.interview.timeRemaining} side="bottom">
            <div
              dir="ltr"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-extrabold tabular-nums transition-colors",
                !isOnline
                  ? "border-warn-text/50 bg-warn-bg/40 text-warn-text"
                  : isCriticalTime
                    ? "animate-pulse border-danger-text/60 bg-danger-bg/50 text-danger-text"
                    : isLowTime
                      ? "border-warn-text/50 bg-warn-bg/40 text-warn-text"
                      : "border-border-subtle bg-canvas text-foreground",
              )}
            >
              <Clock
                className={cn(
                  "h-3.5 w-3.5",
                  isCriticalTime
                    ? "text-danger-text"
                    : isLowTime || !isOnline
                      ? "text-warn-text"
                      : "text-brand",
                )}
              />
              <span>{formatDuration(remainingSeconds, locale)}</span>
            </div>
          </Tooltip>

          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileDrawerOpen(true)}
          >
            <PanelRightOpen className="h-4 w-4" />
            <span className="hidden sm:inline">{dict.interview.mobileInfo}</span>
          </Button>

          {status === "COMPLETED" || initialSession.hasReport ? (
            <Link href={`/reports/${initialSession.id}`}>
              <Button size="sm">{dict.interview.viewFinalReport}</Button>
            </Link>
          ) : (
            <Button
              size="sm"
              variant="danger"
              loading={evaluating}
              disabled={!isOnline}
              onClick={() => void handleFinishAndEvaluate({ reason: "manual" })}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>
                {evaluating
                  ? dict.interview.evaluating
                  : dict.interview.finishAndEvaluate}
              </span>
            </Button>
          )}
        </div>
      </Card>

      {/* Main Split Workspace: Chat (70%) + Session Context Sidebar (30%) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="flex min-h-0 flex-col overflow-hidden lg:col-span-8">
          {/* Messages Feed — User ALWAYS on Physical RIGHT, AI ALWAYS on Physical LEFT */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {messages.map((msg) => {
              const isUser = msg.role === "USER";
              return (
                <div
                  key={msg.id}
                  dir="ltr"
                  className={cn(
                    "flex items-start gap-3",
                    isUser ? "justify-end" : "justify-start",
                  )}
                >
                  {!isUser ? (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-alt text-foreground">
                      <Bot className="h-4 w-4 text-brand" />
                    </div>
                  ) : null}

                  <div
                    dir={dir}
                    className={cn(
                      "max-w-[85%] space-y-2 rounded-2xl border p-4 text-start",
                      isUser
                        ? "border-brand/35 bg-brand-soft/35 text-foreground"
                        : "border-border-subtle bg-canvas text-foreground",
                    )}
                  >
                    <p
                      className={cn(
                        "text-[11px] font-bold uppercase tracking-wider",
                        isUser ? "text-brand" : "text-muted",
                      )}
                    >
                      {isUser
                        ? dict.interview.you
                        : dict.interview.aiInterviewer}
                    </p>
                    <div>{renderFormattedContent(msg.content)}</div>
                    {msg.codeSnippet ? (
                      <CodeBlock code={msg.codeSnippet} language="ts" />
                    ) : null}
                  </div>

                  {isUser ? (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand/40 bg-brand-soft text-brand">
                      <UserIcon className="h-4 w-4" />
                    </div>
                  ) : null}
                </div>
              );
            })}

            {streamingReply ? (
              <div dir="ltr" className="flex items-start justify-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-alt text-brand">
                  <Bot className="h-4 w-4 animate-pulse" />
                </div>
                <div
                  dir={dir}
                  className="max-w-[85%] space-y-2 rounded-2xl border border-brand/30 bg-canvas p-4 text-start"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand">
                    {dict.interview.aiInterviewer}
                  </p>
                  <div>{renderFormattedContent(streamingReply)}</div>
                </div>
              </div>
            ) : null}

            <div ref={chatEndRef} />
          </div>

          {/* Answer Composer */}
          {status === "IN_PROGRESS" ? (
            <form
              onSubmit={handleSendAnswer}
              className="shrink-0 space-y-3 border-t border-border-subtle bg-surface-alt/50 p-3.5 sm:p-4"
            >
              <Textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={dict.interview.answerPlaceholder}
                disabled={sending || evaluating}
                className="min-h-[84px] max-h-44"
              />

              {showCodeEditor ? (
                <textarea
                  dir="ltr"
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  placeholder={dict.interview.codePlaceholder}
                  disabled={sending || evaluating}
                  className="code-ltr min-h-[100px] w-full rounded-xl border border-code-border bg-code-bg p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-brand focus:outline-none"
                />
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={showCodeEditor ? "primary" : "outline"}
                    onClick={() => setShowCodeEditor((prev) => !prev)}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>{dict.interview.codeToggle}</span>
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  {sending ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => abortControllerRef.current?.abort()}
                    >
                      <StopCircle className="h-3.5 w-3.5" />
                      <span>{dict.common.cancel}</span>
                    </Button>
                  ) : null}
                  <Button
                    type="submit"
                    size="sm"
                    loading={sending}
                    disabled={!answer.trim() || evaluating || !isOnline}
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      {sending
                        ? dict.interview.sending
                        : dict.interview.sendAnswer}
                    </span>
                  </Button>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-brand-soft/40 p-4">
              <p className="text-xs font-semibold text-foreground">
                {dict.interview.completedBanner}
              </p>
              <Link href={`/reports/${initialSession.id}`}>
                <Button size="sm">{dict.interview.viewFinalReport}</Button>
              </Link>
            </div>
          )}
        </Card>

        {/* Desktop Session Context Panel */}
        <Card className="hidden overflow-y-auto p-5 lg:col-span-4 lg:block">
          <h2 className="mb-4 text-sm font-bold text-foreground">
            {dict.interview.contextTitle}
          </h2>
          {contextPanelContent}
        </Card>
      </div>

      {/* Mobile Session Info Drawer */}
      <Drawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title={dict.interview.contextTitle}
      >
        {contextPanelContent}
      </Drawer>
    </div>
  );
}
