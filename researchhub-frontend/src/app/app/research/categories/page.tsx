"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Tag, Trash2, Save, Search } from "lucide-react";
import Link from "next/link";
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
  const queryClient = useQueryClient();

  const categories = useQuery({
    queryKey: ["categories", keyword],
    queryFn: () =>
      keyword.trim()
        ? researchApi.searchCategories({ keyword: keyword.trim(), page: 1, size: 100 })
        : researchApi.categories({ page: 1, size: 100 }),
  });
  const rows = categories.data?.content ?? [];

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
                  <Link
                    href={`/app/research/categories/${row.id}`}
                    className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    {row.name}
                  </Link>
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
    </>
  );
}
