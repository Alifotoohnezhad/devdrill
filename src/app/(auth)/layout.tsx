import type { ReactNode } from "react";
import { AuthCubePortal } from "@/features/auth/auth-cube-portal";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <AuthCubePortal>{children}</AuthCubePortal>;
}
