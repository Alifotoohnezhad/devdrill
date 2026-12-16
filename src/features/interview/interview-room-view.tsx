"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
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
  Mic,
  MicOff,
  PanelRightOpen,
  Send,
  StopCircle,
  User as UserIcon,
} from "lucide-react";
import { getDomainById } from "@/config/domains";
import { useApp } from "@/components/providers/app-providers";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { Drawer } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { formatDuration, formatLocalizedNumber } from "@/lib/i18n";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import type { InterviewSessionStatus, Locale, SeniorityLevel } from "@/types";
import { cn } from "@/lib/utils";

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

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
  const { locale, dict, toast } = useApp();

  const [messages, setMessages] = useState<InterviewRoomMessage[]>(
    initialSession.messages,
  );
  const [currentIndex, setCurrentIndex] = useState(
    initialSession.currentQuestionIndex,
  );
  const [status, setStatus] = useState<InterviewSessionStatus>(
    initialSession.status,
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(
    initialSession.durationSeconds,
  );
  const [assisted, setAssisted] = useState(initialSession.assistedWithHints);
  const [hintsEnabled, setHintsEnabled] = useState(false);
  const [activeHint, setActiveHint] = useState<{
    hint: string;
    keyConceptsToMention: string[];
  } | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);

  const [answer, setAnswer] = useState("");
  const [showCodeEditor, setShowCodeEditor] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [streamingReply, setStreamingReply] = useState("");
  const [sending, setSending] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const voiceSupported = useSyncExternalStore(
    () => () => undefined,
    () => {
      const win = window as SpeechWindow;
      return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    },
    () => false,
  );
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const domain = getDomainById(initialSession.domain);
  const totalQuestions = Math.max(1, initialSession.questions.length);
  const displayStep = Math.min(currentIndex + 1, totalQuestions);
  const progressPct = Math.round((displayStep / totalQuestions) * 100);

  // Live session timer while active
  useEffect(() => {
    if (status !== "IN_PROGRESS") return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [status]);

  // Auto-scroll to newest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingReply]);

  function toggleVoiceInput() {
    if (!voiceSupported) {
      toast({ title: dict.interview.voiceUnsupported, variant: "warning" });
      return;
    }

    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const win = window as SpeechWindow;
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) return;

    const recognition = new SpeechCtor();
    recognition.lang = initialSession.language === "fa" ? "fa-IR" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += `${event.results[i][0].transcript} `;
      }
      setAnswer((prev) => `${prev}${prev ? " " : ""}${transcript.trim()}`);
    };
    recognition.onerror = () => {
      setRecording(false);
    };
    recognition.onend = () => {
      setRecording(false);
    };
    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
  }

  async function handleSendAnswer(e: FormEvent) {
    e.preventDefault();
    if (!answer.trim() || sending || status !== "IN_PROGRESS") return;

    const candidateText = answer.trim();
    const candidateCode = codeSnippet.trim() || null;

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
          durationSeconds: elapsedSeconds,
          clientMessageId: crypto.randomUUID(),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as {
          errorCode?: string;
        } | null;
        toast({
          title: getLocalizedErrorMessage(errJson?.errorCode, dict),
          variant: "error",
        });
        setSending(false);
        return;
      }

      const nextIdxHeader = res.headers.get("X-Next-Question-Index");
      if (nextIdxHeader !== null) {
        const parsedIdx = Number(nextIdxHeader);
        if (!Number.isNaN(parsedIdx)) setCurrentIndex(parsedIdx);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setSending(false);
        return;
      }

      const decoder = new TextDecoder();
      let accumulated = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;
        setStreamingReply(accumulated);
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
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        toast({ title: dict.errors.networkError, variant: "error" });
      }
    } finally {
      setSending(false);
      abortControllerRef.current = null;
    }
  }

  async function handleRequestHint() {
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

  async function handleFinishAndEvaluate() {
    abortControllerRef.current?.abort();
    setEvaluating(true);
    router.prefetch(`/reports/${initialSession.id}`);
    try {
      const res = await fetch(`/api/evaluation/${initialSession.id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": `eval-${initialSession.id}`,
        },
        body: JSON.stringify({ durationSeconds: elapsedSeconds }),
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
        return;
      }

      setStatus("COMPLETED");
      router.push(`/reports/${initialSession.id}`);
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
      setEvaluating(false);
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
      <div className="rounded-xl border border-border-subtle bg-canvas p-3.5 space-y-3">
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
              "h-6 w-11 rounded-full transition-colors p-0.5 cursor-pointer",
              hintsEnabled ? "bg-brand" : "bg-surface-alt border border-border-subtle",
            )}
          >
            <span
              className={cn(
                "block h-5 w-5 rounded-full bg-white transition-transform",
                hintsEnabled ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0",
              )}
            />
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-muted">
          {dict.interview.liveHintsWarning}
        </p>

        {hintsEnabled && status === "IN_PROGRESS" ? (
          <Button
            size="sm"
            variant="secondary"
            loading={loadingHint}
            onClick={handleRequestHint}
            className="w-full"
          >
            {loadingHint ? dict.interview.hintLoading : dict.interview.requestHint}
          </Button>
        ) : null}

        {activeHint ? (
          <div className="rounded-lg border border-warn-text/30 bg-warn-bg/40 p-3 space-y-2 text-xs">
            <p className="break-words text-foreground leading-relaxed">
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

      {/* Interview Question Roadmap */}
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
            return (
              <div
                key={q.id}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border p-2.5 text-xs",
                  state === "active"
                    ? "border-brand bg-brand-soft/50"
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
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">
                    {formatLocalizedNumber(idx + 1, locale)}. {q.topic}
                  </p>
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
    <div className="flex flex-col gap-4 h-[calc(100vh-2rem)] lg:h-[calc(100vh-3.5rem)]">
      {/* Top Distraction-Free Session Header */}
      <Card className="p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-brand animate-pulse" />
            <h1 className="truncate text-sm font-extrabold text-foreground sm:text-base">
              {domain.name[locale]} · {initialSession.techStack.slice(0, 3).join(", ")}
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span>
              {dict.interview.progress}{" "}
              {formatLocalizedNumber(displayStep, locale)} {dict.interview.of}{" "}
              {formatLocalizedNumber(totalQuestions, locale)}
            </span>
            <div className="hidden sm:block h-1.5 w-28 overflow-hidden rounded-full bg-surface-alt">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            dir="ltr"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-3 py-1.5 font-mono text-xs font-bold text-foreground"
          >
            <Clock className="h-3.5 w-3.5 text-brand" />
            <span>{formatDuration(elapsedSeconds, locale)}</span>
          </div>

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
              onClick={handleFinishAndEvaluate}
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
        <Card className="flex min-h-0 flex-col lg:col-span-8 overflow-hidden">
          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === "USER";
              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex gap-3",
                    isUser ? "flex-row-reverse" : "flex-row",
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                      isUser
                        ? "border-brand/40 bg-brand-soft text-brand"
                        : "border-border-subtle bg-surface-alt text-foreground",
                    )}
                  >
                    {isUser ? (
                      <UserIcon className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4 text-brand" />
                    )}
                  </div>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl border p-4 space-y-2",
                      isUser
                        ? "border-brand/30 bg-brand-soft/35 text-foreground"
                        : "border-border-subtle bg-canvas text-foreground",
                    )}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                      {isUser
                        ? dict.interview.you
                        : dict.interview.aiInterviewer}
                    </p>
                    <div>{renderFormattedContent(msg.content)}</div>
                    {msg.codeSnippet ? (
                      <CodeBlock code={msg.codeSnippet} language="ts" />
                    ) : null}
                  </div>
                </div>
              );
            })}

            {streamingReply ? (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-alt text-brand">
                  <Bot className="h-4 w-4 animate-pulse" />
                </div>
                <div className="max-w-[85%] rounded-2xl border border-brand/30 bg-canvas p-4 space-y-2">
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
              className="border-t border-border-subtle bg-surface-alt/50 p-3.5 sm:p-4 space-y-3 shrink-0"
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
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={showCodeEditor ? "primary" : "outline"}
                    onClick={() => setShowCodeEditor((prev) => !prev)}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>{dict.interview.codeToggle}</span>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant={recording ? "danger" : "outline"}
                    onClick={toggleVoiceInput}
                    title={dict.interview.voiceNotice}
                  >
                    {recording ? (
                      <>
                        <MicOff className="h-3.5 w-3.5" />
                        <span>{dict.interview.voiceStop}</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5" />
                        <span>{dict.interview.voiceStart}</span>
                      </>
                    )}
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
                    disabled={!answer.trim() || evaluating}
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

              {voiceSupported ? (
                <p className="text-[10px] text-muted">
                  {dict.interview.voiceNotice}
                </p>
              ) : null}
            </form>
          ) : (
            <div className="border-t border-border-subtle bg-brand-soft/40 p-4 flex flex-wrap items-center justify-between gap-3">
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
        <Card className="hidden lg:block lg:col-span-4 overflow-y-auto p-5">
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
