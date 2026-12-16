"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Search, CalendarClock, CheckCircle2, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/shared/DataTable";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { reviewApi } from "@/lib/api/endpoints";
import { formatDate, titleCase, getErrorMessage } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/AuthProvider";
export default function ReviewsPage() {
  const [search, setSearch] = useState("");
  const qc = useQueryClient();
  const { user } = useAuth();
  const stats = useQuery({ queryKey: ["review-stats"], queryFn: reviewApi.stats });
  const q = useQuery({
    queryKey: ["my-reviews"],
    queryFn: () => reviewApi.mine({ size: 20 }),
    enabled: user?.role === "REVIEWER",
  });
  const rows = (q.data as any)?.content ?? [];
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
            value: stats.data?.pendingReviews ?? "—",
            icon: CalendarClock,
          },
          {
            label: "Completed reviews",
            value: stats.data?.completedReviews ?? "—",
            icon: CheckCircle2,
          },
          { label: "Overdue", value: stats.data?.overdueReviews ?? "—", icon: ClipboardCheck },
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
              <div className="relative max-w-sm">
                <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                <Input
                  className="pl-9"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Filter by paper or status…"
                />
              </div>
            </div>
            <DataTable
              rows={filtered}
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
          <div className="p-10 text-center text-xs text-slate-500">
            {user?.role === "ADMIN"
              ? "Administrators can assign reviewers and inspect review records from a paper’s review dashboard."
              : "This review queue is available to users with the REVIEWER role."}
          </div>
        )}
      </Card>
    </>
  );
}
