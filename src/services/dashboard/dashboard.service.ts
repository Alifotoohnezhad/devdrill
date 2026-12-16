import "server-only";
import { getPrisma } from "@/lib/db";
import type { InterviewSessionStatus, SeniorityLevel } from "@/types";

export type DashboardHistoryFilter =
  | "ALL"
  | "COMPLETED"
  | "IN_PROGRESS"
  | "FAILED";

export interface DashboardHistoryItem {
  id: string;
  domain: string;
  techStack: string[];
  mode: string;
  status: string;
  targetLevel: SeniorityLevel;
  assessedLevel: SeniorityLevel | null;
  overallScore: number | null;
  questionCount: number;
  durationSeconds: number;
  assistedWithHints: boolean;
  createdAt: string;
  hasReport: boolean;
}

export interface DashboardData {
  kpis: {
    assessedLevel: SeniorityLevel | null;
    averageScore: number | null;
    totalInterviews: number;
    completedInterviews: number;
    weakestTopic: string | null;
  };
  scoreTrend: Array<{
    sessionId: string;
    date: string;
    domain: string;
    score: number;
    assessedLevel: SeniorityLevel;
  }>;
  skillBreakdown: {
    technicalAccuracy: number;
    problemSolving: number;
    codeQuality: number;
    communication: number;
  } | null;
  history: {
    items: DashboardHistoryItem[];
    total: number;
    filteredTotal: number;
    statusFilter: DashboardHistoryFilter;
    statusCounts: {
      all: number;
      completed: number;
      inProgress: number;
      failed: number;
    };
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export async function getUserDashboardData(params: {
  userId: string;
  page?: number;
  pageSize?: number;
  statusFilter?: DashboardHistoryFilter;
}): Promise<DashboardData> {
  const prisma = getPrisma();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(25, Math.max(1, params.pageSize ?? 8));
  const statusFilter: DashboardHistoryFilter = params.statusFilter ?? "ALL";

  const statusWhere:
    | { status: InterviewSessionStatus }
    | { status: { in: InterviewSessionStatus[] } }
    | Record<string, never> =
    statusFilter === "COMPLETED"
      ? { status: "COMPLETED" }
      : statusFilter === "IN_PROGRESS"
        ? { status: { in: ["IN_PROGRESS", "READY", "PREPARING", "EVALUATING"] } }
        : statusFilter === "FAILED"
          ? { status: { in: ["FAILED", "CANCELLED", "EXPIRED"] } }
          : {};

  const [groupedStatuses, completedReports, filteredTotal, pagedSessions] =
    await Promise.all([
      prisma.interviewSession.groupBy({
        by: ["status"],
        where: { userId: params.userId },
        _count: { _all: true },
      }),
      prisma.evaluationReport.findMany({
        where: { session: { userId: params.userId } },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          sessionId: true,
          overallScore: true,
          assessedLevel: true,
          technicalAccuracy: true,
          problemSolving: true,
          codeQuality: true,
          communication: true,
          weakTopics: true,
          createdAt: true,
          session: {
            select: { domain: true },
          },
        },
      }),
      prisma.interviewSession.count({
        where: { userId: params.userId, ...statusWhere },
      }),
      prisma.interviewSession.findMany({
        where: { userId: params.userId, ...statusWhere },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          domain: true,
          techStack: true,
          mode: true,
          status: true,
          targetLevel: true,
          assessedLevel: true,
          questionCount: true,
          durationSeconds: true,
          assistedWithHints: true,
          createdAt: true,
          report: {
            select: { overallScore: true, assessedLevel: true },
          },
        },
      }),
    ]);

  let totalInterviews = 0;
  let completedTotal = 0;
  let inProgressTotal = 0;
  let failedTotal = 0;

  for (const grp of groupedStatuses) {
    const cnt = grp._count._all;
    totalInterviews += cnt;
    if (grp.status === "COMPLETED") {
      completedTotal += cnt;
    } else if (
      grp.status === "IN_PROGRESS" ||
      grp.status === "READY" ||
      grp.status === "PREPARING" ||
      grp.status === "EVALUATING"
    ) {
      inProgressTotal += cnt;
    } else {
      failedTotal += cnt;
    }
  }

  const completedCount = completedReports.length;
  const averageScore =
    completedCount > 0
      ? Math.round(
          completedReports.reduce((acc, r) => acc + r.overallScore, 0) /
            completedCount,
        )
      : null;

  const latestAssessedLevel = completedReports[0]?.assessedLevel ?? null;

  const weakTopicFreq = new Map<string, number>();
  for (const r of completedReports) {
    for (const topic of r.weakTopics) {
      const normalized = topic.trim();
      if (!normalized) continue;
      weakTopicFreq.set(normalized, (weakTopicFreq.get(normalized) ?? 0) + 1);
    }
  }
  let weakestTopic: string | null = null;
  let maxFreq = 0;
  for (const [topic, count] of weakTopicFreq.entries()) {
    if (count > maxFreq) {
      maxFreq = count;
      weakestTopic = topic;
    }
  }

  const scoreTrend = completedReports
    .slice(0, 6)
    .reverse()
    .map((r) => ({
      sessionId: r.sessionId,
      date: r.createdAt.toISOString(),
      domain: r.session.domain,
      score: r.overallScore,
      assessedLevel: r.assessedLevel,
    }));

  const skillBreakdown =
    completedCount > 0
      ? {
          technicalAccuracy: Math.round(
            completedReports.reduce((a, r) => a + r.technicalAccuracy, 0) /
              completedCount,
          ),
          problemSolving: Math.round(
            completedReports.reduce((a, r) => a + r.problemSolving, 0) /
              completedCount,
          ),
          codeQuality: Math.round(
            completedReports.reduce((a, r) => a + r.codeQuality, 0) /
              completedCount,
          ),
          communication: Math.round(
            completedReports.reduce((a, r) => a + r.communication, 0) /
              completedCount,
          ),
        }
      : null;

  return {
    kpis: {
      assessedLevel: latestAssessedLevel,
      averageScore,
      totalInterviews,
      completedInterviews: completedTotal,
      weakestTopic,
    },
    scoreTrend,
    skillBreakdown,
    history: {
      items: pagedSessions.map((s) => ({
        id: s.id,
        domain: s.domain,
        techStack: s.techStack,
        mode: s.mode,
        status: s.status,
        targetLevel: s.targetLevel,
        assessedLevel: s.report?.assessedLevel ?? s.assessedLevel,
        overallScore: s.report?.overallScore ?? null,
        questionCount: s.questionCount,
        durationSeconds: s.durationSeconds,
        assistedWithHints: s.assistedWithHints,
        createdAt: s.createdAt.toISOString(),
        hasReport: Boolean(s.report),
      })),
      total: totalInterviews,
      filteredTotal,
      statusFilter,
      statusCounts: {
        all: totalInterviews,
        completed: completedTotal,
        inProgress: inProgressTotal,
        failed: failedTotal,
      },
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(filteredTotal / pageSize)),
    },
  };
}
