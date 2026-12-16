"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search, FileText } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/shared/DataTable";
import { Badge, statusTone } from "@/components/ui/badge";
import { researchApi } from "@/lib/api/endpoints";
import { formatDate, titleCase } from "@/lib/utils";
import type { ResearchPaper, Page } from "@/types";
export default function ResearchPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<"mine" | "discover">("mine");
  const query = useQuery({
    queryKey: ["papers", scope, page, search],
    queryFn: () =>
      scope === "mine"
        ? researchApi.myPapers({ page, size: 10 })
        : search.trim()
          ? researchApi.search({ keyword: search.trim(), page, size: 10 })
          : researchApi.papers({ page, size: 10 }),
  });
  const raw = query.data as Page<ResearchPaper> | ResearchPaper[] | undefined;
  const rows = Array.isArray(raw) ? raw : (raw?.content ?? []);
  const filtered = rows.filter(
    p =>
      p.title?.toLowerCase().includes(search.toLowerCase()) ||
      p.abstractText?.toLowerCase().includes(search.toLowerCase()),
  );
  const columns = [
    {
      key: "title",
      label: "Research paper",
      render: (p: ResearchPaper) => (
        <Link href={`/app/research/${p.id}`} className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
            <FileText size={16} />
          </span>
          <span>
            <span className="block max-w-[300px] truncate font-semibold text-slate-800">
              {p.title}
            </span>
            <span className="mt-1 block text-[10px] text-slate-400">
              #{p.id} · {p.categoryName ?? `Category ${p.categoryId ?? "—"}`}
            </span>
          </span>
        </Link>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (p: ResearchPaper) => (
        <Badge tone={statusTone(p.status)}>{titleCase(p.status)}</Badge>
      ),
    },
    {
      key: "visibility",
      label: "Visibility",
      render: (p: ResearchPaper) => titleCase(p.visibility),
    },
    {
      key: "updatedAt",
      label: "Last updated",
      render: (p: ResearchPaper) => formatDate(p.updatedAt ?? p.createdAt),
    },
    {
      key: "actions",
      label: "",
      render: (p: ResearchPaper) => (
        <Link href={`/app/research/${p.id}`} className="text-xs font-semibold text-indigo-600">
          Open →
        </Link>
      ),
    },
  ];
  return (
    <>
      <PageHeader
        eyebrow="RESEARCH LIBRARY"
        title="Research papers"
        description="Create, organise, submit and track your academic work."
        action={
          <div className="flex gap-2">
            <Link href="/app/research/categories">
              <Button variant="outline">Categories</Button>
            </Link>
            <Link href="/app/research/new">
              <Button>
                <Plus size={16} /> Create paper
              </Button>
            </Link>
          </div>
        }
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                onClick={() => {
                  setScope("mine");
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${scope === "mine" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}
              >
                My papers
              </button>
              <button
                onClick={() => {
                  setScope("discover");
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold ${scope === "discover" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500"}`}
              >
                Discover
              </button>
            </div>
            <div className="relative w-full max-w-sm">
              <Search size={15} className="absolute left-3 top-3 text-slate-400" />
              <Input
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  scope === "mine" ? "Search your papers…" : "Search published research…"
                }
                className="pl-9"
              />
            </div>
          </div>
          <p className="text-xs text-slate-400">
            {rows.length} paper{rows.length === 1 ? "" : "s"} in this page
          </p>
        </div>
        <DataTable
          rows={filtered}
          columns={columns}
          loading={query.isLoading}
          empty={
            scope === "mine"
              ? "No papers found. Create your first research paper to get started."
              : "No public research papers matched your search."
          }
        />
      </Card>
      <div className="mt-4 flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => setPage(p => p - 1)}
        >
          Previous
        </Button>
        <span className="px-2 py-2 text-xs text-slate-500">Page {page}</span>
        <Button
          variant="outline"
          size="sm"
          disabled={Array.isArray(raw) || !raw || raw.last}
          onClick={() => setPage(p => p + 1)}
        >
          Next
        </Button>
      </div>
    </>
  );
}
