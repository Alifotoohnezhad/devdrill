"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { ENGINEERING_DOMAINS } from "@/config/domains";
import { useApp } from "@/components/providers/app-providers";
import { AuthShell } from "@/features/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getLocalizedErrorMessage } from "@/lib/i18n/errors";
import { getSafeActionHref } from "@/lib/security/sanitize";
import { registerSchema, resolveValidationErrorCode } from "@/validators";
import type { DomainId } from "@/types";

export function RegisterForm({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const { locale, dict, toast } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [primaryDomain, setPrimaryDomain] = useState<DomainId>("fullstack");
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  const domainOptions = ENGINEERING_DOMAINS.map((d) => ({
    value: d.id,
    label: d.name[locale],
    description: d.defaultStacks.join(", "),
  }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorCode(null);

    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      primaryDomain,
      language: locale,
    };

    const clientCheck = registerSchema.safeParse(payload);
    if (!clientCheck.success) {
      setErrorCode(resolveValidationErrorCode(clientCheck.error));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => null)) as {
        success?: boolean;
        errorCode?: string;
        data?: { devVerificationUrl?: string };
      } | null;

      if (!res.ok || !data?.success) {
        const code = data?.errorCode ?? "INTERNAL_ERROR";
        setErrorCode(code);
        toast({
          title: getLocalizedErrorMessage(code, dict),
          variant: "error",
        });
        setLoading(false);
        return;
      }

      toast({ title: dict.auth.registerSuccess, variant: "success" });

      const safeVerifyUrl = getSafeActionHref(data.data?.devVerificationUrl);
      if (safeVerifyUrl) {
        setDevVerifyUrl(safeVerifyUrl);
        setLoading(false);
        return;
      }

      router.push("/login");
    } catch {
      setErrorCode("networkError");
      toast({ title: dict.errors.networkError, variant: "error" });
      setLoading(false);
    }
  }

  const errorMessage = errorCode
    ? getLocalizedErrorMessage(errorCode, dict)
    : null;

  const formContent = devVerifyUrl ? (
        <div className="space-y-4 rounded-xl border border-brand/40 bg-brand-soft/40 p-5">
          <div className="flex items-center gap-2 text-brand">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="text-sm font-bold text-foreground">
              {dict.auth.verifyTitle}
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-secondary">
            {dict.auth.verifyDevHint}
          </p>
          <div className="flex flex-wrap gap-2">
            <a href={devVerifyUrl}>
              <Button size="sm">{dict.auth.verifyTitle}</Button>
            </a>
            <Link href="/login">
              <Button variant="outline" size="sm">
                {dict.auth.signInBtn}
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="reg-name">{dict.auth.fullName}</Label>
            <Input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={locale === "fa" ? "نام و نام خانوادگی" : "Alex Morgan"}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">{dict.auth.email}</Label>
            <Input
              id="reg-email"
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
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">{dict.auth.password}</Label>
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder="••••••••••••"
            />
            <p className="text-[11px] text-muted">{dict.auth.passwordRules}</p>
          </div>

          <div className="space-y-1.5">
            <Label>{dict.auth.primaryDomain}</Label>
            <Select
              value={primaryDomain}
              onChange={setPrimaryDomain}
              options={domainOptions}
              ariaLabel={dict.auth.primaryDomain}
            />
          </div>

          <FieldError message={errorMessage} />

          <Button type="submit" loading={loading} className="w-full" size="lg">
            {dict.auth.registerBtn}
          </Button>

          <p className="pt-1 text-center text-xs text-muted">
            {dict.auth.haveAccount}{" "}
            <Link
              href="/login"
              className="font-semibold text-brand hover:underline"
            >
              {dict.auth.signInHere}
            </Link>
          </p>
        </form>
  );

  if (embedded) {
    return formContent;
  }

  return (
    <AuthShell
      title={dict.auth.registerTitle}
      subtitle={dict.auth.registerSub}
    >
      {formContent}
    </AuthShell>
  );
}
