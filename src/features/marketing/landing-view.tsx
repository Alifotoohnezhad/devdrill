"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { FEATURED_LANDING_DOMAINS } from "@/config/domains";
import { CORE_SENIORITY_LADDER, SENIORITY_META } from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { formatLocalizedNumber } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SAMPLE_PREVIEW_CODE = `useEffect(() => {
  const controller = new AbortController();
  const timer = setTimeout(async () => {
    try {
      const res = await fetch(\`/api/search?q=\${encodeURIComponent(query)}\`, {
        signal: controller.signal,
      });
      setResults(await res.json());
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError("Request failed");
    }
  }, 250);
  return () => {
    clearTimeout(timer);
    controller.abort();
  };
}, [query]);`;

export function LandingView({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const { locale, dir, dict } = useApp();
  const [selectedDomainId, setSelectedDomainId] = useState<string>("fullstack");
  const [showPreviewCode, setShowPreviewCode] = useState(true);

  const selectedDomain =
    FEATURED_LANDING_DOMAINS.find((d) => d.id === selectedDomainId) ??
    FEATURED_LANDING_DOMAINS[2];

  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;
  const featureIcons = [Layers, Award, FileText, Target];

  const sampleMetrics = [
    { label: dict.dashboard.charts.technicalAccuracy, score: 88 },
    { label: dict.dashboard.charts.problemSolving, score: 84 },
    { label: dict.dashboard.charts.codeQuality, score: 82 },
    { label: dict.dashboard.charts.communication, score: 90 },
  ];

  return (
    <div className="min-h-screen bg-canvas text-foreground flex flex-col">
      <MarketingNavbar isAuthenticated={isAuthenticated} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border-subtle">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-80 max-w-4xl rounded-full bg-brand/10 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
            <div className="space-y-6 lg:col-span-6">
              <Badge variant="emerald" className="py-1 px-3 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {dict.landing.badge}
              </Badge>

              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:leading-[1.14]">
                <span className="block">{dict.landing.h1Line1}</span>
                <span className="mt-1 block text-brand">
                  {dict.landing.h1Line2}
                </span>
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                {dict.landing.sub}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href={isAuthenticated ? "/setup" : "/register"}>
                  <Button size="lg">
                    <span>{dict.landing.ctaPrimary}</span>
                    <ArrowIcon className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/setup?demo=1">
                  <Button variant="secondary" size="lg">
                    <Zap className="h-4 w-4 text-brand" />
                    <span>{dict.landing.ctaDemo}</span>
                  </Button>
                </Link>
              </div>

              <div className="flex items-center gap-2.5 pt-2 text-xs text-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
                <span>{dict.landing.trust}</span>
              </div>
            </div>

            {/* Interactive Interview Preview Card */}
            <div className="lg:col-span-6">
              <Card className="overflow-hidden border-brand/25 shadow-[var(--shadow-glow)]">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface-alt/70 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand animate-pulse" />
                    <span className="text-xs font-semibold text-foreground">
                      {dict.landing.previewHead}
                    </span>
                  </div>
                  <Badge variant="emerald">{dict.landing.previewScore}</Badge>
                </div>

                <CardContent className="space-y-4 p-5">
                  {/* AI Prompt */}
                  <div className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                        {dict.interview.aiInterviewer}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPreviewCode((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface px-2 py-0.5 text-[11px] font-medium text-muted hover:text-foreground cursor-pointer"
                      >
                        <Code2 className="h-3 w-3 text-brand" />
                        <span>
                          {showPreviewCode
                            ? dict.interview.hideCode
                            : dict.interview.showCode}
                        </span>
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-foreground sm:text-sm">
                      {dict.landing.previewQ}
                    </p>
                  </div>

                  {/* Candidate Answer */}
                  <div className="rounded-xl border border-brand/30 bg-brand-soft/40 p-4 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-soft-foreground">
                      {dict.interview.you}
                    </span>
                    <p className="text-xs leading-relaxed text-foreground sm:text-sm">
                      {dict.landing.previewA}
                    </p>
                  </div>

                  {showPreviewCode ? (
                    <CodeBlock code={SAMPLE_PREVIEW_CODE} language="tsx" />
                  ) : null}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center space-y-3">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {dict.landing.featuresTitle}
            </h2>
            <p className="text-sm text-muted sm:text-base">
              {dict.landing.featuresSub}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {dict.landing.features.map((feat, idx) => {
              const Icon = featureIcons[idx] ?? Sparkles;
              return (
                <Card key={feat.title} className="p-5 hover:border-brand/40 transition-colors">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-foreground">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {feat.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-y border-border-subtle bg-surface/40"
        >
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="mx-auto max-w-2xl text-center space-y-3">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {dict.landing.howItWorksTitle}
              </h2>
              <p className="text-sm text-muted sm:text-base">
                {dict.landing.howItWorksSub}
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {dict.landing.steps.map((item) => (
                <Card key={item.step} className="p-5 relative">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-extrabold text-brand-soft-foreground">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-sm font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* All 9 Supported Engineering Domains */}
        <section id="domains" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-2xl text-center space-y-3">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {dict.landing.domainsTitle}
            </h2>
            <p className="text-sm text-muted sm:text-base">
              {dict.landing.domainsSub}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_LANDING_DOMAINS.map((domain) => {
              const isSelected = domain.id === selectedDomain.id;
              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => setSelectedDomainId(domain.id)}
                  className={cn(
                    "rounded-2xl border p-5 text-start transition-all cursor-pointer",
                    isSelected
                      ? "border-brand bg-brand-soft/40 shadow-sm"
                      : "border-border-subtle bg-surface hover:border-border-strong",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground">
                      {domain.name[locale]}
                    </h3>
                    <Badge variant={isSelected ? "emerald" : "neutral"}>
                      {formatLocalizedNumber(domain.stacks.length, locale)}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    {domain.description[locale]}
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {domain.defaultStacks.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] font-medium text-secondary"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          <Card className="mt-6 p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-brand/30">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                {selectedDomain.name[locale]}
              </p>
              <p className="text-xs text-muted">
                {selectedDomain.interviewerPersona[locale]}
              </p>
            </div>
            <Link href={`/setup?domain=${selectedDomain.id}&demo=1`}>
              <Button size="sm">
                <span>{dict.dashboard.startNewDrill}</span>
                <ArrowIcon className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </Card>

          <p className="mt-4 text-center text-xs text-muted">
            {dict.landing.moreDomainsNote}
          </p>
        </section>

        {/* Sample Evaluation Report Preview */}
        <section
          id="sample-report"
          className="border-t border-border-subtle bg-surface/40"
        >
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="mx-auto max-w-2xl text-center space-y-3">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {dict.landing.sampleTitle}
              </h2>
              <p className="text-sm text-muted sm:text-base">
                {dict.landing.sampleSub}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
              <Card className="p-6 lg:col-span-4 flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted">
                    {dict.report.overallScore}
                  </span>
                  <SeniorityBadge level="MID_LEVEL" locale={locale} />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-extrabold tracking-tight text-brand">
                    {formatLocalizedNumber(86, locale)}
                  </span>
                  <span className="text-sm text-muted">
                    / {formatLocalizedNumber(100, locale)}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {CORE_SENIORITY_LADDER.map((tier) => {
                    const active = tier === "MID_LEVEL";
                    return (
                      <div
                        key={tier}
                        className={cn(
                          "rounded-lg border px-2 py-1.5 text-center text-[10px] font-bold",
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

              <Card className="p-6 lg:col-span-4 space-y-4">
                <h3 className="text-sm font-bold text-foreground">
                  {dict.report.rubricTitle}
                </h3>
                <div className="space-y-3">
                  {sampleMetrics.map((m) => (
                    <div key={m.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-secondary font-medium">
                          {m.label}
                        </span>
                        <span className="font-bold text-foreground">
                          {formatLocalizedNumber(m.score, locale)}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${m.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6 lg:col-span-4 space-y-4">
                <h3 className="text-sm font-bold text-foreground">
                  {dict.report.takeawaysTitle}
                </h3>
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-secondary">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>
                      {locale === "fa"
                        ? "تسلط خوب روی مدیریت درخواست‌های غیرهمزمان و جلوگیری از خطاهای رایج"
                        : "Clear explanation of handling async requests and avoiding race conditions"}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 text-xs text-secondary">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>
                      {locale === "fa"
                        ? "ساختاربندی خوانا و تفکیک شفاف منطق برنامه در پاسخ‌ها"
                        : "Clean code structure and clear separation of responsibilities"}
                    </span>
                  </div>
                  <div className="rounded-xl border border-warn-text/30 bg-warn-bg/50 p-3 text-xs text-warn-text">
                    {locale === "fa"
                      ? "پیشنهاد تمرین بعدی: بهینه‌سازی کوئری‌های پایگاه داده و استراتژی کشینگ"
                      : "Next recommended focus: database query optimization and caching trade-offs"}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Card className="relative overflow-hidden border-brand/30 bg-gradient-to-br from-surface via-surface to-brand-soft/40 p-8 sm:p-12 text-center">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {dict.landing.ctaBannerTitle}
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-muted">
              {dict.landing.ctaBannerSub}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href={isAuthenticated ? "/setup" : "/register"}>
                <Button size="lg">
                  <span>{dict.landing.ctaPrimary}</span>
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
