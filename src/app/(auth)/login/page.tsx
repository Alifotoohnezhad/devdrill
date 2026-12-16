import { Suspense } from "react";
import { LoginForm } from "@/features/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10"><Skeleton className="mx-auto h-96 max-w-md" /></div>}>
      <LoginForm />
    </Suspense>
  );
}
