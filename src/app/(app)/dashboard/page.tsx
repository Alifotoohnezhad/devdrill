import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Dashboard</h1>
      <p className="text-sm text-muted">
        Assessed Seniority Level, KPIs, Score Progression Chart, and Recent Drills live here.
      </p>
    </main>
  );
}
