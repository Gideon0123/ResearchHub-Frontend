"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { reviewApi } from "@/lib/api/endpoints";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { PaperPicker } from "@/components/shared/PaperPicker";
import { ResearcherPicker, type ResearcherOption } from "@/components/shared/ResearcherPicker";

export default function AssignReviewPage() {
  const [paperId, setPaperId] = useState<number | null>(null);
  const [reviewer, setReviewer] = useState<ResearcherOption | null>(null);
  const [deadline, setDeadline] = useState("");
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => {
      if (!paperId || !reviewer) throw new Error("Select a paper and a reviewer.");
      return reviewApi.assign(paperId, reviewer.id, deadline);
    },
    onSuccess: async () => {
      toast.success("Reviewer assignment created");
      await qc.invalidateQueries({ queryKey: ["my-reviews"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  return (
    <>
      <PageHeader
        eyebrow="EDITORIAL WORKFLOW"
        title="Assign a reviewer"
        description="Choose a submitted research paper and a reviewer by their names. Internal IDs are resolved automatically."
        action={
          <Link href="/app/reviews" className="text-xs font-semibold text-slate-500">
            <ArrowLeft size={14} className="mr-1 inline" /> Review workspace
          </Link>
        }
      />
      <Card className="max-w-2xl">
        <CardContent className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <ClipboardCheck size={18} />
            </span>
            <div>
              <h2 className="text-sm font-bold">Assignment details</h2>
              <p className="text-[10px] text-slate-400">
                The review service records the paper, reviewer and deadline.
              </p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold">Research paper</label>
              <PaperPicker
                scope="all"
                value={paperId}
                onChange={p => setPaperId(p?.id ?? null)}
                placeholder="Search paper title…"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold">Reviewer</label>
              <ResearcherPicker
                value={reviewer?.id ?? null}
                selectedResearcher={reviewer}
                onChange={setReviewer}
                allowedRoles={["REVIEWER"]}
                placeholder="Search reviewers by name or institution…"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold">Review deadline</label>
              <Input
                type="datetime-local"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
              />
            </div>
          </div>
          <Button
            className="mt-5"
            disabled={!paperId || !reviewer || !deadline || m.isPending}
            onClick={() => m.mutate()}
          >
            {m.isPending ? "Assigning…" : "Assign reviewer"}
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
