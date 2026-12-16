import type React from "react";
import { AppShell } from "@/components/layout/AppShell";
export const metadata = {
  title: "Research workspace",
  description: "Your private ResearchHub workspace.",
  robots: { index: false, follow: false },
};
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
