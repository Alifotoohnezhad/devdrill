"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { AuthShell } from "@/features/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import { getSafeActionHref } from "@/lib/security/sanitize";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  resolveValidationErrorCode,
} from "@/validators";

export function ForgotPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { dict, toast } = useApp();

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  async function handleRequestReset(e: FormEvent) {
    e.preventDefault();
    setErrorCode(null);

    const check = forgotPasswordSchema.safeParse({
      email: email.trim().toLowerCase(),
    });
    if (!check.success) {
      setErrorCode(resolveValidationErrorCode(check.error));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: check.data.email }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: { devResetUrl?: string };
      } | null;

      if (!res.ok || !json?.success) {
        const code = json?.errorCode ?? "INTERNAL_ERROR";
        setErrorCode(code);
        toast({ title: getLocalizedErrorMessage(code, dict), variant: "error" });
        setLoading(false);
        return;
      }

      setSubmitted(true);
      const safeUrl = getSafeActionHref(json.data?.devResetUrl);
      if (safeUrl) {
        setDevResetUrl(safeUrl);
      }
    } catch {
      setErrorCode("networkError");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteReset(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setErrorCode(null);

    const check = resetPasswordSchema.safeParse({
      token,
      password: newPassword,
    });
    if (!check.success) {
      setErrorCode(resolveValidationErrorCode(check.error));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: newPassword }),
      });
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
      } | null;

      if (!res.ok || !json?.success) {
        const code = json?.errorCode ?? "INTERNAL_ERROR";
        setErrorCode(code);
        toast({ title: getLocalizedErrorMessage(code, dict), variant: "error" });
        setLoading(false);
        return;
      }

      toast({ title: dict.settings.passwordUpdated, variant: "success" });
      router.push("/login");
    } catch {
      setErrorCode("networkError");
      setLoading(false);
    }
  }

  const errorMessage = errorCode
    ? getLocalizedErrorMessage(errorCode, dict)
    : null;

  return (
    <AuthShell title={dict.auth.forgotTitle} subtitle={dict.auth.forgotSub}>
      {token ? (
        <form onSubmit={handleCompleteReset} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="reset-pass">{dict.settings.newPassword}</Label>
            <Input
              id="reset-pass"
              type="password"
              dir="ltr"
              required
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder="••••••••••••"
            />
            <p className="text-[11px] text-muted">{dict.auth.passwordRules}</p>
          </div>
          <FieldError message={errorMessage} />
          <Button type="submit" loading={loading} className="w-full" size="lg">
            {dict.auth.resetPasswordBtn}
          </Button>
        </form>
      ) : submitted ? (
        <div className="space-y-4 rounded-xl border border-brand/35 bg-brand-soft/40 p-5">
          <div className="flex items-center gap-2 text-brand">
            <CheckCircle2 className="h-5 w-5" />
            <p className="text-xs font-medium text-foreground">
              {dict.auth.forgotSuccess}
            </p>
          </div>
          {devResetUrl ? (
            <a href={devResetUrl} className="inline-block">
              <Button size="sm">{dict.auth.resetPasswordBtn}</Button>
            </a>
          ) : null}
          <div>
            <Link
              href="/login"
              className="text-xs font-semibold text-brand hover:underline"
            >
              {dict.auth.backToLogin}
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleRequestReset} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">{dict.auth.email}</Label>
            <Input
              id="forgot-email"
              type="email"
              dir="ltr"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder="you@example.com"
            />
          </div>
          <FieldError message={errorMessage} />
          <Button type="submit" loading={loading} className="w-full" size="lg">
            {dict.auth.sendResetBtn}
          </Button>
          <p className="text-center text-xs text-muted">
            <Link
              href="/login"
              className="font-semibold text-brand hover:underline"
            >
              {dict.auth.backToLogin}
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
