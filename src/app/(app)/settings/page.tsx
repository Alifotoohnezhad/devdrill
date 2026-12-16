import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { SettingsView } from "@/features/settings/settings-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";

async function SettingsContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?callbackUrl=/settings");
  }
  return <SettingsView initialUser={user} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
