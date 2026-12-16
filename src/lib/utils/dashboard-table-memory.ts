import type { DashboardHistoryFilter } from "@/services/dashboard/dashboard.service";

const STORAGE_KEY = "devdrill_dashboard_table_state";

const VALID_FILTERS = new Set<DashboardHistoryFilter>([
  "ALL",
  "COMPLETED",
  "IN_PROGRESS",
  "FAILED",
]);

export interface SavedDashboardTableState {
  page: number;
  statusFilter: DashboardHistoryFilter;
}

export function saveDashboardTableState(state: SavedDashboardTableState): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function readDashboardTableState(): SavedDashboardTableState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDashboardTableState>;
    const page =
      typeof parsed.page === "number" &&
      Number.isInteger(parsed.page) &&
      parsed.page >= 1
        ? parsed.page
        : 1;
    const statusFilter =
      typeof parsed.statusFilter === "string" &&
      VALID_FILTERS.has(parsed.statusFilter as DashboardHistoryFilter)
        ? (parsed.statusFilter as DashboardHistoryFilter)
        : "ALL";
    return { page, statusFilter };
  } catch {
    return null;
  }
}

export function clearDashboardTableState(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Keeps saved dashboard pagination state ONLY while staying on /dashboard
 * or inspecting a specific report (/reports/[id]) or session (/interview/[id]).
 * Navigating to any other top-level route clears the saved page.
 */
export function shouldPreserveDashboardTableState(pathname: string): boolean {
  if (pathname === "/dashboard") return true;
  if (/^\/reports\/[^/]+$/.test(pathname)) return true;
  if (/^\/interview\/[^/]+$/.test(pathname)) return true;
  return false;
}
