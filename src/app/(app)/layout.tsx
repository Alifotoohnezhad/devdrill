import { Suspense, type ReactNode } from "react";
import { getCurrentUser, getGuestTokenHash } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";
import { DashboardSkeleton } from "@/components/ui/skeleton";

async function AuthenticatedAppShell({ children }: { children: ReactNode }) {
  const [user, guestHash] = await Promise.all([
    getCurrentUser(),
    getGuestTokenHash(),
  ]);
  return (
    <AppShell initialUser={user} isGuest={!user && Boolean(guestHash)}>
      {children}
    </AppShell>
  );
}

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas p-8">
          <DashboardSkeleton />
        </div>
      }
    >
      <AuthenticatedAppShell>{children}</AuthenticatedAppShell>
    </Suspense>
  );
}
