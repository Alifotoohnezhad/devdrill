import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { resolveActor } from "@/lib/auth/session";
import { getInterviewSessionDetails } from "@/services/interview/interview.service";
import {
  InterviewRoomView,
  type InterviewRoomSession,
} from "@/features/interview/interview-room-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { AppError } from "@/lib/utils/api-response";

async function InterviewSessionContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await paramsPromise;
  let actor;
  try {
    actor = await resolveActor(true);
  } catch {
    redirect(`/login?callbackUrl=/interview/${sessionId}`);
  }

  let dto: InterviewRoomSession;
  try {
    const session = await getInterviewSessionDetails(sessionId, actor);
    dto = {
      id: session.id,
      domain: session.domain,
      techStack: session.techStack,
      targetLevel: session.targetLevel,
      mode: session.mode,
      status: session.status,
      language: session.language,
      questionCount: session.questionCount,
      currentQuestionIndex: session.currentQuestionIndex,
      durationSeconds: session.durationSeconds,
      assistedWithHints: session.assistedWithHints,
      hintsUsedCount: session.hintsUsedCount,
      questions: session.questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        topic: q.topic,
        difficulty: q.difficulty,
        orderIndex: q.orderIndex,
      })),
      messages: session.messages.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        codeSnippet: m.codeSnippet,
        orderIndex: m.orderIndex,
      })),
      hasReport: Boolean(session.report),
    };
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 401) {
      redirect(`/login?callbackUrl=/interview/${sessionId}`);
    }
    notFound();
  }

  return <InterviewRoomView initialSession={dto} />;
}

export default function InterviewSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <InterviewSessionContent paramsPromise={params} />
    </Suspense>
  );
}
