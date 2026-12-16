"use client";

import Link from "next/link";
import { BarChart3, Plus } from "lucide-react";
import { getDomainById } from "@/config/domains";
import { useApp } from "@/components/providers/app-providers";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatLocalizedDate, formatLocalizedNumber } from "@/lib/i18n";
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

export function ReportsListView({ reports }: { reports: ReportListItem[] }) {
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

      {reports.length === 0 ? (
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
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {reports.map((item) => {
            const domain = getDomainById(item.domain);
            return (
              <Card
                key={item.sessionId}
                className="p-5 flex flex-col justify-between gap-4 hover:border-brand/40 transition-colors"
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
      )}
    </div>
  );
}
