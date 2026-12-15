import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "New Technical Drill",
};

export default function SetupPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Configure New Technical Drill</h1>
      <p className="text-sm text-muted">
        All 9 Programming Domains + Dynamic Tech Stack selector + PDF Resume ATS Upload live here.
      </p>
    </main>
  );
}
