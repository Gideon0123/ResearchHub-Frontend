"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenCheck,
  BookOpen,
  LayoutDashboard,
  ClipboardCheck,
  FileSearch,
  Users,
  MessagesSquare,
  Bell,
  Shield,
  Settings,
  LogOut,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/AuthProvider";
const groups = [
  {
    label: "WORKSPACE",
    items: [
      { href: "/app", label: "Overview", icon: LayoutDashboard },
      { href: "/app/research", label: "Research papers", icon: BookOpen },
      { href: "/app/reviews", label: "Peer review", icon: ClipboardCheck },
      { href: "/app/plagiarism", label: "Integrity checks", icon: FileSearch },
    ],
  },
  {
    label: "CONNECT",
    items: [
      { href: "/app/collaboration", label: "Collaboration", icon: Users },
      { href: "/app/conversations", label: "Messages", icon: MessagesSquare },
      { href: "/app/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "MANAGE",
    items: [
      { href: "/app/admin/users", label: "User administration", icon: Shield, admin: true },
      { href: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];
export function Sidebar({
  mobile = false,
  onNavigate,
}: {
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  return (
    <aside
      className={cn(
        "flex h-full w-[258px] flex-col bg-[#111827] text-white",
        mobile ? "" : "fixed inset-y-0 left-0 z-30 hidden lg:flex",
      )}
    >
      <div className="flex h-[76px] items-center gap-3 border-b border-white/[.07] px-6">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500">
          <BookOpenCheck size={19} />
        </span>
        <div>
          <p className="text-[15px] font-bold tracking-tight">
            Research<span className="text-indigo-300">Hub</span>
          </p>
          <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[.18em] text-slate-500">
            Academic workspace
          </p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {groups.map(g => (
          <div key={g.label} className="mb-7">
            <p className="mb-2 px-3 text-[9px] font-bold tracking-[.18em] text-slate-500">
              {g.label}
            </p>
            <div className="space-y-1">
              {g.items
                .filter(x => !x.admin || user?.role === "ADMIN")
                .map(item => {
                  const active =
                    item.href === "/app"
                      ? pathname === "/app"
                      : pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.href}
                      onClick={onNavigate}
                      href={item.href}
                      className={cn("sidebar-link", active && "active")}
                    >
                      <item.icon size={17} strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-white/[.07] p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/[.05] p-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-500/20 text-xs font-bold text-indigo-200">
            {(user?.firstName?.[0] ?? user?.email?.[0] ?? "R").toUpperCase()}
            {user?.lastName?.[0]?.toUpperCase() ?? ""}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold">
              {[user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Researcher"}
            </p>
            <p className="truncate text-[10px] text-slate-400">{user?.role ?? "Member"}</p>
          </div>
          <button
            title="Sign out"
            onClick={signOut}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <LogOut size={15} />
          </button>
        </div>
        <p className="mt-3 text-center text-[9px] text-slate-600">ResearchHub · Workspace</p>
      </div>
    </aside>
  );
}
