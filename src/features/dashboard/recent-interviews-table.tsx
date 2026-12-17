"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  Download,
  FileText,
  HelpCircle,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { getDomainById } from "@/config/domains";
import { Badge, SeniorityBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Tooltip } from "@/components/ui/tooltip";
import { saveDashboardTableState } from "@/lib/utils/dashboard-table-memory";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatLocalizedDate, formatLocalizedNumber } from "@/lib/i18n";
import type {
  DashboardData,
  DashboardHistoryFilter,
  DashboardHistoryItem,
} from "@/services/dashboard/dashboard.service";
import type { InterviewSessionStatus } from "@/types";
import { cn } from "@/lib/utils";

function formatDuration(seconds: number, locale: "en" | "fa"): string | null {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const raw = `${pad(mins)}:${pad(secs)}`;
  if (locale === "fa") {
    return raw.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)] ?? d);
  }
  return raw;
}

export function RecentInterviewsTable({
  history,
  loadingPage,
  onNavigate,
}: {
  history: DashboardData["history"];
  loadingPage: boolean;
  onNavigate: (nextPage: number, nextFilter: DashboardHistoryFilter) => void;
}) {
  const { locale, dir, dict } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const OpenIcon = dir === "rtl" ? ArrowUpLeft : ArrowUpRight;

  const filterTabs: Array<{
    key: DashboardHistoryFilter;
    label: string;
    count: number;
    dotClass?: string;
  }> = [
    {
      key: "ALL",
      label: dict.dashboard.history.filterAll,
      count: history.statusCounts.all,
    },
    {
      key: "COMPLETED",
      label: dict.dashboard.history.filterCompleted,
      count: history.statusCounts.completed,
      dotClass: "bg-brand",
    },
    {
      key: "IN_PROGRESS",
      label: dict.dashboard.history.filterInProgress,
      count: history.statusCounts.inProgress,
      dotClass: "bg-info-text",
    },
    {
      key: "FAILED",
      label: dict.dashboard.history.filterFailed,
      count: history.statusCounts.failed,
      dotClass: "bg-danger-text",
    },
  ];

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return history.items;
    return history.items.filter((item) => {
      const domain = getDomainById(item.domain);
      return (
        domain.name.en.toLowerCase().includes(q) ||
        domain.name.fa.toLowerCase().includes(q) ||
        domain.shortName.en.toLowerCase().includes(q) ||
        domain.shortName.fa.toLowerCase().includes(q) ||
        item.techStack.some((tech) => tech.toLowerCase().includes(q))
      );
    });
  }, [history.items, searchQuery]);

  function getModeMeta(mode: string) {
    if (mode === "RESUME_BASED") {
      return {
        label: dict.dashboard.history.modes.RESUME_BASED,
        icon: FileText,
        className: "border-info-text/30 bg-info-bg/50 text-info-text",
      };
    }
    if (mode === "WEAK_TOPICS") {
      return {
        label: dict.dashboard.history.modes.WEAK_TOPICS,
        icon: Target,
        className: "border-warn-text/30 bg-warn-bg/50 text-warn-text",
      };
    }
    return {
      label: dict.dashboard.history.modes.STANDARD,
      icon: Sparkles,
      className: "border-brand/25 bg-brand-soft/40 text-brand-soft-foreground",
    };
  }

  function renderStatusBadge(item: DashboardHistoryItem) {
    const statusKey = item.status as InterviewSessionStatus;
    const variant =
      statusKey === "COMPLETED"
        ? "emerald"
        : statusKey === "IN_PROGRESS" || statusKey === "EVALUATING"
          ? "info"
          : statusKey === "FAILED"
            ? "danger"
            : "neutral";

    const dotClass =
      statusKey === "COMPLETED"
        ? "bg-brand"
        : statusKey === "IN_PROGRESS" || statusKey === "EVALUATING"
          ? "bg-info-text animate-pulse"
          : statusKey === "FAILED"
            ? "bg-danger-text"
            : "bg-muted";

    return (
      <Badge variant={variant} className="gap-1.5 py-1 px-2.5">
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClass)} />
        <span>{dict.dashboard.statuses[statusKey] ?? item.status}</span>
      </Badge>
    );
  }

  function renderScoreCell(item: DashboardHistoryItem) {
    if (item.overallScore === null) {
      return (
        <span className="text-xs font-medium text-muted/70">—</span>
      );
    }

    const score = item.overallScore;
    const barColor =
      score >= 75
        ? "bg-brand"
        : score >= 55
          ? "bg-warn-text"
          : "bg-danger-text";
    const textColor =
      score >= 75
        ? "text-brand"
        : score >= 55
          ? "text-warn-text"
          : "text-danger-text";

    return (
      <div className="min-w-[92px] space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className={cn("text-xs font-extrabold tabular-nums", textColor)}>
            {formatLocalizedNumber(score, locale)}%
          </span>
          {item.assistedWithHints ? (
            <Tooltip content={dict.interview.assistedBadge}>
              <span className="inline-flex items-center text-warn-text">
                <AlertTriangle className="h-3.5 w-3.5" />
              </span>
            </Tooltip>
          ) : null}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-alt">
          <div
            className={cn("h-full rounded-full transition-all", barColor)}
            style={{ width: `${Math.min(100, Math.max(4, score))}%` }}
          />
        </div>
      </div>
    );
  }

  function persistCurrentPageForReturn() {
    saveDashboardTableState({
      page: history.page,
      statusFilter: history.statusFilter,
    });
  }

  function renderActionButtons(item: DashboardHistoryItem, compact = false) {
    if (item.hasReport) {
      return (
        <div
          className={cn(
            "flex items-center gap-1.5",
            compact ? "w-full" : "justify-end",
          )}
        >
          <Link
            href={`/reports/${item.id}`}
            prefetch
            onClick={persistCurrentPageForReturn}
            className={compact ? "flex-1" : undefined}
          >
            <Button
              variant="outline"
              size="sm"
              className={cn(
                "border-brand/30 hover:border-brand hover:bg-brand-soft/40",
                compact && "w-full justify-center",
              )}
            >
              <span>{dict.dashboard.history.viewReport}</span>
              <OpenIcon className="h-3.5 w-3.5" />
            </Button>
          </Link>
          <Tooltip content={dict.dashboard.history.downloadPdf}>
            <a
              href={`/api/evaluation/${item.id}/pdf?locale=${locale}`}
              aria-label={dict.dashboard.history.downloadPdf}
            >
              <Button variant="ghost" size="sm" className="px-2.5">
                <Download className="h-3.5 w-3.5 text-muted hover:text-foreground" />
              </Button>
            </a>
          </Tooltip>
        </div>
      );
    }

    if (item.status === "IN_PROGRESS" || item.status === "READY") {
      return (
        <Link
          href={`/interview/${item.id}`}
          prefetch
          onClick={persistCurrentPageForReturn}
          className={compact ? "block w-full" : undefined}
        >
          <Button
            size="sm"
            className={cn(compact && "w-full justify-center")}
          >
            <Play className="h-3.5 w-3.5" />
            <span>{dict.dashboard.history.resumeSession}</span>
          </Button>
        </Link>
      );
    }

    return (
      <Link
        href={`/setup?domain=${encodeURIComponent(item.domain)}`}
        prefetch
        className={compact ? "block w-full" : undefined}
      >
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "text-muted hover:text-foreground",
            compact && "w-full justify-center border border-border-subtle",
          )}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>{dict.dashboard.history.retrySession}</span>
        </Button>
      </Link>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="space-y-4 pb-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <CardTitle>{dict.dashboard.history.title}</CardTitle>
                <span className="inline-flex items-center rounded-full border border-border-subtle bg-surface-alt px-2.5 py-0.5 text-[11px] font-bold text-muted">
                  {formatLocalizedNumber(history.total, locale)}
                </span>
              </div>
              <CardDescription className="mt-0.5">
                {formatLocalizedNumber(history.filteredTotal, locale)}{" "}
                {dict.dashboard.kpis.totalInterviews}
              </CardDescription>
            </div>
          </div>

          {/* Search Input */}
          {history.total > 0 ? (
            <div className="relative w-full lg:w-64">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={dict.dashboard.history.searchPlaceholder}
                className="h-9 w-full rounded-xl border border-border-subtle bg-canvas ps-9 pe-8 text-xs text-foreground placeholder:text-muted/70 transition-colors focus:border-brand focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Status Filter Tabs */}
        {history.total > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border-subtle/80 pt-3.5">
            {filterTabs.map((tab) => {
              const active = history.statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  disabled={loadingPage}
                  onClick={() => onNavigate(1, tab.key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "border-brand/40 bg-brand-soft/60 text-brand-soft-foreground shadow-xs"
                      : "border-border-subtle bg-canvas text-muted hover:border-border-strong hover:text-foreground",
                  )}
                >
                  {tab.dotClass ? (
                    <span
                      className={cn("h-1.5 w-1.5 rounded-full", tab.dotClass)}
                    />
                  ) : null}
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.2 text-[10px] font-bold tabular-nums",
                      active
                        ? "bg-brand/20 text-brand"
                        : "bg-surface-alt text-muted",
                    )}
                  >
                    {formatLocalizedNumber(tab.count, locale)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </CardHeader>

      <CardContent>
        {history.total === 0 ? (
          <EmptyState
            title={dict.dashboard.history.emptyTitle}
            description={dict.dashboard.history.emptySub}
            action={
              <Link href="/setup" prefetch>
                <Button size="sm">{dict.dashboard.history.emptyCta}</Button>
              </Link>
            }
          />
        ) : visibleItems.length === 0 ? (
          <EmptyState
            title={dict.dashboard.history.noMatchTitle}
            description={dict.dashboard.history.noMatchSub}
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  if (history.statusFilter !== "ALL") {
                    onNavigate(1, "ALL");
                  }
                }}
              >
                {dict.dashboard.history.clearFilters}
              </Button>
            }
          />
        ) : (
          <div
            className={cn(
              "transition-opacity duration-150",
              loadingPage && "opacity-60 pointer-events-none",
            )}
          >
            {/* Desktop Enhanced Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-border-subtle">
              <table className="w-full min-w-[760px] text-start text-sm">
                <thead>
                  <tr className="border-b border-border-subtle bg-surface-alt/65 text-[11px] font-bold uppercase tracking-wider text-muted">
                    <th className="py-3 ps-4 pe-3 text-start">
                      {dict.dashboard.history.domain}
                    </th>
                    <th className="py-3 px-3 text-start">
                      {dict.dashboard.history.date}
                    </th>
                    <th className="py-3 px-3 text-start">
                      {dict.dashboard.history.level}
                    </th>
                    <th className="py-3 px-3 text-start">
                      {dict.dashboard.history.score}
                    </th>
                    <th className="py-3 px-3 text-start">
                      {dict.dashboard.history.status}
                    </th>
                    <th className="py-3 ps-3 pe-4 text-end">
                      {dict.dashboard.history.action}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle/80 bg-surface/40">
                  {visibleItems.map((item) => {
                    const domain = getDomainById(item.domain);
                    const modeMeta = getModeMeta(item.mode);
                    const ModeIcon = modeMeta.icon;
                    const duration = formatDuration(
                      item.durationSeconds,
                      locale,
                    );
                    const extraStacks = Math.max(0, item.techStack.length - 3);

                    return (
                      <tr
                        key={item.id}
                        className="group transition-colors hover:bg-surface-alt/55"
                      >
                        {/* Field, Mode & Tech Stack */}
                        <td className="py-3.5 ps-4 pe-3">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-canvas text-xs font-extrabold text-brand">
                              {domain.shortName.en.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-xs font-bold text-foreground">
                                  {domain.name[locale]}
                                </p>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                                    modeMeta.className,
                                  )}
                                >
                                  <ModeIcon className="h-2.5 w-2.5 shrink-0" />
                                  <span>{modeMeta.label}</span>
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {item.techStack.slice(0, 3).map((tech) => (
                                  <span
                                    key={tech}
                                    className="rounded-md border border-border-subtle bg-canvas px-1.5 py-0.5 text-[10px] font-medium text-muted"
                                  >
                                    {tech}
                                  </span>
                                ))}
                                {extraStacks > 0 ? (
                                  <span className="rounded-md bg-surface-alt px-1.5 py-0.5 text-[10px] font-semibold text-muted">
                                    +{formatLocalizedNumber(extraStacks, locale)}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Date & Session Details */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="space-y-1">
                            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
                              <Calendar className="h-3.5 w-3.5 text-muted" />
                              <span>
                                {formatLocalizedDate(item.createdAt, locale)}
                              </span>
                            </p>
                            <div className="flex items-center gap-2.5 text-[11px] text-muted">
                              <span className="inline-flex items-center gap-1">
                                <HelpCircle className="h-3 w-3" />
                                {formatLocalizedNumber(
                                  item.questionCount,
                                  locale,
                                )}{" "}
                                {dict.dashboard.history.questionsUnit}
                              </span>
                              {duration ? (
                                <span className="inline-flex items-center gap-1 font-mono text-[10px]">
                                  <Clock className="h-3 w-3" />
                                  {duration}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>

                        {/* Level */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <SeniorityBadge
                            level={item.assessedLevel ?? item.targetLevel}
                            locale={locale}
                            short
                          />
                        </td>

                        {/* Score with Mini Bar */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderScoreCell(item)}
                        </td>

                        {/* Status with Live Dot */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {renderStatusBadge(item)}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 ps-3 pe-4 text-end whitespace-nowrap">
                          {renderActionButtons(item)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Touch-Friendly Card List */}
            <div className="space-y-3 md:hidden">
              {visibleItems.map((item) => {
                const domain = getDomainById(item.domain);
                const modeMeta = getModeMeta(item.mode);
                const ModeIcon = modeMeta.icon;
                const duration = formatDuration(item.durationSeconds, locale);

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-bold text-foreground">
                          {domain.name[locale]}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold",
                              modeMeta.className,
                            )}
                          >
                            <ModeIcon className="h-2.5 w-2.5" />
                            <span>{modeMeta.label}</span>
                          </span>
                          <SeniorityBadge
                            level={item.assessedLevel ?? item.targetLevel}
                            locale={locale}
                            short
                          />
                        </div>
                      </div>
                      {renderStatusBadge(item)}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {item.techStack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border-subtle bg-surface px-1.5 py-0.5 text-[10px] text-muted"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-border-subtle/70 pt-3">
                      <div className="space-y-0.5 text-[11px] text-muted">
                        <p>{formatLocalizedDate(item.createdAt, locale)}</p>
                        <p>
                          {formatLocalizedNumber(item.questionCount, locale)}{" "}
                          {dict.dashboard.history.questionsUnit}
                          {duration ? ` · ${duration}` : ""}
                        </p>
                      </div>
                      <div className="w-28">{renderScoreCell(item)}</div>
                    </div>

                    <div className="pt-1">
                      {renderActionButtons(item, true)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Numbered Pagination Footer */}
            {history.totalPages > 1 ? (
              <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-border-subtle pt-4 sm:flex-row">
                <p className="text-xs text-muted">
                  {dict.dashboard.history.pageOf}{" "}
                  <span className="font-semibold text-foreground">
                    {formatLocalizedNumber(history.page, locale)}
                  </span>{" "}
                  /{" "}
                  <span>
                    {formatLocalizedNumber(history.totalPages, locale)}
                  </span>
                </p>
                <Pagination
                  currentPage={history.page}
                  totalPages={history.totalPages}
                  locale={locale}
                  dir={dir}
                  previousLabel={dict.dashboard.history.previous}
                  nextLabel={dict.dashboard.history.next}
                  disabled={loadingPage}
                  onPageChange={(nextPage) =>
                    onNavigate(nextPage, history.statusFilter)
                  }
                />
              </div>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
