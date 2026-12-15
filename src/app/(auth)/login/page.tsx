import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <section className="w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-8">
        <h1 className="text-2xl font-extrabold">Sign in to DevDrill</h1>
        <p className="mt-2 text-sm text-muted">
          Auth flow scaffold — connects to Auth.js + PostgreSQL in the Auth phase.
        </p>
      </section>
    </main>
  );
}
