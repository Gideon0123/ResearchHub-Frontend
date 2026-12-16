"use client";
import React from "react";
import { Badge, statusTone } from "@/components/ui/badge";
import { formatDate, titleCase } from "@/lib/utils";
export type Column<T> = { key: string; label: string; render?: (row: T) => React.ReactNode };
export function DataTable<T extends object>({
  rows,
  columns,
  loading,
  empty = "No records found",
}: {
  rows: T[];
  columns: Column<T>[];
  loading?: boolean;
  empty?: string;
}) {
  if (loading)
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
        ))}
      </div>
    );
  if (!rows.length) return <div className="p-12 text-center text-sm text-slate-500">{empty}</div>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead className="border-b border-slate-100 bg-slate-50/70 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            {columns.map(c => (
              <th key={c.key} className="px-5 py-3 font-bold">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => (
            <tr key={(row as { id?: string | number }).id ?? i} className="table-row">
              {columns.map(c => (
                <td key={c.key} className="px-5 py-4 text-[13px] text-slate-600">
                  {c.render ? (
                    c.render(row)
                  ) : c.key.toLowerCase().includes("status") ? (
                    <Badge tone={statusTone(String((row as Record<string, any>)[c.key]))}>
                      {titleCase(String((row as Record<string, any>)[c.key]))}
                    </Badge>
                  ) : c.key.toLowerCase().includes("date") || c.key.toLowerCase().includes("at") ? (
                    formatDate((row as Record<string, any>)[c.key])
                  ) : (
                    String((row as Record<string, any>)[c.key] ?? "—")
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
