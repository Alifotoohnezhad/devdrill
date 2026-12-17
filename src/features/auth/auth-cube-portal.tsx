"use client";

import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/app-providers";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthFrame } from "@/features/auth/auth-shell";
import { LoginForm } from "@/features/auth/login-form";
import { RegisterForm } from "@/features/auth/register-form";

type CubeMode = "login" | "register";

function resolveCubeMode(pathname: string | null): CubeMode | null {
  if (pathname === "/login") return "login";
  if (pathname === "/register") return "register";
  return null;
}

/**
 * Persistent (auth) route wrapper that applies a 90-degree 3D cube rotation
 * when switching between /login and /register without altering the existing
 * LoginForm, RegisterForm, or AuthShell design.
 */
export function AuthCubePortal({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { dict } = useApp();
  const mode = resolveCubeMode(pathname);

  const stageRef = useRef<HTMLDivElement>(null);
  const prevModeRef = useRef<CubeMode | null>(mode);

  useEffect(() => {
    if (!mode) {
      prevModeRef.current = null;
      return;
    }

    const previous = prevModeRef.current;
    prevModeRef.current = mode;

    // Only animate the glass edge sheen when transitioning between login <-> register
    if (previous && previous !== mode && stageRef.current) {
      const stage = stageRef.current;
      stage.setAttribute("data-rotating", "false");
      void stage.offsetWidth;
      stage.setAttribute("data-rotating", "true");

      const timer = window.setTimeout(() => {
        stage.setAttribute("data-rotating", "false");
      }, 740);

      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [mode]);

  if (!mode) {
    return <>{children}</>;
  }

  return (
    <AuthFrame>
      <div className="auth-cube-scene">
        <div
          ref={stageRef}
          className="auth-cube-stage"
          data-mode={mode}
          data-rotating="false"
        >
          {/* Face 1: Login */}
          <div
            className="auth-cube-face auth-cube-face-login"
            aria-hidden={mode !== "login"}
            inert={mode !== "login" ? true : undefined}
          >
            <Card className="relative p-6 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
              >
                <div className="auth-cube-sheen" />
              </div>

              <div className="relative z-10 space-y-1.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                  {dict.auth.loginTitle}
                </h1>
                <p className="text-xs leading-relaxed text-muted sm:text-sm">
                  {dict.auth.loginSub}
                </p>
              </div>

              <div className="relative z-10 mt-6">
                <Suspense fallback={<Skeleton className="h-96 w-full" />}>
                  <LoginForm embedded />
                </Suspense>
              </div>
            </Card>
          </div>

          {/* Face 2: Register */}
          <div
            className="auth-cube-face auth-cube-face-register"
            aria-hidden={mode !== "register"}
            inert={mode !== "register" ? true : undefined}
          >
            <Card className="relative p-6 sm:p-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
              >
                <div className="auth-cube-sheen" />
              </div>

              <div className="relative z-10 space-y-1.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                  {dict.auth.registerTitle}
                </h1>
                <p className="text-xs leading-relaxed text-muted sm:text-sm">
                  {dict.auth.registerSub}
                </p>
              </div>

              <div className="relative z-10 mt-6">
                <RegisterForm embedded />
              </div>
            </Card>
          </div>
        </div>
      </div>
    </AuthFrame>
  );
}
