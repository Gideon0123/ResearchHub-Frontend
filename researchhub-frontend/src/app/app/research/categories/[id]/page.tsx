"use client";

import type { ReactNode } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, CalendarDays, Hash, Tag } from "lucide-react";
import { researchApi } from "@/lib/api/endpoints";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/shared/Loading";
import { getErrorMessage } from "@/lib/utils";

export default function CategoryDetailsPage() {
  const params = useParams<{ id: string }>();
  const categoryId = Number(params.id);
  const category = useQuery({
    queryKey: ["research-category", categoryId],
    queryFn: () => researchApi.fetchCategoryById(categoryId),
    enabled: Number.isInteger(categoryId) && categoryId > 0,
  });

  return (
    <>
      <PageHeader
        eyebrow="RESEARCH TAXONOMY"
        title={category.data?.name || "Category details"}
        description="Explore the details of this research category."
        action={
          <Link href="/app/research/categories">
            <Button variant="outline">
              <ArrowLeft size={14} /> All categories
            </Button>
          </Link>
        }
      />
      {category.isLoading ? (
        <Loading label="Loading category details…" />
      ) : category.isError ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-semibold">Unable to load this category.</p>
            <p className="mt-2 text-xs text-slate-500">{getErrorMessage(category.error)}</p>
            <Button className="mt-4" onClick={() => category.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : category.data ? (
        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Tag size={22} />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Research category
                  </p>
                  <h2 className="mt-1 text-xl font-bold">{category.data.name}</h2>
                </div>
              </div>
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Description
                </h3>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                  {category.data.description ||
                    "No description has been provided for this category."}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h3 className="text-sm font-bold">Category information</h3>
              <div className="mt-4 space-y-4">
                <Meta
                  icon={<Hash size={15} />}
                  label="Category ID"
                  value={String(category.data.id)}
                />
                <Meta
                  icon={<BookOpen size={15} />}
                  label="Category name"
                  value={category.data.name}
                />
                <Meta
                  icon={<CalendarDays size={15} />}
                  label="Resource type"
                  value="Research classification"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </>
  );
}

function Meta({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-indigo-500">{icon}</span>
      <div>
        <p className="text-[10px] text-slate-400">{label}</p>
        <p className="mt-1 text-xs font-semibold">{value}</p>
      </div>
    </div>
  );
}
