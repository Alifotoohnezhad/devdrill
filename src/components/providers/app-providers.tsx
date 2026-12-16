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
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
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
      {/* Accessible Toast Region */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="no-print pointer-events-none fixed bottom-4 end-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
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
          return (
            <div
              key={item.id}
              role="status"
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-xl border bg-surface p-3.5 shadow-lg transition-all",
                item.variant === "success" && "border-brand/40",
                item.variant === "error" && "border-danger-text/40",
                item.variant === "warning" && "border-warn-text/40",
                item.variant === "info" && "border-info-text/40",
              )}
            >
              <Icon
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0",
                  item.variant === "success" && "text-brand",
                  item.variant === "error" && "text-danger-text",
                  item.variant === "warning" && "text-warn-text",
                  item.variant === "info" && "text-info-text",
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">
                  {item.title}
                </p>
                {item.description ? (
                  <p className="mt-0.5 text-xs text-muted">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                className="rounded-lg p-1 text-muted hover:bg-surface-alt hover:text-foreground"
                aria-label="Close notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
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
