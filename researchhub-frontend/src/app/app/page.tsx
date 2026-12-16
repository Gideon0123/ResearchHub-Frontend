"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BookOpenCheck,
  ClipboardCheck,
  FileSearch,
  MessagesSquare,
  Plus,
  TrendingUp,
  Users,
  Clock3,
  ArrowRight,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, statusTone } from "@/components/ui/badge";
import { Loading } from "@/components/shared/Loading";
import {
  researchApi,
  reviewApi,
  notificationApi,
  plagiarismApi,
  conversationApi,
} from "@/lib/api/endpoints";
import { useAuth } from "@/lib/auth/AuthProvider";
import { formatDate, titleCase } from "@/lib/utils";
import type { ResearchPaper } from "@/types";
function list<T>(value: any): T[] {
  return Array.isArray(value) ? value : (value?.content ?? []);
}
export default function DashboardPage() {
  const { user } = useAuth();
  const papers = useQuery({
    queryKey: ["my-papers"],
    queryFn: () => researchApi.myPapers({ page: 1, size: 5 }),
  });
  const reviews = useQuery({
    queryKey: ["review-stats"],
    queryFn: reviewApi.stats,
    enabled: ["REVIEWER", "ADMIN", "LECTURER"].includes(user?.role ?? ""),
  });
  const unread = useQuery({ queryKey: ["unread-count"], queryFn: notificationApi.unreadCount });
  const plagiarism = useQuery({
    queryKey: ["my-checks"],
    queryFn: () => plagiarismApi.mine({ page: 1, size: 4 }),
  });
  const conv = useQuery({
    queryKey: ["conversation-unread"],
    queryFn: conversationApi.unreadCount,
  });
  if (papers.isLoading) return <Loading />;
  const paperRows = list<ResearchPaper>(papers.data);
  const stats = [
    {
      label: "My research papers",
      value: paperRows.length,
      detail: "Your recent workspace",
      icon: BookOpenCheck,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
      href: "/app/research",
    },
    {
      label: "Pending reviews",
      value: reviews.data?.pendingReviews ?? "—",
      detail: "Assigned to your queue",
      icon: ClipboardCheck,
      color: "text-amber-600",
      bg: "bg-amber-50",
      href: "/app/reviews",
    },
    {
      label: "Unread notifications",
      value: unread.data ?? 0,
      detail: "Updates to catch up on",
      icon: BellIcon,
      color: "text-violet-600",
      bg: "bg-violet-50",
      href: "/app/notifications",
    },
    {
      label: "Unread messages",
      value: conv.data ?? 0,
      detail: "Conversation updates",
      icon: MessagesSquare,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      href: "/app/conversations",
    },
  ];
  const checks = list<any>(plagiarism.data);
  return (
    <>
      <PageHeader
        eyebrow="YOUR RESEARCH SPACE"
        title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, ${user?.firstName || "researcher"}.`}
        description="Here's what's happening across your research workspace."
        action={
          <Link href="/app/research/new">
            <Button>
              <Plus size={16} /> New research paper
            </Button>
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(s => (
          <Link key={s.label} href={s.href}>
            <Card className="transition hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl ${s.bg} ${s.color}`}
                  >
                    <s.icon size={19} />
                  </span>
                  <ArrowUpRight size={15} className="text-slate-300" />
                </div>
                <p className="mt-5 text-2xl font-bold tracking-tight">{s.value}</p>
                <p className="mt-1 text-xs font-semibold text-slate-700">{s.label}</p>
                <p className="mt-1 text-[10px] text-slate-400">{s.detail}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
        <Card>
          <div className="flex items-center justify-between px-5 pt-5">
            <div>
              <h2 className="text-sm font-bold">Your research papers</h2>
              <p className="mt-1 text-xs text-slate-400">A quick look at your latest work</p>
            </div>
            <Link
              href="/app/research"
              className="flex items-center gap-1 text-xs font-semibold text-indigo-600"
            >
              View all <ArrowRight size={13} />
            </Link>
          </div>
          <CardContent className="pt-4">
            {paperRows.length ? (
              <div className="space-y-1">
                {paperRows.slice(0, 5).map(p => (
                  <Link
                    key={p.id}
                    href={`/app/research/${p.id}`}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-slate-50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600">
                      <BookOpenCheck size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-slate-800">
                        {p.title}
                      </span>
                      <span className="mt-1 block text-[10px] text-slate-400">
                        Updated {formatDate(p.updatedAt ?? p.createdAt)}
                      </span>
                    </span>
                    <Badge tone={statusTone(p.status)}>{titleCase(p.status)}</Badge>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center">
                <BookOpenCheck className="mx-auto text-slate-300" size={26} />
                <p className="mt-3 text-xs font-semibold">Your research journey starts here</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Create a paper to begin organising your work.
                </p>
                <Link href="/app/research/new">
                  <Button size="sm" className="mt-4">
                    Create a paper <Plus size={13} />
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600">
                  <FileSearch size={17} />
                </span>
                <div>
                  <h2 className="text-sm font-bold">Integrity activity</h2>
                  <p className="text-[10px] text-slate-400">Your recent plagiarism checks</p>
                </div>
              </div>
              {checks.length ? (
                <div className="mt-4 space-y-3">
                  {checks.slice(0, 3).map((c: any) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between border-t border-slate-100 pt-3"
                    >
                      <div>
                        <p className="text-xs font-semibold">Paper #{c.paperId}</p>
                        <p className="mt-1 text-[10px] text-slate-400">{formatDate(c.createdAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">
                          {Number(c.similarityPercentage ?? 0).toFixed(1)}%
                        </p>
                        <Badge tone={c.passed ? "success" : "warning"}>
                          {c.passed ? "Passed" : "Review"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-xs text-slate-400">No integrity checks yet.</p>
              )}
              <Link
                href="/app/plagiarism"
                className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-indigo-600"
              >
                Open integrity centre <ArrowRight size={14} />
              </Link>
            </CardContent>
          </Card>
          <Card className="overflow-hidden bg-gradient-to-br from-[#25215e] to-[#4338a8] text-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-200">
                  Keep the momentum
                </span>
                <TrendingUp size={17} className="text-indigo-200" />
              </div>
              <h3 className="mt-3 text-lg font-semibold">
                Your next breakthrough starts with one focused step.
              </h3>
              <p className="mt-2 text-xs leading-5 text-indigo-100/75">
                Continue a draft, respond to a review or connect with a collaborator.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href="/app/research/new"
                  className="rounded-lg bg-white px-3 py-2 text-[11px] font-bold text-indigo-800"
                >
                  Start a paper
                </Link>
                <Link
                  href="/app/collaboration"
                  className="rounded-lg border border-white/20 px-3 py-2 text-[11px] font-semibold text-white"
                >
                  Find collaborators
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
function BellIcon(props: any) {
  return (
    <span className="relative">
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </svg>
    </span>
  );
}
