import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profile & Settings",
};

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6 sm:p-8">
      <h1 className="text-2xl font-extrabold">Profile &amp; Settings</h1>
      <p className="text-sm text-muted">
        Avatar upload, Display Name, Language (EN/FA), Theme (Dark/Light), Password change, and Sign Out live here.
      </p>
    </main>
  );
}
