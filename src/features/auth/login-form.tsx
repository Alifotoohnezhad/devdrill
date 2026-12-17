"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Zap } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { AuthShell } from "@/features/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { getSafeRedirectPath } from "@/lib/security/sanitize";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import { loginSchema, resolveValidationErrorCode } from "@/validators";
import type { UserProfileDTO } from "@/types";

export function LoginForm({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dict, setUser, toast } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [oauthProviders, setOauthProviders] = useState({
    github: false,
    google: false,
  });

  useEffect(() => {
    void fetch("/api/auth/oauth-status")
      .then((res) => res.json())
      .then(
        (json: {
          success?: boolean;
          data?: { github: boolean; google: boolean };
        }) => {
          if (json.success && json.data) {
            setOauthProviders(json.data);
          }
        },
      )
      .catch(() => undefined);
  }, []);

  const callbackUrl = getSafeRedirectPath(
    searchParams.get("callbackUrl"),
    "/dashboard",
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorCode(null);

    const clientCheck = loginSchema.safeParse({
      email: email.trim().toLowerCase(),
      password,
    });
    if (!clientCheck.success) {
      setErrorCode(resolveValidationErrorCode(clientCheck.error));
      return;
    }

    setLoading(true);
    try {
      // Use Auth.js native client signIn so CSRF token & HttpOnly session cookie are handled directly
      const result = await signIn("credentials", {
        email: clientCheck.data.email,
        password: clientCheck.data.password,
        redirect: false,
      });

      if (!result || result.error) {
        const code = result?.code || result?.error || "INVALID_CREDENTIALS";
        setErrorCode(code);
        toast({
          title: getLocalizedErrorMessage(code, dict),
          variant: "error",
        });
        setLoading(false);
        return;
      }

      // Immediately sync live user profile into AppProviders
      const profileRes = await fetch("/api/user/profile").catch(() => null);
      if (profileRes?.ok) {
        const profileJson = (await profileRes.json()) as {
          success?: boolean;
          data?: UserProfileDTO;
        };
        if (profileJson.success && profileJson.data) {
          setUser(profileJson.data);
        }
      }

      toast({ title: dict.auth.signInSuccess, variant: "success" });
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setErrorCode("networkError");
      toast({ title: dict.errors.networkError, variant: "error" });
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "github" | "google") {
    if (!oauthProviders[provider]) {
      toast({
        title: dict.auth.oauthNotConfigured,
        variant: "warning",
      });
      return;
    }
    await signIn(provider, { callbackUrl });
  }

  const errorMessage = errorCode
    ? getLocalizedErrorMessage(errorCode, dict)
    : null;

  const formContent = (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Button
            variant="outline"
            onClick={() => handleOAuth("github")}
            className="w-full"
          >
            <svg
              className="h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55v-2.01c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14v3.18c0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
            <span>{dict.auth.continueGithub}</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => handleOAuth("google")}
            className="w-full"
          >
            <svg
              className="h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.26A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.26V6.63H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.99-3.11Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.78c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.63l3.99 3.11C6.23 6.89 8.88 4.78 12 4.78Z"
              />
            </svg>
            <span>{dict.auth.continueGoogle}</span>
          </Button>
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-border-subtle" />
          <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            {dict.auth.orEmail}
          </span>
          <div className="flex-1 border-t border-border-subtle" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">{dict.auth.email}</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder="you@example.com"
              error={Boolean(errorCode)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">{dict.auth.password}</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-brand hover:underline"
              >
                {dict.auth.forgotLink}
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder="••••••••••••"
              error={Boolean(errorCode)}
            />
          </div>

          <FieldError message={errorMessage} />

          <Button type="submit" loading={loading} className="w-full" size="lg">
            {dict.auth.signInBtn}
          </Button>
        </form>

        <Link href="/setup?demo=1" className="block">
          <Button variant="secondary" className="w-full">
            <Zap className="h-4 w-4 text-brand" />
            <span>{dict.auth.tryGuest}</span>
          </Button>
        </Link>

        <p className="pt-1 text-center text-xs text-muted">
          {dict.auth.noAccount}{" "}
          <Link
            href="/register"
            className="font-semibold text-brand hover:underline"
          >
            {dict.auth.createOne}
          </Link>
        </p>
      </div>
  );

  if (embedded) {
    return formContent;
  }

  return (
    <AuthShell title={dict.auth.loginTitle} subtitle={dict.auth.loginSub}>
      {formContent}
    </AuthShell>
  );
}
