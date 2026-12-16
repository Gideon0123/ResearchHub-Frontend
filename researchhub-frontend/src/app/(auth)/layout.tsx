import type React from "react";
export const metadata = {
  title: "Account access",
  description: "Sign in or create your ResearchHub account.",
  robots: { index: false, follow: false },
};
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[#f7f8fc]">{children}</div>;
}
