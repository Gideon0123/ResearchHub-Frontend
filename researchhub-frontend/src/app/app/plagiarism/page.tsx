"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileSearch,
  RefreshCw,
  Download,
  Search,
  ShieldCheck,
  Eye,
  AlertTriangle,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StructuredDetails } from "@/components/shared/StructuredDetails";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/shared/DataTable";
import { Badge, statusTone } from "@/components/ui/badge";
import { plagiarismApi, researchApi } from "@/lib/api/endpoints";
import { formatDate, titleCase, getErrorMessage } from "@/lib/utils";
import { toast } from "sonner";
import { PaperPicker } from "@/components/shared/PaperPicker";
import type { Page, ResearchPaper } from "@/types";
import { useAuth } from "@/lib/auth/AuthProvider";

export default function PlagiarismPage() {
  const [paperId, setPaperId] = useState<number | null>(null);
  const [selectedCheckId, setSelectedCheckId] = useState<number | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: [isAdmin ? "all-checks" : "my-checks"],
    queryFn: () =>
      isAdmin
        ? plagiarismApi.all({ page: 1, size: 50 })
        : plagiarismApi.mine({ page: 1, size: 50 }),
  });
  const statistics = useQuery({
    queryKey: ["plagiarism-statistics"],
    queryFn: plagiarismApi.statistics,
    enabled: isAdmin,
  });
  const selectedCheck = useQuery({
    queryKey: ["plagiarism-check-detail", selectedCheckId],
    queryFn: () => plagiarismApi.getCheck(selectedCheckId!),
    enabled: !!selectedCheckId,
  });
  const checkStatus = useQuery({
    queryKey: ["plagiarism-status", selectedCheckId],
    queryFn: () => plagiarismApi.status(selectedCheckId!),
    enabled: !!selectedCheckId,
  });
  const paperStatus = useQuery({
    queryKey: ["plagiarism-paper-status", paperId],
    queryFn: () => plagiarismApi.statusByPaper(paperId!),
    enabled: !!paperId,
    retry: false,
  });
  const reportDetails = useQuery({
    queryKey: ["plagiarism-report", selectedCheckId],
    queryFn: () => plagiarismApi.report(selectedCheckId!),
    enabled: !!selectedCheckId,
  });
  const checkMatches = useQuery({
    queryKey: ["plagiarism-matches", selectedCheckId],
    queryFn: () => plagiarismApi.matches(selectedCheckId!, { page: 1, size: 20 }),
    enabled: !!selectedCheckId,
  });
  const matchDetail = useQuery({
    queryKey: ["plagiarism-match-detail", selectedMatchId],
    queryFn: () => plagiarismApi.match(selectedMatchId!),
    enabled: !!selectedMatchId,
  });
  const papersQuery = useQuery({
    queryKey: ["plagiarism-paper-titles"],
    queryFn: () =>
      isAdmin
        ? researchApi.papers({ page: 1, size: 100 })
        : researchApi.myPapers({ page: 1, size: 100 }),
  });
  const checksForPaper = useQuery({
    queryKey: ["plagiarism-checks-by-paper", paperId],
    queryFn: () => plagiarismApi.byPaper(paperId!, { page: 1, size: 20 }),
    enabled: !!paperId,
  });
  const extractedPaper = useQuery({
    queryKey: ["plagiarism-extract", paperId],
    queryFn: () => plagiarismApi.extract(paperId!),
    enabled: !!paperId,
    retry: false,
  });
  const latest = useQuery({
    queryKey: ["latest-plagiarism-check", paperId],
    queryFn: () => plagiarismApi.latest(paperId!),
    enabled: !!paperId,
    retry: false,
  });
  const rawPapers = papersQuery.data as Page<ResearchPaper> | ResearchPaper[] | undefined;
  const papers = Array.isArray(rawPapers) ? rawPapers : (rawPapers?.content ?? []);
  const paperTitle = (id: number) =>
    papers.find(p => p.id === id)?.title ?? `Research paper #${id}`;
  const rows = (q.data as any)?.content ?? [];

  const run = useMutation({
    mutationFn: () => {
      if (!paperId) throw new Error("Select a research paper.");
      return plagiarismApi.check(paperId);
    },
    onSuccess: async () => {
      toast.success("Plagiarism check requested");
      await qc.invalidateQueries({ queryKey: [isAdmin ? "all-checks" : "my-checks"] });
      await qc.invalidateQueries({ queryKey: ["latest-plagiarism-check", paperId] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const rerun = useMutation({
    mutationFn: () => {
      const checkId = Number((latest.data as any)?.id ?? (latest.data as any)?.checkId);
      if (!checkId) throw new Error("There is no previous check for this paper to re-run.");
      return plagiarismApi.rerun(checkId);
    },
    onSuccess: async () => {
      toast.success("A new analysis run has been requested");
      await qc.invalidateQueries({ queryKey: [isAdmin ? "all-checks" : "my-checks"] });
      await qc.invalidateQueries({ queryKey: ["latest-plagiarism-check", paperId] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => plagiarismApi.deleteCheck(id),
    onSuccess: () => {
      toast.success("Check deleted");
      qc.invalidateQueries({ queryKey: [isAdmin ? "all-checks" : "my-checks"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  async function download(id: number) {
    try {
      const r = await plagiarismApi.downloadReport(id);
      const u = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = u;
      a.download = `plagiarism-report-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(u);
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  }
  const filtered = rows.filter((r: any) =>
    `${paperTitle(Number(r.paperId))} ${r.status ?? ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const latestData = latest.data as any;
  const latestCheckId = latestData?.id ?? latestData?.checkId;
  const matchRows = Array.isArray(checkMatches.data)
    ? checkMatches.data
    : ((checkMatches.data as any)?.content ?? []);
  const reportSummary =
    (reportDetails.data as any)?.summary ??
    (reportDetails.data as any)?.description ??
    (reportDetails.data as any)?.message;

  return (
    <>
      <PageHeader
        eyebrow="RESEARCH INTEGRITY"
        title="Integrity centre"
        description="Run similarity analysis against a selected paper, review previous runs and download reports."
      />
      {isAdmin && (
        <div className="mb-5 grid gap-4 sm:grid-cols-3">
          {Object.entries((statistics.data as any) ?? {})
            .slice(0, 3)
            .map(([key, value]) => (
              <Card key={key}>
                <CardContent className="p-5">
                  <p className="text-xl font-bold">{String(value)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {titleCase(key.replace(/([A-Z])/g, " $1"))}
                  </p>
                </CardContent>
              </Card>
            ))}
        </div>
      )}
      <Card className="mb-5 overflow-hidden">
        <div className="grid gap-6 bg-gradient-to-r from-[#24215c] to-[#4338a8] p-6 text-white lg:grid-cols-[1fr_390px] lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-indigo-200">
              <ShieldCheck size={17} />
              <span className="text-[10px] font-bold uppercase tracking-[.18em]">
                Start a new analysis
              </span>
            </div>
            <h2 className="mt-2 text-xl font-semibold">Check your research before submission.</h2>
            <p className="mt-2 max-w-lg text-xs leading-5 text-indigo-100/75">
              Choose your paper by its title. ResearchHub supplies the paper ID in the background.
            </p>
          </div>
          <div className="space-y-2">
            <PaperPicker
              scope={isAdmin ? "all" : "mine"}
              value={paperId}
              onChange={paper => setPaperId(paper?.id ?? null)}
              placeholder="Search and select a paper…"
            />
            <div className="flex gap-2">
              <Button
                disabled={!paperId || run.isPending}
                onClick={() => run.mutate()}
                className="flex-1 bg-white text-indigo-800 hover:bg-indigo-50"
              >
                <FileSearch size={14} /> {run.isPending ? "Starting…" : "Run new check"}
              </Button>
              <Button
                variant="outline"
                disabled={!paperId || !latestCheckId || rerun.isPending}
                onClick={() => rerun.mutate()}
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <RefreshCw size={14} /> Re-run latest
              </Button>
            </div>
          </div>
        </div>
        {paperId && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs">
            <span className="font-semibold text-slate-700">{paperTitle(paperId)}</span>
            {latest.isLoading ? (
              <span className="text-slate-400">Checking previous runs…</span>
            ) : latestCheckId ? (
              <span className="text-slate-500">
                Latest run: <strong>{titleCase(latestData.status ?? "Available")}</strong> · #
                {latestCheckId}
              </span>
            ) : (
              <span className="text-slate-400">No previous check found for this paper yet.</span>
            )}
          </div>
        )}
      </Card>
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold">
              {isAdmin ? "All plagiarism analyses" : "Your analysis history"}
            </h2>
            <p className="mt-1 text-[10px] text-slate-400">
              Each row identifies the research paper by title, not only by its internal ID.
            </p>
          </div>
          <div className="relative w-full max-w-xs">
            <Search size={14} className="absolute left-3 top-3 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Filter by paper title or status…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <DataTable
          rows={filtered}
          loading={q.isLoading || papersQuery.isLoading}
          empty="No integrity checks yet."
          columns={[
            {
              key: "paperId",
              label: "Research paper",
              render: (r: any) => (
                <div>
                  <p className="max-w-[280px] truncate text-xs font-semibold text-slate-800">
                    {paperTitle(Number(r.paperId))}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Paper #{r.paperId} · Check #{r.id}
                  </p>
                </div>
              ),
            },
            {
              key: "similarityPercentage",
              label: "Similarity",
              render: (r: any) => (
                <span className="font-bold">{Number(r.similarityPercentage ?? 0).toFixed(1)}%</span>
              ),
            },
            {
              key: "passed",
              label: "Result",
              render: (r: any) => (
                <Badge tone={r.passed ? "success" : "warning"}>
                  {r.passed ? "Passed" : "Flagged"}
                </Badge>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (r: any) => <Badge tone={statusTone(r.status)}>{titleCase(r.status)}</Badge>,
            },
            { key: "createdAt", label: "Date", render: (r: any) => formatDate(r.createdAt) },
            {
              key: "actions",
              label: "Actions",
              render: (r: any) => (
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => download(r.id)}
                    className="text-xs font-semibold text-indigo-600"
                  >
                    <Download size={13} className="inline" /> Report
                  </button>
                  <button
                    onClick={() => {
                      setPaperId(Number(r.paperId));
                      setSelectedCheckId(Number(r.id));
                    }}
                    className="text-xs font-semibold text-slate-600"
                  >
                    <Eye size={13} className="inline" /> Details
                  </button>
                  {isAdmin && (
                    <button
                      onClick={() => {
                        if (window.confirm("Delete this plagiarism check?"))
                          remove.mutate(Number(r.id));
                      }}
                      className="text-xs font-semibold text-rose-600"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </Card>
      {selectedCheckId && (
        <Card className="mt-5">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                  Similarity analysis
                </p>
                <h2 className="mt-1 text-base font-bold">
                  Analysis details · Check #{selectedCheckId}
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  {paperId ? paperTitle(paperId) : "Selected research paper"}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedCheckId(null);
                  setSelectedMatchId(null);
                }}
              >
                Close details
              </Button>
            </div>
            {selectedCheck.isLoading || checkStatus.isLoading || reportDetails.isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Loading analysis details…
              </div>
            ) : (
              <>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Metric
                    label="Similarity score"
                    value={`${Number((selectedCheck.data as any)?.similarityPercentage ?? (reportDetails.data as any)?.similarityPercentage ?? 0).toFixed(2)}%`}
                    helper="Detected similarity"
                  />
                  <Metric
                    label="Threshold"
                    value={`${Number((reportDetails.data as any)?.thresholdPercentage ?? 20)}%`}
                    helper="Configured pass threshold"
                  />
                  <Metric
                    label="Total matches"
                    value={String((selectedCheck.data as any)?.totalMatches ?? matchRows.length)}
                    helper="Matched sources"
                  />
                  <Metric
                    label="Result"
                    value={titleCase(
                      (reportDetails.data as any)?.result ??
                        (selectedCheck.data as any)?.result ??
                        ((selectedCheck.data as any)?.passed ? "Passed" : "Under review"),
                    )}
                    helper="Analysis outcome"
                  />
                </div>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <section className="rounded-xl border border-slate-100 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold">Check record</h3>
                      <Badge tone={statusTone((selectedCheck.data as any)?.status)}>
                        {titleCase((selectedCheck.data as any)?.status ?? "Unknown")}
                      </Badge>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <DetailField
                        label="Check reference"
                        value={`#${(selectedCheck.data as any)?.id ?? selectedCheckId}`}
                      />
                      <DetailField
                        label="Research paper"
                        value={paperTitle(Number((selectedCheck.data as any)?.paperId ?? paperId))}
                      />
                      <DetailField
                        label="Similarity percentage"
                        value={`${Number((selectedCheck.data as any)?.similarityPercentage ?? 0).toFixed(2)}%`}
                      />
                      <DetailField
                        label="Total matches"
                        value={String((selectedCheck.data as any)?.totalMatches ?? 0)}
                      />
                      <DetailField
                        label="Created"
                        value={formatDate((selectedCheck.data as any)?.createdAt)}
                      />
                      <DetailField
                        label="Passed threshold"
                        value={
                          (selectedCheck.data as any)?.passed === true
                            ? "Yes"
                            : (selectedCheck.data as any)?.passed === false
                              ? "No"
                              : "Not available"
                        }
                      />
                    </div>
                  </section>
                  <section className="rounded-xl border border-slate-100 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold">Processing status</h3>
                      <Badge
                        tone={statusTone(
                          (checkStatus.data as any)?.status ?? (selectedCheck.data as any)?.status,
                        )}
                      >
                        {titleCase(
                          (checkStatus.data as any)?.status ??
                            (selectedCheck.data as any)?.status ??
                            "Unknown",
                        )}
                      </Badge>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <DetailField
                        label="Processing result"
                        value={titleCase(
                          (checkStatus.data as any)?.result ??
                            (selectedCheck.data as any)?.result ??
                            "Pending",
                        )}
                      />
                      <DetailField
                        label="Similarity score"
                        value={`${Number((checkStatus.data as any)?.similarityPercentage ?? (selectedCheck.data as any)?.similarityPercentage ?? 0).toFixed(2)}%`}
                      />
                      <DetailField
                        label="Started"
                        value={formatDate((checkStatus.data as any)?.startedAt)}
                      />
                      <DetailField
                        label="Completed"
                        value={formatDate((checkStatus.data as any)?.completedAt)}
                      />
                    </div>
                  </section>
                </div>
                <section className="mt-4 rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold">Report summary</h3>
                    <Button size="sm" variant="outline" onClick={() => download(selectedCheckId)}>
                      <Download size={13} /> Download report
                    </Button>
                  </div>
                  <p className="mt-3 text-sm font-semibold">
                    {(reportDetails.data as any)?.summaryTitle ??
                      titleCase((reportDetails.data as any)?.result ?? "Analysis summary")}
                  </p>
                  {typeof reportSummary === "string" ? (
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-500">
                      {reportSummary}
                    </p>
                  ) : reportSummary && typeof reportSummary === "object" ? (
                    <StructuredDetails data={reportSummary} className="mt-3" />
                  ) : (
                    <p className="mt-2 text-xs leading-6 text-slate-500">
                      The analysis report is available for download. No additional summary text was
                      returned.
                    </p>
                  )}
                </section>
                <section className="mt-4 rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xs font-bold">Matched sources</h3>
                    <Badge>{matchRows.length} found</Badge>
                  </div>
                  <div className="mt-3 space-y-2">
                    {matchRows.map((match: any, index: number) => (
                      <button
                        key={match.id ?? match.matchId ?? index}
                        onClick={() => setSelectedMatchId(Number(match.id ?? match.matchId))}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${selectedMatchId === Number(match.id ?? match.matchId) ? "border-indigo-300 bg-indigo-50" : "border-slate-100 hover:bg-slate-50"}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold">
                            {match.sourceTitle ??
                              match.title ??
                              match.sourceName ??
                              `Matched source ${index + 1}`}
                          </span>
                          <span className="mt-1 block text-[10px] text-slate-400">
                            {match.sourceUrl ??
                              match.source ??
                              match.matchType ??
                              "Similarity source"}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-bold text-indigo-600">
                          {Number(match.similarityPercentage ?? match.score ?? 0).toFixed(1)}%
                        </span>
                      </button>
                    ))}
                    {!matchRows.length && (
                      <p className="rounded-lg bg-slate-50 p-4 text-center text-xs text-slate-400">
                        No matches were returned for this check.
                      </p>
                    )}
                  </div>
                </section>
                {selectedMatchId && (
                  <section className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold">Matched source details</h3>
                      <button
                        onClick={() => setSelectedMatchId(null)}
                        className="text-[10px] font-semibold text-indigo-700"
                      >
                        Close
                      </button>
                    </div>
                    {matchDetail.isLoading ? (
                      <p className="py-5 text-xs text-slate-400">Loading source details…</p>
                    ) : (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <DetailField
                          label="Source title"
                          value={
                            (matchDetail.data as any)?.sourceTitle ??
                            (matchDetail.data as any)?.title ??
                            "Not provided"
                          }
                        />
                        <DetailField
                          label="Similarity"
                          value={`${Number((matchDetail.data as any)?.similarityPercentage ?? (matchDetail.data as any)?.score ?? 0).toFixed(2)}%`}
                        />
                        <DetailField
                          label="Source URL"
                          value={(matchDetail.data as any)?.sourceUrl ?? "Not provided"}
                        />
                        <DetailField
                          label="Match type"
                          value={titleCase(
                            (matchDetail.data as any)?.matchType ?? "Text similarity",
                          )}
                        />
                        <div className="sm:col-span-2">
                          <DetailField
                            label="Matched text"
                            value={
                              (matchDetail.data as any)?.matchedText ??
                              (matchDetail.data as any)?.sourceText ??
                              "No matched text was supplied."
                            }
                          />
                        </div>
                      </div>
                    )}
                  </section>
                )}
                {paperId && (
                  <section className="mt-4 rounded-xl border border-slate-100 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold">Paper extraction</h3>
                      <Badge tone={statusTone((paperStatus.data as any)?.status)}>
                        {titleCase((paperStatus.data as any)?.status ?? "Unavailable")}
                      </Badge>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                      <DetailField label="Paper title" value={paperTitle(paperId)} />
                      <DetailField
                        label="Checks on this paper"
                        value={String(
                          (checksForPaper.data as any)?.totalElements ??
                            checksForPaper.data?.content?.length ??
                            0,
                        )}
                      />
                      <DetailField
                        label="Extraction status"
                        value={titleCase(
                          (extractedPaper.data as any)?.status ??
                            (extractedPaper.data as any)?.extractionStatus ??
                            "Available",
                        )}
                      />
                    </div>
                    {(extractedPaper.data as any)?.text ||
                    (extractedPaper.data as any)?.extractedText ? (
                      <div className="mt-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Extracted text preview
                        </p>
                        <div className="mt-2 max-h-56 overflow-y-auto rounded-lg bg-slate-50 p-3 text-[11px] leading-6 text-slate-600">
                          {(extractedPaper.data as any).text ??
                            (extractedPaper.data as any).extractedText}
                        </div>
                      </div>
                    ) : (
                      <p className="mt-3 text-xs text-slate-400">
                        No extracted text preview was returned by the service.
                      </p>
                    )}
                  </section>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs text-indigo-800">
        <AlertTriangle size={15} className="mt-0.5 shrink-0" /> Re-running uses the latest check
        record for the selected paper because the backend rerun endpoint is addressed by check ID.
        You select the paper by title; the app resolves that check ID automatically.
      </div>
    </>
  );
}

function Metric({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-2 text-xl font-bold">{value}</p>
      <p className="mt-1 text-[10px] text-slate-400">{helper}</p>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] text-slate-400">{label}</p>
      <p className="mt-1 break-words text-xs font-semibold text-slate-700">
        {value || "Not available"}
      </p>
    </div>
  );
}
