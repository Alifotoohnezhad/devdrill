import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getUserDashboardData,
  type DashboardHistoryFilter,
} from "@/services/dashboard/dashboard.service";
import { DashboardView } from "@/features/dashboard/dashboard-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";

const VALID_FILTERS = new Set<DashboardHistoryFilter>([
  "ALL",
  "COMPLETED",
  "IN_PROGRESS",
  "FAILED",
]);

async function DashboardContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ page?: string; status?: string }>;
}) {
  const [user, resolvedSearchParams] = await Promise.all([
    getCurrentUser(),
    searchParamsPromise,
  ]);
  if (!user) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const parsedPage = Number.parseInt(resolvedSearchParams.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const rawStatus = (resolvedSearchParams.status ?? "ALL").toUpperCase();
  const statusFilter: DashboardHistoryFilter = VALID_FILTERS.has(
    rawStatus as DashboardHistoryFilter,
  )
    ? (rawStatus as DashboardHistoryFilter)
    : "ALL";
  const hasExplicitQuery = Boolean(
    resolvedSearchParams.page || resolvedSearchParams.status,
  );

  const data = await getUserDashboardData({
    userId: user.id,
    page,
    pageSize: 8,
    statusFilter,
  });

  return (
    <DashboardView
      initialData={data}
      userName={user.name}
      hasExplicitQuery={hasExplicitQuery}
    />
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
