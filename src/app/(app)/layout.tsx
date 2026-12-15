import type { ReactNode } from "react";

export default function AppShellLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-foreground">
      {/* Desktop Sidebar (with Profile + Logout box) & Mobile Bottom Nav plug in here */}
      {children}
    </div>
  );
}
