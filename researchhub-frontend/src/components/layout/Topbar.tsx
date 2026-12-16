"use client";
import { Bell, Menu, Search, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useQuery } from "@tanstack/react-query";
import { useUiStore } from "@/lib/store/ui-store";
import { notificationApi } from "@/lib/api/endpoints";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user } = useAuth();
  const setCommandOpen = useUiStore(s => s.setCommandOpen);
  const { data: count } = useQuery({
    queryKey: ["unread-count"],
    queryFn: notificationApi.unreadCount,
    refetchInterval: 60000,
  });
  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl md:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenu}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={20} />
        </button>
        <button
          onClick={() => setCommandOpen(true)}
          className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left md:flex"
        >
          <Search size={15} className="text-slate-400" />
          <span className="text-xs text-slate-400">Search your workspace</span>
          <kbd className="ml-8 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] text-slate-400">
            ⌘ K
          </kbd>
        </button>
        <p className="text-xs text-slate-400 md:hidden">Workspace</p>
      </div>
      <div className="flex items-center gap-3">
        <ThemeToggle />
        <Link
          href="/app/notifications"
          className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100"
        >
          <Bell size={18} />
          {(count ?? 0) > 0 && (
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-rose-500" />
          )}
        </Link>
        <div className="hidden h-8 w-px bg-slate-200 sm:block" />
        <Link
          href="/app/profile"
          aria-label="View your profile"
          className="flex items-center gap-2.5 rounded-xl p-1.5 transition hover:bg-slate-100"
        >
          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-slate-800">
              {[user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Researcher"}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">{user?.role ?? "Member"}</p>
          </div>
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
            {(user?.firstName?.[0] ?? user?.email?.[0] ?? "R").toUpperCase()}
            {user?.lastName?.[0]?.toUpperCase() ?? ""}
          </div>
          <ChevronDown size={13} className="hidden text-slate-400 sm:block" />
        </Link>
      </div>
    </header>
  );
}
