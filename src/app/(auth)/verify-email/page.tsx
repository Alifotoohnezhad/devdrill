import { Suspense } from "react";
import { VerifyEmailView } from "@/features/auth/verify-email-view";
import { Skeleton } from "@/components/ui/skeleton";

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-10"><Skeleton className="mx-auto h-64 max-w-md" /></div>}>
      <VerifyEmailView />
    </Suspense>
  );
}
