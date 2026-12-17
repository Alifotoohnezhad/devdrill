import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import {
  ReportsListView,
  type InProgressSessionItem,
  type ReportListItem,
} from "@/features/report/reports-list-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";

async function ReportsListContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/reports");
  }

  const prisma = getPrisma();
  const now = new Date();

  const [rows, activeSessions] = await Promise.all([
    prisma.evaluationReport.findMany({
      where: { session: { userId: user.id } },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        sessionId: true,
        overallScore: true,
        assessedLevel: true,
        assistedWithHints: true,
        weakTopics: true,
        createdAt: true,
        session: {
          select: { domain: true, techStack: true, mode: true },
        },
      },
    }),
    prisma.interviewSession.findMany({
      where: {
        userId: user.id,
        status: "IN_PROGRESS",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: {
        id: true,
        domain: true,
        techStack: true,
        targetLevel: true,
        mode: true,
        questionCount: true,
        currentQuestionIndex: true,
        durationSeconds: true,
        updatedAt: true,
      },
    }),
  ]);

  const items: ReportListItem[] = rows.map((row) => ({
    sessionId: row.sessionId,
    domain: row.session.domain,
    techStack: row.session.techStack,
    mode: row.session.mode,
    overallScore: row.overallScore,
    assessedLevel: row.assessedLevel,
    assistedWithHints: row.assistedWithHints,
    weakTopicsCount: row.weakTopics.length,
    createdAt: row.createdAt.toISOString(),
  }));

  const inProgress: InProgressSessionItem[] = activeSessions.map((s) => ({
    sessionId: s.id,
    domain: s.domain,
    techStack: s.techStack,
    targetLevel: s.targetLevel,
    mode: s.mode,
    questionCount: s.questionCount,
    currentQuestionIndex: s.currentQuestionIndex,
    durationSeconds: s.durationSeconds,
    updatedAt: s.updatedAt.toISOString(),
  }));

  return <ReportsListView reports={items} inProgressSessions={inProgress} />;
}

export default function ReportsIndexPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ReportsListContent />
    </Suspense>
  );
}
