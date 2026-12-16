"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  clearDashboardTableState,
  shouldPreserveDashboardTableState,
} from "@/lib/utils/dashboard-table-memory";

/**
 * Ensures every route transition starts cleanly at the top of the page
 * (preserving explicit #anchor links) and clears saved Dashboard pagination
 * whenever the user navigates away to an unrelated section.
 */
export function RouteScrollAndStateManager() {
  const pathname = usePathname();

  useEffect(() => {
    if (!shouldPreserveDashboardTableState(pathname)) {
      clearDashboardTableState();
    }

    if (typeof window !== "undefined" && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
    }
  }, [pathname]);

  return null;
}
