import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Interview Room",
};

export default async function InterviewRoomPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Live Interview Room</h1>
      <p className="text-sm text-muted">
        Active Session ID: <code className="text-brand">{sessionId}</code>
      </p>
    </main>
  );
}
