"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Search, CalendarClock, CheckCircle2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/shared/DataTable";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { researchApi, reviewApi } from "@/lib/api/endpoints";
import { formatDate, titleCase, getErrorMessage } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/AuthProvider";
import { ResearcherPicker, type ResearcherOption } from "@/components/shared/ResearcherPicker";
import { Input } from "@/components/ui/input";

async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<{ content: T[]; totalPages?: number }>,
): Promise<T[]> {
  const first = await fetchPage(1);
  const remaining = await Promise.all(
    Array.from({ length: Math.max(0, (first.totalPages ?? 1) - 1) }, (_, index) =>
      fetchPage(index + 2),
    ),
  );
  return [first.content ?? [], ...remaining.map(page => page.content ?? [])].flat();
}

export default function ReviewsPage() {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("deadline-asc");
  const [reassigning, setReassigning] = useState<any>(null);
  const [replacementReviewer, setReplacementReviewer] = useState<ResearcherOption | null>(null);
  const [replacementDeadline, setReplacementDeadline] = useState(() => {
    const date = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  });
  const qc = useQueryClient();
  const { user } = useAuth();
  const stats = useQuery({
    queryKey: ["review-stats"],
    queryFn: reviewApi.stats,
    enabled: user?.role === "REVIEWER",
  });
  const adminReviewData = useQuery({
    queryKey: ["admin-review-overdue-data"],
    queryFn: async () => {
      const papers = await fetchAllPages(page => researchApi.papers({ page, size: 100 }));
      const reviewRecords: { review: any; paper: any }[] = [];

      // Fetch per-paper review pages in small batches: the collection has no admin-wide
      // overdue endpoint, and an unbounded request fan-out could overwhelm the service.
      for (let index = 0; index < papers.length; index += 5) {
        const batch = papers.slice(index, index + 5);
        const batchResults = await Promise.all(
          batch.map(async (paper: any) => ({
            paper,
            reviews: await fetchAllPages(page =>
              reviewApi.forPaper(Number(paper.id), { page, size: 100 }),
            ),
          })),
        );
        batchResults.forEach(({ paper, reviews }) => {
          reviews.forEach(review => reviewRecords.push({ review, paper }));
        });
      }

      return reviewRecords;
    },
    enabled: user?.role === "ADMIN",
  });
  const q = useQuery({
    queryKey: ["my-reviews"],
    queryFn: () => reviewApi.mine({ size: 20 }),
    enabled: user?.role === "REVIEWER",
  });
  const rows = (q.data as any)?.content ?? [];
  const adminReviewRecords = adminReviewData.data ?? [];
  const allAdminReviews = adminReviewRecords.map(record => record.review);
  const overdueReviews = adminReviewRecords
    .filter(({ review }) => {
      const item = review as any;
      const status = String(item.status ?? "").toUpperCase();
      const active = !["COMPLETED", "SUBMITTED", "DECLINED", "CANCELLED", "REJECTED"].includes(status);
      const isOverdue =
        item.overdue === true ||
        (item.deadline && new Date(item.deadline).getTime() < Date.now());
      return active && isOverdue;
    })
    .map(({ review, paper }) => ({
      ...review,
      paperTitle: paper?.title ?? `Paper #${review.paperId}`,
    }));
  const sortedOverdueReviews = [...overdueReviews].sort((a: any, b: any) => {
    const delta = new Date(a.deadline ?? 0).getTime() - new Date(b.deadline ?? 0).getTime();
    return sort === "deadline-desc" ? -delta : delta;
  });
  const accept = useMutation({
    mutationFn: (id: number) => reviewApi.accept(id),
    onSuccess: () => {
      toast.success("Review invitation accepted");
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const decline = useMutation({
    mutationFn: (id: number) => reviewApi.decline(id),
    onSuccess: () => {
      toast.success("Review invitation declined");
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const filtered = rows.filter(
    (r: any) =>
      String(r.paperId).includes(search) ||
      String(r.status).toLowerCase().includes(search.toLowerCase()),
  );
  const sortedFiltered = [...filtered].sort((a: any, b: any) => {
    if (sort === "deadline-desc" || sort === "deadline-asc") {
      const delta = new Date(a.deadline ?? 0).getTime() - new Date(b.deadline ?? 0).getTime();
      return sort === "deadline-desc" ? -delta : delta;
    }
    return String(a.status ?? "").localeCompare(String(b.status ?? ""));
  });
  const overview =
    user?.role === "ADMIN"
      ? {
          pendingReviews: allAdminReviews.filter((r: any) =>
            ["PENDING", "INVITATION_SENT"].includes(String(r.status).toUpperCase()),
          ).length,
          completedReviews: allAdminReviews.filter((r: any) =>
            ["SUBMITTED", "COMPLETED"].includes(String(r.status).toUpperCase()),
          ).length,
          overdueReviews: overdueReviews.length,
        }
      : stats.data;
  const reassign = useMutation({
    mutationFn: () => {
      if (!reassigning || !replacementReviewer || !replacementDeadline) {
        throw new Error("Choose a reviewer and a new deadline.");
      }
      return reviewApi.assign(
        Number(reassigning.paperId),
        replacementReviewer.id,
        replacementDeadline,
      );
    },
    onSuccess: async () => {
      toast.success("Reviewer assignment created with the new deadline");
      setReassigning(null);
      setReplacementReviewer(null);
      await qc.invalidateQueries({ queryKey: ["admin-review-overdue-data"] });
      await qc.invalidateQueries({ queryKey: ["my-reviews"] });
      await qc.invalidateQueries({ queryKey: ["review-stats"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  return (
    <>
      <PageHeader
        eyebrow="PEER REVIEW"
        title="Review workspace"
        description="Manage review invitations, active assignments and submitted evaluations."
        action={
          user?.role === "ADMIN" ? (
            <Link href="/app/reviews/assign">
              <Button>
                <ClipboardCheck size={15} /> Assign reviewer
              </Button>
            </Link>
          ) : undefined
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {[
          {
            label: "Pending reviews",
            value: overview?.pendingReviews ?? "—",
            icon: CalendarClock,
          },
          {
            label: "Completed reviews",
            value: overview?.completedReviews ?? "—",
            icon: CheckCircle2,
          },
          { label: "Overdue", value: overview?.overdueReviews ?? "—", icon: ClipboardCheck },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="flex items-center gap-3 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <s.icon size={18} />
              </span>
              <div>
                <p className="text-xl font-bold">{s.value}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        {user?.role === "REVIEWER" ? (
          <>
            <div className="border-b border-slate-100 p-4">
              <div className="flex flex-wrap gap-3">
                <div className="relative max-w-sm flex-1">
                  <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                  <Input
                    className="pl-9"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Filter by paper or status…"
                  />
                </div>
                <select
                  className="field w-auto"
                  value={sort}
                  onChange={e => setSort(e.target.value)}
                  aria-label="Sort reviews"
                >
                  <option value="deadline-asc">Deadline: earliest first</option>
                  <option value="deadline-desc">Deadline: latest first</option>
                  <option value="status">Status</option>
                </select>
              </div>
            </div>
            <DataTable
              rows={sortedFiltered}
              loading={q.isLoading}
              empty="No review assignments are available."
              columns={[
                {
                  key: "paperId",
                  label: "Paper",
                  render: (r: any) => (
                    <span className="font-semibold text-slate-800">
                      Research paper #{r.paperId}
                    </span>
                  ),
                },
                {
                  key: "status",
                  label: "Status",
                  render: (r: any) => (
                    <Badge tone={statusTone(r.status)}>{titleCase(r.status)}</Badge>
                  ),
                },
                {
                  key: "recommendation",
                  label: "Recommendation",
                  render: (r: any) => titleCase(r.recommendation),
                },
                { key: "deadline", label: "Deadline", render: (r: any) => formatDate(r.deadline) },
                {
                  key: "actions",
                  label: "Actions",
                  render: (r: any) => (
                    <div className="flex gap-2">
                      {r.status === "INVITATION_SENT" || r.status === "PENDING" ? (
                        <>
                          <button
                            onClick={() => accept.mutate(r.id)}
                            className="text-xs font-semibold text-emerald-700"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => decline.mutate(r.id)}
                            className="text-xs font-semibold text-rose-600"
                          >
                            Decline
                          </button>
                        </>
                      ) : (
                        <Link
                          href={`/app/reviews/${r.id}`}
                          className="text-xs font-semibold text-indigo-600"
                        >
                          Open →
                        </Link>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </>
        ) : (
          user?.role === "ADMIN" ? (
            <div className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold">Overdue review assignments</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Assign a reviewer and a fresh deadline. The same reviewer can be selected again.
                  </p>
                </div>
                <select
                  className="field w-auto"
                  value={sort}
                  onChange={e => setSort(e.target.value)}
                  aria-label="Sort overdue reviews"
                >
                  <option value="deadline-asc">Deadline: earliest first</option>
                  <option value="deadline-desc">Deadline: latest first</option>
                </select>
              </div>
              {adminReviewData.isLoading ? (
                <p className="py-8 text-center text-xs text-slate-400">Loading paper reviews…</p>
              ) : adminReviewData.isError ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-rose-500">{getErrorMessage(adminReviewData.error)}</p>
                  <Button className="mt-3" size="sm" onClick={() => adminReviewData.refetch()}>
                    Try again
                  </Button>
                </div>
              ) : sortedOverdueReviews.length ? (
                <div className="mt-4 space-y-3">
                  {sortedOverdueReviews.map((review: any) => (
                    <div
                      key={review.id}
                      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3"
                    >
                      <div>
                        <p className="text-xs font-semibold">{review.paperTitle}</p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          Review #{review.id} · Reviewer #{review.reviewerId ?? "—"} · Due{" "}
                          {formatDate(review.deadline)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/app/reviews/${review.id}`}
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          Open review
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setReassigning(review);
                            setReplacementReviewer(null);
                          }}
                        >
                          <RefreshCw size={13} /> Assign reviewer
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-xs text-slate-400">
                  "No overdue review assignments were found."
                </p>
              )}
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">
              This review queue is available to users with the REVIEWER role.
            </div>
          )
        )}
      </Card>
      {reassigning && (
        <div
          className="glass-modal-backdrop fixed inset-0 z-[70] grid place-items-center p-4"
          onMouseDown={() => setReassigning(null)}
        >
          <div
            className="glass-modal-panel w-full max-w-lg rounded-2xl p-6 shadow-2xl"
            onMouseDown={e => e.stopPropagation()}
          >
            <h2 className="text-base font-bold">Assign reviewer to overdue paper</h2>
            <p className="mt-1 text-xs text-slate-500">
              {reassigning.paperTitle}. Choose any reviewer, including the current reviewer, and set
              a new deadline.
            </p>
            <label className="mb-2 mt-5 block text-xs font-semibold">Reviewer</label>
            <ResearcherPicker
              value={replacementReviewer?.id ?? null}
              selectedResearcher={replacementReviewer}
              onChange={setReplacementReviewer}
              allowedRoles={["REVIEWER"]}
              placeholder="Search reviewers…"
            />
            <label className="mb-2 mt-4 block text-xs font-semibold">New deadline</label>
            <Input
              type="datetime-local"
              value={replacementDeadline}
              onChange={e => setReplacementDeadline(e.target.value)}
            />
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReassigning(null)}>
                Cancel
              </Button>
              <Button
                disabled={!replacementReviewer || !replacementDeadline || reassign.isPending}
                onClick={() => reassign.mutate()}
              >
                {reassign.isPending ? "Assigning…" : "Confirm assignment"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
