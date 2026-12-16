"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Search, UserRound } from "lucide-react";
import { collaborationApi, researchApi } from "@/lib/api/endpoints";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface ResearcherOption {
  id: number;
  firstName?: string;
  lastName?: string;
  username?: string;
  email?: string;
  institution?: string;
  faculty?: string;
  department?: string;
  role?: string;
}

interface Props {
  value: number | null;
  onChange: (researcher: ResearcherOption | null) => void;
  placeholder?: string;
  excludeId?: number;
  allowedRoles?: string[];
  selectedResearcher?: ResearcherOption | null;
}

export function ResearcherPicker({
  value,
  onChange,
  placeholder = "Search by name, institution, department or paper title…",
  excludeId,
  allowedRoles,
  selectedResearcher,
}: Props) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<ResearcherOption | null>(null);
  const query = useQuery({
    queryKey: ["researcher-picker-directory"],
    queryFn: () => collaborationApi.researchers({ page: 1, size: 100 }),
    enabled: open,
    staleTime: 60_000,
  });
  const paperQuery = useQuery({
    queryKey: ["researcher-picker-papers"],
    queryFn: () => researchApi.papers({ page: 1, size: 100 }),
    enabled: open,
    staleTime: 60_000,
  });
  const raw = query.data as any;
  const people: ResearcherOption[] = Array.isArray(raw) ? raw : (raw?.content ?? []);
  const paperRaw = paperQuery.data as any;
  const papers: any[] = Array.isArray(paperRaw) ? paperRaw : (paperRaw?.content ?? []);
  const filtered = useMemo(
    () =>
      people.filter(p => {
        if (
          Number(p.id) === excludeId ||
          (allowedRoles?.length && !allowedRoles.includes(String(p.role ?? "").toUpperCase()))
        )
          return false;
        if (!term.trim()) return true;
        const needle = term.toLowerCase();
        const profileText = [
          p.firstName,
          p.lastName,
          p.username,
          p.email,
          p.institution,
          p.faculty,
          p.department,
          p.role,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        const fullName = [p.firstName, p.lastName].filter(Boolean).join(" ").toLowerCase();
        const paperMatch = papers.some(
          paper =>
            String(paper.title ?? "")
              .toLowerCase()
              .includes(needle) && String(paper.authorName ?? "").toLowerCase() === fullName,
        );
        return profileText.includes(needle) || paperMatch;
      }),
    [people, papers, excludeId, allowedRoles, term],
  );
  const displayName = (p: ResearcherOption) =>
    [p.firstName, p.lastName].filter(Boolean).join(" ") ||
    p.username ||
    p.email ||
    `Researcher ${p.id}`;
  const chosen =
    selected && selected.id === value
      ? selected
      : selectedResearcher?.id === value
        ? selectedResearcher
        : (people.find(p => p.id === value) ?? null);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 shadow-sm transition hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        <UserRound size={16} className="shrink-0 text-slate-400" />
        <span className={cn("min-w-0 flex-1 truncate", !chosen && "text-slate-400")}>
          {chosen ? displayName(chosen) : placeholder}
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
                placeholder="Type a researcher name, affiliation or research paper title…"
                className="pl-9"
              />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto p-1.5">
            {query.isLoading || paperQuery.isLoading ? (
              <p className="p-4 text-center text-xs text-slate-400">
                Loading researchers and their research titles…
              </p>
            ) : filtered.length ? (
              filtered.map(person => (
                <button
                  type="button"
                  key={person.id}
                  onClick={() => {
                    setSelected(person);
                    onChange(person);
                    setOpen(false);
                    setTerm("");
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700">
                    {(person.firstName?.[0] ?? person.username?.[0] ?? "R").toUpperCase()}
                    {person.lastName?.[0]?.toUpperCase() ?? ""}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800">
                      {displayName(person)}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-slate-400">
                      {[person.department, person.faculty, person.institution]
                        .filter(Boolean)
                        .join(" · ") ||
                        person.role ||
                        "ResearchHub member"}
                    </span>
                  </span>
                  {person.id === value && <Check size={15} className="text-indigo-600" />}
                </button>
              ))
            ) : (
              <p className="p-5 text-center text-xs text-slate-400">
                {term ? "No researchers match that search." : "No researchers are available."}
              </p>
            )}
          </div>
          <div className="border-t border-slate-100 px-3 py-2 text-[10px] text-slate-400">
            Choose a person by name. Their internal ID is handled automatically.
          </div>
        </div>
      )}
      {open && (
        <button
          aria-label="Close researcher list"
          className="fixed inset-0 z-40 cursor-default"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}
