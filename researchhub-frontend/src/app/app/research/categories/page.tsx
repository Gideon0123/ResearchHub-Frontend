"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, Tag, Trash2, Save, Search, X, Hash, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/shared/DataTable";
import { researchApi } from "@/lib/api/endpoints";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

export default function CategoriesPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [keyword, setKeyword] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const categories = useQuery({
    queryKey: ["categories", keyword],
    queryFn: () =>
      keyword.trim()
        ? researchApi.searchCategories({ keyword: keyword.trim(), page: 1, size: 100 })
        : researchApi.categories({ page: 1, size: 100 }),
  });
  const rows = categories.data?.content ?? [];
  const selectedCategory = useQuery({
    queryKey: ["research-category", selectedCategoryId],
    queryFn: () => researchApi.fetchCategoryById(selectedCategoryId!),
    enabled: selectedCategoryId !== null,
  });

  useEffect(() => {
    if (!selectedCategoryId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedCategoryId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCategoryId]);

  const save = useMutation({
    mutationFn: () =>
      editing
        ? researchApi.updateCategory(editing, { name, description })
        : researchApi.createCategory({ name, description }),
    onSuccess: () => {
      toast.success(editing ? "Category updated" : "Category created");
      setName("");
      setDescription("");
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: error => toast.error(getErrorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => researchApi.deleteCategory(id),
    onSuccess: () => {
      toast.success("Category deleted");
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
    onError: error => toast.error(getErrorMessage(error)),
  });

  function resetForm() {
    setEditing(null);
    setName("");
    setDescription("");
  }

  return (
    <>
      <PageHeader
        eyebrow="RESEARCH TAXONOMY"
        title="Research categories"
        description="Manage the categories researchers use to organise their papers."
        action={
          <Link href="/app/research" className="text-xs font-semibold text-slate-500">
            <ArrowLeft size={14} className="mr-1 inline" /> Research library
          </Link>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Tag size={17} />
              </span>
              <div>
                <h2 className="text-sm font-bold">
                  {editing ? "Edit category" : "Create category"}
                </h2>
                <p className="text-[10px] text-slate-400">Name and short description</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Category name</label>
                <Input
                  value={name}
                  onChange={event => setName(event.target.value)}
                  placeholder="e.g. Computer Science"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Description</label>
                <Textarea
                  rows={4}
                  value={description}
                  onChange={event => setDescription(event.target.value)}
                  placeholder="Describe the research area…"
                />
              </div>
              <Button
                className="w-full"
                disabled={!name.trim() || save.isPending}
                onClick={() => save.mutate()}
              >
                <Save size={14} />
                {save.isPending ? "Saving…" : editing ? "Update category" : "Create category"}
              </Button>
              {editing && (
                <Button variant="ghost" className="w-full" onClick={resetForm}>
                  Cancel edit
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold">Available categories</h2>
              <p className="mt-1 text-[10px] text-slate-400">{rows.length} categories</p>
            </div>
            <div className="relative w-full max-w-xs">
              <Search size={14} className="absolute left-3 top-3 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Search categories…"
                value={keyword}
                onChange={event => setKeyword(event.target.value)}
              />
            </div>
          </div>
          <DataTable
            rows={rows}
            loading={categories.isLoading}
            empty="No categories have been created."
            columns={[
              {
                key: "name",
                label: "Category",
                render: (row: any) => (
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId(Number(row.id))}
                    className="text-left font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {row.name}
                  </button>
                ),
              },
              { key: "description", label: "Description" },
              {
                key: "actions",
                label: "",
                render: (row: any) => (
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setEditing(row.id);
                        setName(row.name);
                        setDescription(row.description ?? "");
                      }}
                      className="text-xs font-semibold text-indigo-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => remove.mutate(row.id)}
                      className="text-xs font-semibold text-rose-600"
                    >
                      <Trash2 size={13} className="inline" /> Delete
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </Card>
      </div>

      {selectedCategoryId !== null && (
        <div
          className="glass-modal-backdrop fixed inset-0 z-[70] grid place-items-center p-4"
          onMouseDown={() => setSelectedCategoryId(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="category-detail-title"
            className="glass-modal-panel max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6 shadow-2xl"
            onMouseDown={event => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                  Fetch category by ID · #{selectedCategoryId}
                </p>
                <h2 id="category-detail-title" className="mt-2 text-xl font-bold">
                  {selectedCategory.data?.name ?? "Category details"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close category details"
                onClick={() => setSelectedCategoryId(null)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {selectedCategory.isLoading ? (
              <p className="py-10 text-center text-sm text-slate-400">Loading category…</p>
            ) : selectedCategory.isError ? (
              <div className="py-8">
                <p className="text-sm font-semibold">Unable to load this category.</p>
                <p className="mt-2 text-xs text-slate-500">
                  {getErrorMessage(selectedCategory.error)}
                </p>
                <Button className="mt-4" onClick={() => selectedCategory.refetch()}>
                  Try again
                </Button>
              </div>
            ) : selectedCategory.data ? (
              <div className="mt-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white/40 p-4">
                    <Hash size={16} className="mt-0.5 text-indigo-500" />
                    <div>
                      <p className="text-[10px] text-slate-400">Category ID</p>
                      <p className="mt-1 text-sm font-semibold">{selectedCategory.data.id}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white/40 p-4">
                    <BookOpen size={16} className="mt-0.5 text-indigo-500" />
                    <div>
                      <p className="text-[10px] text-slate-400">Category name</p>
                      <p className="mt-1 text-sm font-semibold">{selectedCategory.data.name}</p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-slate-200/70 bg-white/40 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Description
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {selectedCategory.data.description || "No description has been provided."}
                  </p>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      )}
    </>
  );
}
