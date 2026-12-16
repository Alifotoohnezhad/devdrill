"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { AuthShell } from "@/features/auth/auth-shell";
import { Button } from "@/components/ui/button";

// Deduplicates verification calls per token (prevents React Strict Mode double-POST)
const verifyPromiseCache = new Map<string, Promise<boolean>>();

function verifyTokenOnce(token: string): Promise<boolean> {
  const existing = verifyPromiseCache.get(token);
  if (existing) return existing;

  const promise = fetch("/api/auth/verify-email", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  })
    .then((res) => res.json())
    .then((json: { success?: boolean }) => Boolean(json.success))
    .catch(() => false);

  verifyPromiseCache.set(token, promise);
  return promise;
}

export function VerifyEmailView() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { dict } = useApp();

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error",
  );

  useEffect(() => {
    if (!token) return;
    let active = true;

    void verifyTokenOnce(token).then((ok) => {
      if (!active) return;
      setStatus(ok ? "success" : "error");
    });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthShell title={dict.auth.verifyTitle} subtitle={dict.auth.verifySub}>
      <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
        {status === "loading" ? (
          <>
            <Loader2 className="h-9 w-9 animate-spin text-brand" />
            <p className="text-sm text-muted">{dict.common.loading}</p>
          </>
        ) : status === "success" ? (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {dict.auth.verifySuccess}
            </p>
            <Link href="/login">
              <Button>{dict.auth.signInBtn}</Button>
            </Link>
          </>
        ) : (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg text-danger-text">
              <AlertCircle className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {dict.auth.verifyInvalid}
            </p>
            <Link href="/login">
              <Button variant="outline">{dict.auth.backToLogin}</Button>
            </Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}
