import type { ReactNode } from "react";

type StructuredDetailsProps = {
  data: unknown;
  empty?: string;
  className?: string;
};

function labelize(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b(id|url|api)\b/gi, match => match.toUpperCase())
    .replace(/^./, character => character.toUpperCase());
}

function renderValue(value: unknown): ReactNode {
  if (value === null || value === undefined || value === "") return "Not provided";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString();
  if (typeof value === "string") return value;
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function StructuredDetails({
  data,
  empty = "No details are available.",
  className = "",
}: StructuredDetailsProps) {
  if (data === null || data === undefined || data === "") {
    return <p className={`text-xs text-slate-400 ${className}`}>{empty}</p>;
  }

  if (Array.isArray(data)) {
    if (!data.length) return <p className={`text-xs text-slate-400 ${className}`}>{empty}</p>;
    return (
      <div className={`space-y-2 ${className}`}>
        {data.map((item, index) => (
          <article key={index} className="rounded-xl border border-slate-100 p-3">
            {isRecord(item) ? (
              <RecordDetails data={item} />
            ) : (
              <p className="text-xs leading-5">
                {String(renderValue(item) ?? "Details unavailable")}
              </p>
            )}
          </article>
        ))}
      </div>
    );
  }

  if (isRecord(data)) {
    const entries = Object.entries(data).filter(
      ([, value]) => value !== null && value !== undefined && value !== "",
    );
    if (!entries.length) return <p className={`text-xs text-slate-400 ${className}`}>{empty}</p>;
    return (
      <div className={`grid gap-3 sm:grid-cols-2 ${className}`}>
        <RecordDetails data={data} />
      </div>
    );
  }

  return (
    <p className={`whitespace-pre-wrap break-words text-xs leading-6 text-slate-600 ${className}`}>
      {String(renderValue(data))}
    </p>
  );
}

function RecordDetails({ data }: { data: Record<string, unknown> }) {
  return (
    <>
      {Object.entries(data).map(([key, value]) => {
        if (value === null || value === undefined || value === "") return null;
        const primitive = renderValue(value);
        if (primitive !== null) {
          return (
            <div key={key} className="min-w-0 rounded-lg bg-slate-50 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {labelize(key)}
              </p>
              <p className="mt-1 break-words whitespace-pre-wrap text-xs font-medium leading-5 text-slate-700">
                {primitive}
              </p>
            </div>
          );
        }
        if (Array.isArray(value)) {
          return (
            <div key={key} className="sm:col-span-2">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {labelize(key)}
              </p>
              <StructuredDetails data={value} empty="No entries" />
            </div>
          );
        }
        if (isRecord(value)) {
          return (
            <div key={key} className="sm:col-span-2 rounded-xl border border-slate-100 p-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {labelize(key)}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <RecordDetails data={value} />
              </div>
            </div>
          );
        }
        return null;
      })}
    </>
  );
}
