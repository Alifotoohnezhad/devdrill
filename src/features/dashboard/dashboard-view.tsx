"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Award, BarChart3, CheckCircle2, Plus, Target } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { SENIORITY_META } from "@/constants";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip } from "@/components/ui/tooltip";
import { RecentInterviewsTable } from "@/features/dashboard/recent-interviews-table";
import { formatLocalizedNumber } from "@/lib/i18n";
import {
  readDashboardTableState,
  saveDashboardTableState,
} from "@/lib/utils/dashboard-table-memory";
import type {
  DashboardData,
  DashboardHistoryFilter,
} from "@/services/dashboard/dashboard.service";

const ScoreTrendChart = dynamic(
  () =>
    import("@/components/charts/score-trend-chart").then(
      (mod) => mod.ScoreTrendChart,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-64 w-full" />,
  },
);

export function DashboardView({
  initialData,
  userName,
  hasExplicitQuery = false,
}: {
  initialData: DashboardData;
  userName: string;
  hasExplicitQuery?: boolean;
}) {
  const { locale, dict, toast } = useApp();
  const [data, setData] = useState<DashboardData>(initialData);
  const [loadingPage, setLoadingPage] = useState(false);

  const syncUrlAndMemory = useCallback(
    (page: number, statusFilter: DashboardHistoryFilter) => {
      saveDashboardTableState({ page, statusFilter });
      if (typeof window === "undefined") return;
      const params = new URLSearchParams();
      if (page > 1) params.set("page", String(page));
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const query = params.toString();
      const nextUrl = query ? `/dashboard?${query}` : "/dashboard";
      window.history.replaceState(null, "", nextUrl);
    },
    [],
  );

  // Restore saved table page/filter when returning from a report or session via Sidebar
  useEffect(() => {
    if (hasExplicitQuery) {
      saveDashboardTableState({
        page: initialData.history.page,
        statusFilter: initialData.history.statusFilter,
      });
      return;
    }

    const saved = readDashboardTableState();
    if (
      !saved ||
      (saved.page === initialData.history.page &&
        saved.statusFilter === initialData.history.statusFilter)
    ) {
      return;
    }

    const controller = new AbortController();
    async function restoreSavedPage() {
      try {
        const res = await fetch(
          `/api/dashboard?page=${saved!.page}&pageSize=${initialData.history.pageSize}&status=${saved!.statusFilter}`,
          { signal: controller.signal },
        );
        const json = (await res.json()) as {
          success: boolean;
          data?: DashboardData;
        };
        if (res.ok && json.success && json.data && !controller.signal.aborted) {
          setData(json.data);
          syncUrlAndMemory(
            json.data.history.page,
            json.data.history.statusFilter,
          );
        }
      } catch {
        // Ignore abort / network errors on restore
      }
    }

    void restoreSavedPage();
    return () => controller.abort();
  }, [
    hasExplicitQuery,
    initialData.history.page,
    initialData.history.pageSize,
    initialData.history.statusFilter,
    syncUrlAndMemory,
  ]);

  async function handleHistoryNavigate(
    nextPage: number,
    nextFilter: DashboardHistoryFilter,
  ) {
    setLoadingPage(true);
    try {
      const res = await fetch(
        `/api/dashboard?page=${nextPage}&pageSize=${data.history.pageSize}&status=${nextFilter}`,
      );
      const json = (await res.json()) as {
        success: boolean;
        data?: DashboardData;
      };
      if (res.ok && json.success && json.data) {
        setData(json.data);
        syncUrlAndMemory(
          json.data.history.page,
          json.data.history.statusFilter,
        );
      } else {
        toast({ title: dict.errors.generic, variant: "error" });
      }
    } catch {
      toast({ title: dict.errors.networkError, variant: "error" });
    } finally {
      setLoadingPage(false);
    }
  }

  const skillRows = data.skillBreakdown
    ? [
        {
          label: dict.dashboard.charts.technicalAccuracy,
          value: data.skillBreakdown.technicalAccuracy,
        },
        {
          label: dict.dashboard.charts.problemSolving,
          value: data.skillBreakdown.problemSolving,
        },
        {
          label: dict.dashboard.charts.codeQuality,
          value: data.skillBreakdown.codeQuality,
        },
        {
          label: dict.dashboard.charts.communication,
          value: data.skillBreakdown.communication,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {dict.dashboard.welcome}, {userName}
          </h1>
          <p className="mt-1 text-sm text-muted">{dict.dashboard.subtitle}</p>
        </div>
        <Link href="/setup" prefetch>
          <Button size="md">
            <Plus className="h-4 w-4" />
            <span>{dict.dashboard.startNewDrill}</span>
          </Button>
        </Link>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>{dict.dashboard.kpis.assessedLevel}</span>
            <Award className="h-4 w-4 text-brand" />
          </div>
          <p className="text-xl font-extrabold text-foreground">
            {data.kpis.assessedLevel
              ? SENIORITY_META[data.kpis.assessedLevel].shortLabel[locale]
              : dict.dashboard.kpis.noDataYet}
          </p>
          {data.kpis.assessedLevel ? (
            <SeniorityBadge
              level={data.kpis.assessedLevel}
              locale={locale}
              short
            />
          ) : (
            <Badge variant="neutral">{dict.dashboard.kpis.noDataYet}</Badge>
          )}
        </Card>

        <Card className="p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>{dict.dashboard.kpis.averageScore}</span>
            <BarChart3 className="h-4 w-4 text-brand" />
          </div>
          <p className="text-2xl font-extrabold text-foreground">
            {data.kpis.averageScore !== null
              ? `${formatLocalizedNumber(data.kpis.averageScore, locale)}%`
              : "—"}
          </p>
          <Badge variant="emerald">
            {data.kpis.averageScore !== null
              ? `${formatLocalizedNumber(data.kpis.averageScore, locale)} ${dict.dashboard.kpis.scoreOutOf100}`
              : dict.dashboard.kpis.noDataYet}
          </Badge>
        </Card>

        <Card className="p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>{dict.dashboard.kpis.totalInterviews}</span>
            <CheckCircle2 className="h-4 w-4 text-brand" />
          </div>
          <p className="text-2xl font-extrabold text-foreground">
            {formatLocalizedNumber(data.kpis.totalInterviews, locale)}
          </p>
          <Badge variant="neutral">
            {formatLocalizedNumber(data.kpis.completedInterviews, locale)}{" "}
            {dict.dashboard.kpis.completedLabel}
          </Badge>
        </Card>

        <Card className="p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>{dict.dashboard.kpis.weakestTopic}</span>
            <Target className="h-4 w-4 text-warn-text" />
          </div>
          <Tooltip content={data.kpis.weakestTopic}>
            <p className="truncate text-lg font-extrabold text-foreground">
              {data.kpis.weakestTopic ?? dict.dashboard.kpis.allClear}
            </p>
          </Tooltip>
          <Badge variant={data.kpis.weakestTopic ? "warn" : "emerald"}>
            {data.kpis.weakestTopic
              ? dict.dashboard.kpis.focusNeeded
              : dict.dashboard.kpis.allClear}
          </Badge>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{dict.dashboard.charts.scoreProgress}</CardTitle>
            <CardDescription>{dict.dashboard.charts.lastSix}</CardDescription>
          </CardHeader>
          <CardContent>
            {data.scoreTrend.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-subtle text-center p-6">
                <p className="max-w-sm text-xs text-muted">
                  {dict.dashboard.charts.emptyChart}
                </p>
              </div>
            ) : (
              <ScoreTrendChart data={data.scoreTrend} locale={locale} />
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>{dict.dashboard.charts.skillBreakdown}</CardTitle>
            <CardDescription>
              {formatLocalizedNumber(data.kpis.completedInterviews, locale)}{" "}
              {dict.dashboard.kpis.completedLabel}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {skillRows.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border-subtle text-center p-6">
                <p className="max-w-xs text-xs text-muted">
                  {dict.dashboard.charts.emptyChart}
                </p>
              </div>
            ) : (
              <div className="space-y-5 pt-2">
                {skillRows.map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-secondary">
                        {row.label}
                      </span>
                      <span className="font-bold text-foreground">
                        {formatLocalizedNumber(row.value, locale)}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-alt">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-500"
                        style={{ width: `${row.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upgraded Recent Interviews Table */}
      <RecentInterviewsTable
        history={data.history}
        loadingPage={loadingPage}
        onNavigate={handleHistoryNavigate}
      />
    </div>
  );
}
