"use client";
import type React from "react";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Loading } from "@/components/shared/Loading";
import { CommandPalette } from "@/components/shared/CommandPalette";
export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);
  useEffect(() => {
    setMenu(false);
  }, [pathname]);
  if (loading || !user)
    return (
      <div className="grid min-h-screen place-items-center workspace-loading bg-[#f7f8fc]">
        <Loading label="Preparing your workspace…" />
      </div>
    );
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="lg:pl-[258px]">
        <Topbar onMenu={() => setMenu(true)} />
        <main className="mx-auto max-w-[1600px] px-5 py-7 md:px-8 md:py-9">{children}</main>
      </div>
      <CommandPalette />
      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close menu"
            onClick={() => setMenu(false)}
            className="absolute inset-0 bg-slate-950/50"
          />
          <div className="relative h-full w-[285px] shadow-2xl">
            <button
              onClick={() => setMenu(false)}
              className="absolute right-3 top-5 z-10 rounded-lg p-2 text-white"
            >
              <X size={19} />
            </button>
            <Sidebar mobile onNavigate={() => setMenu(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
