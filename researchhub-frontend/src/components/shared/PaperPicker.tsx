"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, FileText, Search } from "lucide-react";
import { researchApi } from "@/lib/api/endpoints";
import type { Page, ResearchPaper } from "@/types";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  value: number | null;
  onChange: (paper: ResearchPaper | null) => void;
  placeholder?: string;
  scope?: "mine" | "all";
}
export function PaperPicker({
  value,
  onChange,
  placeholder = "Choose a research paper…",
  scope = "mine",
}: Props) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<ResearchPaper | null>(null);
  const query = useQuery({
    queryKey: ["paper-picker", scope],
    queryFn: () =>
      scope === "mine"
        ? researchApi.myPapers({ page: 1, size: 100 })
        : researchApi.papers({ page: 1, size: 100 }),
    staleTime: 30_000,
    enabled: open,
  });
  const raw = query.data as Page<ResearchPaper> | ResearchPaper[] | undefined;
  const papers = Array.isArray(raw) ? raw : (raw?.content ?? []);
  const filtered = useMemo(
    () =>
      papers.filter(p =>
        `${p.title} ${p.authorName ?? ""} ${p.categoryName ?? ""}`
          .toLowerCase()
          .includes(term.toLowerCase()),
      ),
    [papers, term],
  );
  const chosen = selected?.id === value ? selected : (papers.find(p => p.id === value) ?? null);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 shadow-sm transition hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        <FileText size={16} className="shrink-0 text-slate-400" />
        <span className={cn("min-w-0 flex-1 truncate", !chosen && "text-slate-400")}>
          {chosen?.title ?? placeholder}
        </span>
        <ChevronsUpDown size={15} className="shrink-0 text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="border-b border-slate-100 p-2">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-3 text-slate-400" />
              <Input
                autoFocus
                value={term}
                onChange={e => setTerm(e.target.value)}
                placeholder="Filter by paper title or category…"
                className="pl-9"
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto p-1.5">
            {query.isLoading ? (
              <p className="p-4 text-center text-xs text-slate-400">Loading your papers…</p>
            ) : filtered.length ? (
              filtered.map(p => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => {
                    setSelected(p);
                    onChange(p);
                    setOpen(false);
                    setTerm("");
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-slate-50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                    <FileText size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800">
                      {p.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-slate-400">
                      {[p.categoryName, p.status].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {p.id === value && <Check size={15} className="text-indigo-600" />}
                </button>
              ))
            ) : (
              <p className="p-5 text-center text-xs text-slate-400">
                {term ? "No papers match that search." : "You have no research papers yet."}
              </p>
            )}
          </div>
          <div className="border-t border-slate-100 px-3 py-2 text-[10px] text-slate-400">
            Select by paper title; the paper ID is supplied automatically.
          </div>
        </div>
      )}
      {open && (
        <button
          aria-label="Close paper list"
          className="fixed inset-0 z-40 cursor-default"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}
