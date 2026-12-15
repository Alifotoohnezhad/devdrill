import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Evaluation Report",
};

export default async function ReportPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Evaluation &amp; Seniority Report</h1>
      <p className="text-sm text-muted">
        Report for Session: <code className="text-brand">{sessionId}</code>
      </p>
    </main>
  );
}
