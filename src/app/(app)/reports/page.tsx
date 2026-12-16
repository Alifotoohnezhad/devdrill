import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import {
  ReportsListView,
  type ReportListItem,
} from "@/features/report/reports-list-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";

async function ReportsListContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/reports");
  }

  const prisma = getPrisma();
  const rows = await prisma.evaluationReport.findMany({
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
  });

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

  return <ReportsListView reports={items} />;
}

export default function ReportsIndexPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ReportsListContent />
    </Suspense>
  );
}
