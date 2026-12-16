"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  ClipboardCheck,
  FileSearch,
  MessagesSquare,
  Bell,
  Search,
  X,
} from "lucide-react";
import { useUiStore } from "@/lib/store/ui-store";
const entries = [
  { label: "Research papers", href: "/app/research", icon: BookOpenCheck },
  { label: "Peer review", href: "/app/reviews", icon: ClipboardCheck },
  { label: "Integrity centre", href: "/app/plagiarism", icon: FileSearch },
  { label: "Conversations", href: "/app/conversations", icon: MessagesSquare },
  { label: "Notifications", href: "/app/notifications", icon: Bell },
];
export function CommandPalette() {
  const open = useUiStore(s => s.commandOpen);
  const setOpen = useUiStore(s => s.setCommandOpen);
  const router = useRouter();
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, setOpen]);
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/40 px-4 pt-[15vh]"
      onMouseDown={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onMouseDown={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
          <Search size={17} className="text-slate-400" />
          <p className="flex-1 text-sm text-slate-400">Jump to a workspace area…</p>
          <button onClick={() => setOpen(false)}>
            <X size={16} className="text-slate-400" />
          </button>
        </div>
        <div className="p-2">
          {entries.map(item => (
            <button
              key={item.href}
              onClick={() => {
                router.push(item.href);
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-slate-50"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                <item.icon size={16} />
              </span>
              <span className="text-xs font-semibold text-slate-700">{item.label}</span>
            </button>
          ))}
        </div>
        <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-400">
          Use ↑ ↓ to navigate · Esc to close
        </div>
      </div>
    </div>
  );
}
