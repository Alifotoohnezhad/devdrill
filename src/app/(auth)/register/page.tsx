import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create Account",
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <section className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-8">
        <h1 className="text-2xl font-extrabold">Create your DevDrill account</h1>
        <p className="mt-2 text-sm text-muted">
          Registration scaffold — connects to Auth.js + PostgreSQL in the Auth phase.
        </p>
      </section>
    </main>
  );
}
