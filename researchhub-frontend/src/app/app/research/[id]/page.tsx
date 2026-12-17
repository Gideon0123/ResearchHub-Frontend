"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Download,
  FileSearch,
  Send,
  UploadCloud,
  Trash2,
  Globe2,
  LockKeyhole,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StructuredDetails } from "@/components/shared/StructuredDetails";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge, statusTone } from "@/components/ui/badge";
import { Loading } from "@/components/shared/Loading";
import { researchApi, plagiarismApi } from "@/lib/api/endpoints";
import { formatDate, titleCase, getErrorMessage } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useEffect, useState } from "react";
import { ResearcherPicker } from "@/components/shared/ResearcherPicker";
export default function ResearchDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [reviewer, setReviewer] = useState<{
    id: number;
    firstName?: string;
    lastName?: string;
    username?: string;
    email?: string;
    institution?: string;
    department?: string;
    role?: string;
  } | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    abstractText: "",
    keywords: "",
    visibility: "PUBLIC",
  });
  const [nextStatus, setNextStatus] = useState("");
  const q = useQuery({
    queryKey: ["paper", id],
    queryFn: () => researchApi.paper(id),
    enabled: Number.isFinite(id),
  });
  const summary = useQuery({
    queryKey: ["paper-summary", id],
    queryFn: () => researchApi.summary(id),
    enabled: Number.isFinite(id),
  });
  const fileMeta = useQuery({
    queryKey: ["paper-file-metadata", id],
    queryFn: () => researchApi.fileMetadata(id),
    enabled: Number.isFinite(id),
    retry: false,
  });
  const authorId = Number((q.data as any)?.authorId);
  const authorPapers = useQuery({
    queryKey: ["author-papers", authorId],
    queryFn: () => researchApi.papersByAuthor(authorId, { page: 1, size: 10 }),
    enabled: !!authorId,
  });
  useEffect(() => {
    if (q.data)
      setEditForm({
        title: q.data.title ?? "",
        abstractText: q.data.abstractText ?? "",
        keywords: q.data.keywords ?? "",
        visibility: q.data.visibility ?? "PUBLIC",
      });
  }, [q.data]);
  const submit = useMutation({
    mutationFn: () => researchApi.submitPaper(id),
    onSuccess: () => {
      toast.success("Paper submitted");
      qc.invalidateQueries({ queryKey: ["paper", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const check = useMutation({
    mutationFn: () => plagiarismApi.check(id),
    onSuccess: () => {
      toast.success("Integrity check started");
      qc.invalidateQueries({ queryKey: ["my-checks"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const assign = useMutation({
    mutationFn: () =>
      reviewer
        ? researchApi.assignReviewer(id, reviewer.id)
        : Promise.reject(new Error("Select a reviewer first")),
    onSuccess: () => {
      toast.success("Reviewer assigned");
      qc.invalidateQueries({ queryKey: ["paper", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const publish = useMutation({
    mutationFn: () => researchApi.publish(id),
    onSuccess: () => {
      toast.success("Paper published");
      qc.invalidateQueries({ queryKey: ["paper", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const update = useMutation({
    mutationFn: () => researchApi.updatePaper(id, editForm),
    onSuccess: () => {
      toast.success("Research paper updated");
      setEditing(false);
      qc.invalidateQueries({ queryKey: ["paper", id] });
      qc.invalidateQueries({ queryKey: ["my-papers"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const status = useMutation({
    mutationFn: () => researchApi.changeStatus(id, nextStatus),
    onSuccess: () => {
      toast.success("Paper status updated");
      qc.invalidateQueries({ queryKey: ["paper", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const removeFile = useMutation({
    mutationFn: () => researchApi.deleteFile(id),
    onSuccess: () => {
      toast.success("Manuscript removed");
      qc.invalidateQueries({ queryKey: ["paper", id] });
      qc.invalidateQueries({ queryKey: ["paper-file-metadata", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const removePaper = useMutation({
    mutationFn: () => researchApi.deletePaper(id),
    onSuccess: () => {
      toast.success("Research paper deleted");
      router.replace("/app/research");
      qc.invalidateQueries({ queryKey: ["my-papers"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const upload = useMutation({
    mutationFn: () =>
      file ? researchApi.uploadPaper(id, file) : Promise.reject(new Error("Choose a file first")),
    onSuccess: () => {
      toast.success("Manuscript uploaded");
      setFile(null);
      qc.invalidateQueries({ queryKey: ["paper", id] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  if (q.isLoading) return <Loading />;
  if (q.isError || !q.data)
    return (
      <main className="grid min-h-[60vh] place-items-center px-5 py-12">
        <div className="w-full max-w-lg rounded-3xl border border-slate-200/80 bg-white/80 p-8 text-center shadow-xl shadow-slate-900/5 backdrop-blur-xl">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
            <FileSearch size={25} />
          </span>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[.2em] text-indigo-600">
            Paper unavailable
          </p>
          <h1 className="mt-2 text-xl font-bold text-slate-900">We couldn’t load this paper</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            The paper may have moved, or the service may be temporarily unavailable. Try again or
            return to the research library.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="outline" onClick={() => q.refetch()} disabled={q.isFetching}>
              {q.isFetching ? "Trying again…" : "Try again"}
            </Button>
            <Link
              href="/app/research"
              className="btn-primary inline-flex items-center rounded-xl px-4 py-2 text-sm font-semibold"
            >
              Return to library
            </Link>
          </div>
        </div>
      </main>
    );
  const p = q.data;
  async function download() {
    try {
      const r = await researchApi.downloadPaper(id);
      const url = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `paper-${id}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  }
  return (
    <>
      <PageHeader
        eyebrow={`RESEARCH PAPER · #${id}`}
        title={p.title}
        description={`Created ${formatDate(p.createdAt)} · Last updated ${formatDate(p.updatedAt)}`}
        action={
          <Link href="/app/research" className="text-xs font-semibold text-slate-500">
            <ArrowLeft className="mr-1 inline" size={14} /> All papers
          </Link>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={statusTone(p.status)}>{titleCase(p.status)}</Badge>
                <Badge tone="info">{titleCase(p.visibility)}</Badge>
                {p.categoryName && <Badge>{p.categoryName}</Badge>}
              </div>
              <h2 className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-400">
                Abstract
              </h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {p.abstractText || "No abstract has been added."}
              </p>
              <h2 className="mt-6 text-xs font-bold uppercase tracking-wider text-slate-400">
                Keywords
              </h2>
              <p className="mt-2 text-sm text-slate-600">{p.keywords || "No keywords provided."}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Manuscript</h2>
              <p className="mt-1 text-xs text-slate-400">
                Upload a new manuscript version or download the current file.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-xs font-semibold text-slate-600 hover:border-indigo-400">
                  <UploadCloud size={16} className="text-indigo-600" />
                  {file?.name ?? "Choose file"}
                  <input
                    type="file"
                    className="hidden"
                    onChange={e => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <Button
                  size="sm"
                  disabled={!file || upload.isPending}
                  onClick={() => upload.mutate()}
                >
                  Upload manuscript
                </Button>
                <Button size="sm" variant="outline" onClick={download}>
                  <Download size={14} /> Download
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={removeFile.isPending}
                  onClick={() => {
                    if (window.confirm("Remove the uploaded manuscript file?")) removeFile.mutate();
                  }}
                >
                  Remove file
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Paper actions</h2>
              <div className="mt-4 space-y-2">
                <Button variant="outline" className="w-full" onClick={() => setEditing(v => !v)}>
                  {editing ? "Close editor" : "Edit paper details"}
                </Button>
                {editing && (
                  <div className="space-y-2 rounded-xl border border-slate-200 p-3">
                    <Input
                      value={editForm.title}
                      onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                      placeholder="Paper title"
                    />
                    <textarea
                      className="field min-h-24"
                      value={editForm.abstractText}
                      onChange={e => setEditForm({ ...editForm, abstractText: e.target.value })}
                      placeholder="Abstract"
                    />
                    <Input
                      value={editForm.keywords}
                      onChange={e => setEditForm({ ...editForm, keywords: e.target.value })}
                      placeholder="Keywords"
                    />
                    <select
                      className="field"
                      value={editForm.visibility}
                      onChange={e => setEditForm({ ...editForm, visibility: e.target.value })}
                    >
                      <option value="PUBLIC">Public</option>
                      <option value="PRIVATE">Private</option>
                    </select>
                    <Button
                      className="w-full"
                      disabled={update.isPending || !editForm.title.trim()}
                      onClick={() => update.mutate()}
                    >
                      Save changes
                    </Button>
                  </div>
                )}
                <div className="border-t border-slate-100 pt-3">
                  <label className="mb-2 block text-[10px] font-semibold text-slate-500">
                    Change workflow status
                  </label>
                  <div className="flex gap-2">
                    <select
                      className="field min-w-0 flex-1"
                      value={nextStatus}
                      onChange={e => setNextStatus(e.target.value)}
                    >
                      <option value="">Choose status…</option>
                      {[
                        "DRAFT",
                        "SUBMITTED",
                        "UNDER_REVIEW",
                        "REVISION_REQUIRED",
                        "APPROVED",
                        "REJECTED",
                        "PUBLISHED",
                      ].map(v => (
                        <option key={v} value={v}>
                          {titleCase(v)}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={!nextStatus || status.isPending}
                      onClick={() => status.mutate()}
                    >
                      Update
                    </Button>
                  </div>
                </div>
                <Button
                  className="w-full"
                  disabled={
                    submit.isPending || p.status === "SUBMITTED" || p.status === "PUBLISHED"
                  }
                  onClick={() => submit.mutate()}
                >
                  <Send size={14} /> Submit for review
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={check.isPending}
                  onClick={() => check.mutate()}
                >
                  <FileSearch size={14} /> Run integrity check
                </Button>
                {user?.role === "ADMIN" && (
                  <div className="border-t border-slate-100 pt-3">
                    <label className="mb-2 block text-[10px] font-semibold text-slate-500">
                      Assign reviewer
                    </label>
                    <ResearcherPicker
                      value={reviewer?.id ?? null}
                      selectedResearcher={reviewer}
                      onChange={setReviewer}
                      allowedRoles={["REVIEWER"]}
                      placeholder="Search reviewer by name…"
                    />
                    <Button
                      size="sm"
                      className="mt-2 w-full"
                      disabled={!reviewer || assign.isPending}
                      onClick={() => assign.mutate()}
                    >
                      Assign reviewer
                    </Button>
                  </div>
                )}
                {(user?.role === "ADMIN" || user?.role === "REVIEWER") && (
                  <Button
                    variant="outline"
                    className="w-full"
                    disabled={publish.isPending || p.status === "PUBLISHED"}
                    onClick={() => publish.mutate()}
                  >
                    Publish paper
                  </Button>
                )}
              </div>
              <p className="mt-3 text-[10px] leading-5 text-slate-400">
                Actions are sent to the corresponding research and plagiarism services through the
                API Gateway.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Paper details</h2>
              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Author ID</dt>
                  <dd className="font-semibold">{p.authorId ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Category</dt>
                  <dd className="font-semibold">{p.categoryName ?? p.categoryId ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Visibility</dt>
                  <dd className="flex items-center gap-1 font-semibold">
                    {p.visibility === "PUBLIC" ? <Globe2 size={12} /> : <LockKeyhole size={12} />}{" "}
                    {titleCase(p.visibility)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-400">Status</dt>
                  <dd>
                    <Badge tone={statusTone(p.status)}>{titleCase(p.status)}</Badge>
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Research summary</h2>
              {summary.isLoading ? (
                <p className="mt-3 text-xs text-slate-400">Loading summary…</p>
              ) : (
                <StructuredDetails
                  data={summary.data}
                  empty="No research summary is available."
                  className="mt-3"
                />
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Other papers by this author</h2>
              <div className="mt-3 space-y-2">
                {((authorPapers.data as any)?.content ?? [])
                  .filter((paper: any) => paper.id !== id)
                  .map((paper: any) => (
                    <Link
                      key={paper.id}
                      href={`/app/research/${paper.id}`}
                      className="block rounded-lg border border-slate-100 p-2.5 text-xs font-semibold text-indigo-600 hover:bg-slate-50"
                    >
                      {paper.title}
                    </Link>
                  ))}
                {!((authorPapers.data as any)?.content ?? []).filter(
                  (paper: any) => paper.id !== id,
                ).length && (
                  <p className="text-xs text-slate-400">
                    No other papers are listed for this author.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">File metadata</h2>
              {fileMeta.isError ? (
                <p className="mt-2 text-xs text-slate-400">No manuscript metadata is available.</p>
              ) : (
                <StructuredDetails
                  data={fileMeta.data}
                  empty="No manuscript metadata is available."
                  className="mt-3"
                />
              )}
            </CardContent>
          </Card>
          <Button
            variant="danger"
            className="w-full"
            disabled={removePaper.isPending}
            onClick={() => {
              if (
                window.confirm(
                  "Permanently delete this research paper? This action cannot be undone.",
                )
              )
                removePaper.mutate();
            }}
          >
            Delete research paper
          </Button>
        </div>
      </div>
    </>
  );
}
