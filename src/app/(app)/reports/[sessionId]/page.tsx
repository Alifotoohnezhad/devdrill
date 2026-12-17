import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { resolveActor } from "@/lib/auth/session";
import { getLocalizedEvaluationReportDetails } from "@/services/evaluation/evaluation.service";
import {
  ReportDetailView,
  type ReportDetailDTO,
} from "@/features/report/report-detail-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { AppError } from "@/lib/utils/api-response";
import type { DomainScoreBreakdown, Locale } from "@/types";

async function ReportDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await paramsPromise;
  let actor;
  try {
    actor = await resolveActor(true);
  } catch {
    redirect(`/login?callbackUrl=/reports/${sessionId}`);
  }

  const cookieStore = await cookies();
  const rawLocale = cookieStore.get("devdrill_locale")?.value;
  const requestedLocale: Locale | undefined =
    rawLocale === "fa" ? "fa" : rawLocale === "en" ? "en" : undefined;

  let dto: ReportDetailDTO;
  let loadedLocale: Locale;
  try {
    const { session, report, parentComparison, locale } =
      await getLocalizedEvaluationReportDetails(
        sessionId,
        actor,
        requestedLocale,
      );

    loadedLocale = locale;
    dto = {
      sessionId: session.id,
      domain: session.domain,
      techStack: session.techStack,
      mode: session.mode,
      createdAt: report.createdAt.toISOString(),
      overallScore: report.overallScore,
      assessedLevel: report.assessedLevel,
      confidence: report.confidence,
      levelSummary: report.levelSummary,
      nextLevelAdvice: report.nextLevelAdvice,
      technicalAccuracy: report.technicalAccuracy,
      problemSolving: report.problemSolving,
      codeQuality: report.codeQuality,
      communication: report.communication,
      strengths: report.strengths,
      weakTopics: report.weakTopics,
      evidence: report.evidence,
      recommendedNextSkills: report.recommendedNextSkills,
      practiceRecommendations: report.practiceRecommendations,
      questionReviews: report.questionReviews,
      domainScores: Array.isArray(report.domainScores)
        ? (report.domainScores as unknown as DomainScoreBreakdown[])
        : undefined,
      assistedWithHints: report.assistedWithHints,
      evaluationVersion: report.evaluationVersion,
      parentComparison,
    };
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 401) {
      redirect(`/login?callbackUrl=/reports/${sessionId}`);
    }
    notFound();
  }

  return <ReportDetailView report={dto} initialLocale={loadedLocale} />;
}

export default function ReportDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ReportDetailContent paramsPromise={params} />
    </Suspense>
  );
}
