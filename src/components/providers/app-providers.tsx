"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { RouteScrollAndStateManager } from "@/components/shared/scroll-to-top";
import { getDictionary, getDirection, type Dictionary } from "@/lib/i18n";
import type { Locale, ThemeMode, UserProfileDTO } from "@/types";
import { cn } from "@/lib/utils";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface AppContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  dict: Dictionary;
  theme: ThemeMode;
  user: UserProfileDTO | null;
  setLocale: (next: Locale, syncServer?: boolean) => void;
  setTheme: (next: ThemeMode, syncServer?: boolean) => void;
  setUser: (user: UserProfileDTO | null) => void;
  patchUser: (patch: Partial<UserProfileDTO>) => void;
  toast: (item: Omit<ToastItem, "id">) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const preferenceListeners = new Set<() => void>();

function subscribePreferences(callback: () => void): () => void {
  preferenceListeners.add(callback);
  return () => {
    preferenceListeners.delete(callback);
  };
}

function notifyPreferences(): void {
  for (const listener of preferenceListeners) {
    listener();
  }
}

function readLocaleCookie(fallback: Locale): Locale {
  if (typeof document === "undefined") return fallback;
  const match = document.cookie.match(/(?:^|; )devdrill_locale=(en|fa)/);
  if (match && (match[1] === "en" || match[1] === "fa")) {
    return match[1];
  }
  return fallback;
}

function readThemeCookie(fallback: ThemeMode): ThemeMode {
  if (typeof document === "undefined") return fallback;
  const match = document.cookie.match(/(?:^|; )devdrill_theme=(dark|light)/);
  if (match && (match[1] === "dark" || match[1] === "light")) {
    return match[1];
  }
  return fallback;
}

function writeCookie(name: string, value: string): void {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 365;
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
}

export function AppProviders({
  children,
  initialLocale = "en",
  initialTheme = "dark",
  initialUser = null,
}: {
  children: ReactNode;
  initialLocale?: Locale;
  initialTheme?: ThemeMode;
  initialUser?: UserProfileDTO | null;
}) {
  const locale = useSyncExternalStore(
    subscribePreferences,
    () => readLocaleCookie(initialLocale),
    () => initialLocale,
  );
  const theme = useSyncExternalStore(
    subscribePreferences,
    () => readThemeCookie(initialTheme),
    () => initialTheme,
  );

  const [user, setUserState] = useState<UserProfileDTO | null>(initialUser);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const html = document.documentElement;
    html.lang = locale;
    html.dir = getDirection(locale);
    html.setAttribute("data-theme", theme);
  }, [locale, theme]);

  const setLocale = useCallback(
    (next: Locale, syncServer = true) => {
      writeCookie("devdrill_locale", next);
      notifyPreferences();
      setUserState((prev) => (prev ? { ...prev, language: next } : prev));
      if (syncServer && user) {
        void fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language: next }),
        }).catch(() => undefined);
      }
    },
    [user],
  );

  const setTheme = useCallback(
    (next: ThemeMode, syncServer = true) => {
      writeCookie("devdrill_theme", next);
      notifyPreferences();
      setUserState((prev) => (prev ? { ...prev, theme: next } : prev));
      if (syncServer && user) {
        void fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme: next }),
        }).catch(() => undefined);
      }
    },
    [user],
  );

  const setUser = useCallback((next: UserProfileDTO | null) => {
    setUserState(next);
  }, []);

  const patchUser = useCallback((patch: Partial<UserProfileDTO>) => {
    setUserState((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (item: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { ...item, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      dir: getDirection(locale),
      dict: getDictionary(locale),
      theme,
      user,
      setLocale,
      setTheme,
      setUser,
      patchUser,
      toast,
    }),
    [locale, theme, user, setLocale, setTheme, setUser, patchUser, toast],
  );

  return (
    <AppContext.Provider value={value}>
      <RouteScrollAndStateManager />
      {children}
      {/* Accessible Premium Toast Region */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="no-print pointer-events-none fixed bottom-5 end-5 z-50 flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((item) => {
          const Icon =
            item.variant === "success"
              ? CheckCircle2
              : item.variant === "error"
                ? AlertCircle
                : item.variant === "warning"
                  ? AlertTriangle
                  : Info;

          const accentStyles =
            item.variant === "success"
              ? {
                  border: "border-brand/40",
                  bar: "bg-brand",
                  iconBg: "bg-brand-soft text-brand ring-1 ring-brand/30",
                }
              : item.variant === "error"
                ? {
                    border: "border-danger-text/45",
                    bar: "bg-danger-text",
                    iconBg: "bg-danger-bg text-danger-text ring-1 ring-danger-text/30",
                  }
                : item.variant === "warning"
                  ? {
                      border: "border-warn-text/45",
                      bar: "bg-warn-text",
                      iconBg: "bg-warn-bg text-warn-text ring-1 ring-warn-text/30",
                    }
                  : {
                      border: "border-info-text/45",
                      bar: "bg-info-text",
                      iconBg: "bg-info-bg text-info-text ring-1 ring-info-text/30",
                    };

          return (
            <div
              key={item.id}
              role={item.variant === "error" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto relative overflow-hidden rounded-2xl border bg-surface/95 backdrop-blur-md shadow-2xl ring-1 ring-black/10 transition-all duration-200",
                accentStyles.border,
              )}
            >
              {/* Side Accent Stripe */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-y-0 start-0 w-1",
                  accentStyles.bar,
                )}
              />
              <div className="flex items-start gap-3 py-3.5 ps-4 pe-3">
                <span
                  className={cn(
                    "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl",
                    accentStyles.iconBg,
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-xs font-bold leading-snug text-foreground sm:text-sm">
                    {item.title}
                  </p>
                  {item.description ? (
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {item.description}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  className="shrink-0 cursor-pointer rounded-lg p-1 text-muted transition-colors hover:bg-surface-alt hover:text-foreground"
                  aria-label="Close notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside <AppProviders>.");
  }
  return ctx;
}
