"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Paperclip, Send, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StructuredDetails } from "@/components/shared/StructuredDetails";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge, statusTone } from "@/components/ui/badge";
import { Loading } from "@/components/shared/Loading";
import { reviewApi } from "@/lib/api/endpoints";
import { titleCase, formatDate, getErrorMessage } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/AuthProvider";
export default function ReviewDetailPage() {
  const { id: raw } = useParams<{ id: string }>();
  const id = Number(raw);
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [form, setForm] = useState({
    recommendation: "ACCEPT",
    overallScore: "FOUR",
    commentsForAuthor: "",
    commentsForEditor: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploadedAttachmentId, setUploadedAttachmentId] = useState<number | null>(null);
  const [decision, setDecision] = useState("ACCEPT");
  const [decisionComment, setDecisionComment] = useState("");
  const q = useQuery({ queryKey: ["review", id], queryFn: () => reviewApi.get(id) });
  useEffect(() => {
    const v = q.data as any;
    if (v)
      setForm({
        recommendation: v.recommendation ?? "ACCEPT",
        overallScore: v.overallScore ?? "FOUR",
        commentsForAuthor: v.commentsForAuthor ?? "",
        commentsForEditor: v.commentsForEditor ?? "",
      });
  }, [q.data]);
  const paperId = Number((q.data as any)?.paperId);
  const paperReviews = useQuery({
    queryKey: ["paper-reviews", paperId],
    queryFn: () => reviewApi.fetchPaperReviews(paperId, { page: 1, size: 20 }),
    enabled: !!paperId,
  });
  const dashboard = useQuery({
    queryKey: ["review-dashboard", paperId],
    queryFn: () => reviewApi.dashboard(paperId),
    enabled: !!paperId,
  });
  const history = useQuery({
    queryKey: ["review-history", paperId],
    queryFn: () => reviewApi.fetchRevisionHistory(paperId),
    enabled: !!paperId,
  });
  const attachmentId = uploadedAttachmentId ?? Number((q.data as any)?.attachmentId ?? 0);
  const attachmentMeta = useQuery({
    queryKey: ["review-attachment", id, attachmentId],
    queryFn: () => reviewApi.fetchAttachmentMetadata(id, attachmentId),
    enabled: attachmentId > 0,
    retry: false,
  });
  const attachmentExists = useQuery({
    queryKey: ["review-attachment-exists", id, attachmentId],
    queryFn: () => reviewApi.attachmentExists(id, attachmentId),
    enabled: attachmentId > 0,
    retry: false,
  });
  const attachment = useMutation({
    mutationFn: () =>
      file
        ? reviewApi.uploadAttachment(id, file)
        : Promise.reject(new Error("Choose an attachment first")),
    onSuccess: (data: any) => {
      toast.success("Review attachment uploaded");
      setUploadedAttachmentId(Number(data?.id ?? data?.attachmentId) || null);
      setFile(null);
      qc.invalidateQueries({ queryKey: ["review", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const editor = useMutation({
    mutationFn: () => reviewApi.editorDecision(id, { decision, comment: decisionComment }),
    onSuccess: () => {
      toast.success("Editorial decision saved");
      qc.invalidateQueries({ queryKey: ["review", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const submit = useMutation({
    mutationFn: () => reviewApi.submit(id, form),
    onSuccess: () => {
      toast.success("Review submitted");
      qc.invalidateQueries({ queryKey: ["review", id] });
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const updateReview = useMutation({
    mutationFn: () => reviewApi.update(id, form),
    onSuccess: () => {
      toast.success("Review evaluation updated");
      qc.invalidateQueries({ queryKey: ["review", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const deleteAttachment = useMutation({
    mutationFn: () => reviewApi.deleteAttachment(id),
    onSuccess: () => {
      toast.success("Review attachment deleted");
      qc.invalidateQueries({ queryKey: ["review", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const deleteReview = useMutation({
    mutationFn: () => reviewApi.remove(id),
    onSuccess: () => {
      toast.success("Review deleted");
      router.replace("/app/reviews");
      qc.invalidateQueries({ queryKey: ["my-reviews"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  if (q.isLoading) return <Loading />;
  if (!q.data) return <div className="p-10 text-sm text-slate-500">Review not found.</div>;
  const r = q.data as any;
  return (
    <>
      <PageHeader
        eyebrow={`PEER REVIEW · #${id}`}
        title={`Review for paper #${r.paperId}`}
        description={`Revision ${r.revisionNumber ?? 1} · Deadline ${formatDate(r.deadline)}`}
        action={
          <Link href="/app/reviews" className="text-xs font-semibold text-slate-500">
            <ArrowLeft size={14} className="mr-1 inline" /> Review queue
          </Link>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        {user?.role === "REVIEWER" ? (
          <Card>
            <CardContent className="space-y-5 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Evaluation</h2>
                <Badge tone={statusTone(r.status)}>{titleCase(r.status)}</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-semibold">Recommendation</label>
                  <select
                    className="field"
                    value={form.recommendation}
                    onChange={e => setForm({ ...form, recommendation: e.target.value })}
                  >
                    <option value="ACCEPT">Accept</option>
                    <option value="MINOR_REVISION">Minor revision</option>
                    <option value="MAJOR_REVISION">Major revision</option>
                    <option value="REJECT">Reject</option>
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-semibold">Overall score</label>
                  <select
                    className="field"
                    value={form.overallScore}
                    onChange={e => setForm({ ...form, overallScore: e.target.value })}
                  >
                    {["ONE", "TWO", "THREE", "FOUR", "FIVE"].map(x => (
                      <option key={x} value={x}>
                        {titleCase(x)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold">Comments for the author</label>
                <Textarea
                  rows={6}
                  value={form.commentsForAuthor}
                  onChange={e => setForm({ ...form, commentsForAuthor: e.target.value })}
                  placeholder="Provide constructive feedback for the author…"
                />
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold">
                  Confidential comments for the editor
                </label>
                <Textarea
                  rows={5}
                  value={form.commentsForEditor}
                  onChange={e => setForm({ ...form, commentsForEditor: e.target.value })}
                  placeholder="Share confidential editorial observations…"
                />
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-4">
                {r.submittedAt ? (
                  <Button
                    disabled={updateReview.isPending || !form.commentsForAuthor.trim()}
                    onClick={() => updateReview.mutate()}
                  >
                    <Send size={14} />
                    {updateReview.isPending ? "Updating…" : "Update evaluation"}
                  </Button>
                ) : (
                  <Button
                    disabled={submit.isPending || !form.commentsForAuthor.trim()}
                    onClick={() => submit.mutate()}
                  >
                    <Send size={14} />
                    {submit.isPending ? "Submitting…" : "Submit review"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-6">
              <h2 className="text-sm font-bold">Review details</h2>
              <p className="mt-2 text-xs text-slate-500">
                Your role can view this review record, but only assigned reviewers can submit an
                evaluation.
              </p>
            </CardContent>
          </Card>
        )}
        <div className="space-y-5">
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Assignment details</h2>
              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Paper</dt>
                  <dd className="font-semibold">#{r.paperId}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Reviewer</dt>
                  <dd className="font-semibold">#{r.reviewerId ?? "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Revision</dt>
                  <dd className="font-semibold">{r.revisionNumber ?? 1}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Deadline</dt>
                  <dd className="font-semibold">{formatDate(r.deadline)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Review attachment</h2>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Upload a supporting document for this review.
              </p>
              <Input
                type="file"
                className="mt-3 text-xs"
                onChange={e => setFile(e.target.files?.[0] ?? null)}
              />
              <Button
                size="sm"
                className="mt-3 w-full"
                disabled={!file || attachment.isPending}
                onClick={() => attachment.mutate()}
              >
                <Paperclip size={13} />
                {attachment.isPending ? "Uploading…" : "Upload attachment"}
              </Button>
              {attachmentId > 0 && (
                <div className="mt-3 rounded-xl border border-slate-100 p-3">
                  <p className="text-xs font-semibold">
                    {attachmentMeta.data?.originalFilename ?? `Attachment #${attachmentId}`}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {attachmentExists.data === false
                      ? "File not found"
                      : (attachmentMeta.data?.contentType ?? "Attachment")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <button
                      onClick={async () => {
                        try {
                          const blob = await reviewApi.downloadAttachment(id, attachmentId);
                          const url = URL.createObjectURL(blob.data);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = attachmentMeta.data?.originalFilename ?? "review-attachment";
                          a.click();
                          URL.revokeObjectURL(url);
                        } catch (e) {
                          toast.error(getErrorMessage(e));
                        }
                      }}
                      className="text-xs font-semibold text-indigo-600"
                    >
                      Download
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          const url = await reviewApi.attachmentUrl(id, attachmentId);
                          window.open(url, "_blank", "noopener,noreferrer");
                        } catch (e) {
                          toast.error(getErrorMessage(e));
                        }
                      }}
                      className="text-xs font-semibold text-indigo-600"
                    >
                      Open URL
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm("Delete this review attachment?"))
                          deleteAttachment.mutate();
                      }}
                      className="text-xs font-semibold text-rose-600"
                    >
                      Delete attachment
                    </button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          {user?.role === "ADMIN" && (
            <Card>
              <CardContent className="p-5">
                <h2 className="text-sm font-bold">Editorial decision</h2>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  For editors and administrators. Record the decision for this review round.
                </p>
                <select
                  className="field mt-3"
                  value={decision}
                  onChange={e => setDecision(e.target.value)}
                >
                  <option value="ACCEPT">Accept</option>
                  <option value="MINOR_REVISION">Minor revision</option>
                  <option value="MAJOR_REVISION">Major revision</option>
                  <option value="REJECT">Reject</option>
                </select>
                <Textarea
                  className="mt-3"
                  rows={3}
                  value={decisionComment}
                  onChange={e => setDecisionComment(e.target.value)}
                  placeholder="Decision comment…"
                />
                <Button
                  size="sm"
                  className="mt-3 w-full"
                  disabled={!decisionComment.trim() || editor.isPending}
                  onClick={() => editor.mutate()}
                >
                  {editor.isPending ? "Saving…" : "Save editorial decision"}
                </Button>
              </CardContent>
            </Card>
          )}
          {user?.role === "ADMIN" && (
            <>
              <Card>
                <CardContent className="p-5">
                  <h2 className="text-sm font-bold">Editorial dashboard</h2>
                  <StructuredDetails
                    data={dashboard.data}
                    empty="No editorial dashboard data is available."
                    className="mt-3"
                  />
                  <p className="mt-2 text-[10px] text-slate-400">
                    {(paperReviews.data as any)?.totalElements ?? 0} review records for this paper
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <h2 className="text-sm font-bold">Revision history</h2>
                  {history.isLoading ? (
                    <p className="mt-2 text-xs text-slate-400">Loading history…</p>
                  ) : (
                    <StructuredDetails
                      data={history.data}
                      empty="No revision history is available."
                      className="mt-3"
                    />
                  )}
                </CardContent>
              </Card>
              <Button
                variant="danger"
                className="w-full"
                disabled={deleteReview.isPending}
                onClick={() => {
                  if (window.confirm("Delete this review record?")) deleteReview.mutate();
                }}
              >
                Delete review record
              </Button>
            </>
          )}
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Review guidance</h2>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Be specific, evidence-based and constructive. Separate author-facing feedback from
                confidential editorial comments.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
