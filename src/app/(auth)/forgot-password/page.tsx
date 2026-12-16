import { Suspense } from "react";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="p-10"><Skeleton className="mx-auto h-80 max-w-md" /></div>}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
