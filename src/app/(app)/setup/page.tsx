import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { isDomainId } from "@/config/domains";
import { SetupView } from "@/features/setup/setup-view";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import type { DomainId } from "@/types";

async function SetupContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ domain?: string }>;
}) {
  const [user, resolvedSearchParams] = await Promise.all([
    getCurrentUser(),
    searchParamsPromise,
  ]);

  const queryDomain = resolvedSearchParams.domain;
  const defaultDomain: DomainId =
    queryDomain && isDomainId(queryDomain)
      ? queryDomain
      : (user?.primaryDomain ?? "fullstack");

  return (
    <SetupView
      initialResumes={[]}
      isAuthenticated={Boolean(user)}
      defaultDomain={defaultDomain}
    />
  );
}

export default function SetupPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string }>;
}) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <SetupContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
