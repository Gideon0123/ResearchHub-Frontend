"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save, UploadCloud } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { researchApi } from "@/lib/api/endpoints";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
export default function NewResearchPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const cats = useQuery({
    queryKey: ["categories"],
    queryFn: () => researchApi.categories({ page: 1, size: 100 }),
  });
  const [form, setForm] = useState({
    title: "",
    abstractText: "",
    keywords: "",
    categoryId: "",
    visibility: "PUBLIC",
  });
  const [file, setFile] = useState<File | null>(null);
  const mutation = useMutation({
    mutationFn: () =>
      researchApi.createPaper({
        ...form,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
      }),
    onSuccess: async (p: any) => {
      toast.success("Research paper created");
      if (file && p?.id) {
        try {
          await researchApi.uploadPaper(p.id, file);
          toast.success("Manuscript uploaded");
        } catch (e) {
          toast.error(`Paper created, but upload failed: ${getErrorMessage(e)}`);
        }
      }
      await qc.invalidateQueries({ queryKey: ["my-papers"] });
      router.push(p?.id ? `/app/research/${p.id}` : "/app/research");
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const categories = cats.data?.content ?? [];
  return (
    <>
      <PageHeader
        eyebrow="NEW SUBMISSION"
        title="Create a research paper"
        description="Add the core details first. You can upload the manuscript now or later."
        action={
          <Link href="/app/research" className="text-xs font-semibold text-slate-500">
            <ArrowLeft className="mr-1 inline" size={14} /> Back to library
          </Link>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card>
          <CardContent className="space-y-5 p-6">
            <div>
              <label className="mb-2 block text-xs font-semibold">Paper title</label>
              <Input
                required
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="A concise, descriptive research title"
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold">Abstract</label>
              <Textarea
                required
                value={form.abstractText}
                onChange={e => setForm({ ...form, abstractText: e.target.value })}
                placeholder="Summarise the research problem, approach and contribution…"
                rows={7}
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold">Keywords</label>
              <Input
                value={form.keywords}
                onChange={e => setForm({ ...form, keywords: e.target.value })}
                placeholder="e.g. machine learning, public health, data science"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold">Research category</label>
                <select
                  className="field"
                  value={form.categoryId}
                  onChange={e => setForm({ ...form, categoryId: e.target.value })}
                >
                  <option value="">Select a category</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-xs font-semibold">Visibility</label>
                <select
                  className="field"
                  value={form.visibility}
                  onChange={e => setForm({ ...form, visibility: e.target.value })}
                >
                  <option value="PUBLIC">Public</option>
                  <option value="PRIVATE">Private</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold">
                Manuscript file <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 hover:border-indigo-400">
                <UploadCloud className="text-indigo-600" size={20} />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold">
                    {file?.name ?? "Choose a PDF or document"}
                  </span>
                  <span className="mt-1 block text-[10px] text-slate-400">
                    Your backend accepts a multipart `file` field.
                  </span>
                </span>
                <input
                  type="file"
                  className="hidden"
                  onChange={e => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-5">
              <Link href="/app/research">
                <Button variant="outline">Cancel</Button>
              </Link>
              <Button
                disabled={
                  mutation.isPending || !form.title || !form.abstractText || !form.categoryId
                }
                onClick={() => mutation.mutate()}
              >
                <Save size={15} />
                {mutation.isPending ? "Saving…" : "Save research paper"}
              </Button>
            </div>
          </CardContent>
        </Card>
        <Card className="h-fit">
          <CardContent className="p-5">
            <p className="text-xs font-bold">Before you submit</p>
            <ul className="mt-4 space-y-3 text-xs leading-5 text-slate-500">
              <li>• Use a clear title that reflects your research scope.</li>
              <li>• Keep the abstract concise and focused on your contribution.</li>
              <li>• Add searchable keywords to improve discoverability.</li>
              <li>• Upload the current manuscript version before submission.</li>
              <li>• Submission moves the paper into your backend review workflow.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
