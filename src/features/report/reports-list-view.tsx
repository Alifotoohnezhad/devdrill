"use client";

import Link from "next/link";
import { BarChart3, Clock, Play, Plus } from "lucide-react";
import { getDomainById } from "@/config/domains";
import { estimateInterviewMinutes } from "@/constants";
import { useApp } from "@/components/providers/app-providers";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  formatDuration,
  formatLocalizedDate,
  formatLocalizedNumber,
} from "@/lib/i18n";
import type { SeniorityLevel } from "@/types";

export interface ReportListItem {
  sessionId: string;
  domain: string;
  techStack: string[];
  mode: string;
  overallScore: number;
  assessedLevel: SeniorityLevel;
  assistedWithHints: boolean;
  weakTopicsCount: number;
  createdAt: string;
}

export interface InProgressSessionItem {
  sessionId: string;
  domain: string;
  techStack: string[];
  targetLevel: SeniorityLevel;
  mode: string;
  questionCount: number;
  currentQuestionIndex: number;
  durationSeconds: number;
  updatedAt: string;
}

export function ReportsListView({
  reports,
  inProgressSessions = [],
}: {
  reports: ReportListItem[];
  inProgressSessions?: InProgressSessionItem[];
}) {
  const { locale, dict } = useApp();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {dict.report.reportsListTitle}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {dict.report.reportsListSub}
          </p>
        </div>
        <Link href="/setup">
          <Button size="md">
            <Plus className="h-4 w-4" />
            <span>{dict.dashboard.startNewDrill}</span>
          </Button>
        </Link>
      </div>

      {/* Resumable In-Progress Sessions (in case of disconnect, refresh, or exit) */}
      {inProgressSessions.length > 0 ? (
        <section className="space-y-3">
          <div>
            <h2 className="text-sm font-extrabold text-foreground">
              {dict.report.inProgressTitle}
            </h2>
            <p className="text-xs text-muted">{dict.report.inProgressSub}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {inProgressSessions.map((item) => {
              const domain = getDomainById(item.domain);
              const totalAllocated =
                estimateInterviewMinutes(item.questionCount) * 60;
              const remaining = Math.max(
                0,
                totalAllocated - item.durationSeconds,
              );
              const stepNum = Math.min(
                item.currentQuestionIndex + 1,
                Math.max(1, item.questionCount),
              );

              return (
                <Card
                  key={item.sessionId}
                  className="flex flex-col justify-between gap-4 border-brand/35 bg-brand-soft/15 p-5 transition-colors hover:border-brand/60"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {domain.name[locale]}
                        </p>
                        <p className="text-[11px] text-muted">
                          {dict.interview.progress}{" "}
                          {formatLocalizedNumber(stepNum, locale)}{" "}
                          {dict.interview.of}{" "}
                          {formatLocalizedNumber(item.questionCount, locale)} ·{" "}
                          {formatLocalizedDate(item.updatedAt, locale)}
                        </p>
                      </div>
                      <Badge variant="warn" className="gap-1">
                        <Clock className="h-3 w-3" />
                        <span dir="ltr" className="font-mono">
                          {formatDuration(remaining, locale)}
                        </span>
                        <span>{dict.report.remainingShort}</span>
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {item.techStack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] text-muted"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border-subtle pt-3.5">
                    <SeniorityBadge
                      level={item.targetLevel}
                      locale={locale}
                      short
                    />
                    <Link href={`/interview/${item.sessionId}`}>
                      <Button size="sm">
                        <Play className="h-3.5 w-3.5" />
                        <span>{dict.report.resumeNow}</span>
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Completed Reports */}
      <section className="space-y-3">
        {inProgressSessions.length > 0 && reports.length > 0 ? (
          <h2 className="text-sm font-extrabold text-foreground">
            {dict.report.completedReportsTitle}
          </h2>
        ) : null}

        {reports.length === 0 && inProgressSessions.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="h-6 w-6" />}
            title={dict.dashboard.history.emptyTitle}
            description={dict.report.noReports}
            action={
              <Link href="/setup">
                <Button size="sm">{dict.dashboard.history.emptyCta}</Button>
              </Link>
            }
          />
        ) : reports.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {reports.map((item) => {
              const domain = getDomainById(item.domain);
              return (
                <Card
                  key={item.sessionId}
                  className="flex flex-col justify-between gap-4 p-5 transition-colors hover:border-brand/40"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-foreground">
                          {domain.name[locale]}
                        </p>
                        <p className="text-[11px] text-muted">
                          {formatLocalizedDate(item.createdAt, locale)}
                        </p>
                      </div>
                      <Badge
                        variant={
                          item.overallScore >= 75
                            ? "emerald"
                            : item.overallScore >= 55
                              ? "warn"
                              : "danger"
                        }
                      >
                        {formatLocalizedNumber(item.overallScore, locale)}%
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {item.techStack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 text-[11px] text-muted"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border-subtle pt-3.5">
                    <SeniorityBadge
                      level={item.assessedLevel}
                      locale={locale}
                      short
                    />
                    <Link href={`/reports/${item.sessionId}`}>
                      <Button variant="outline" size="sm">
                        {dict.dashboard.history.viewReport}
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : null}
      </section>
    </div>
  );
}
