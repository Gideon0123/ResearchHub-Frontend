import Link from "next/link";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

type ResultPanelProps = {
  tone: "success" | "error" | "info";
  title: string;
  description: string;
  action?: { label: string; href: string };
};

const appearances = {
  success: { icon: CheckCircle2, color: "bg-emerald-50 text-emerald-700" },
  error: { icon: AlertCircle, color: "bg-red-50 text-red-700" },
  info: { icon: Info, color: "bg-indigo-50 text-indigo-700" },
};

export function ResultPanel({ tone, title, description, action }: ResultPanelProps) {
  const { icon: Icon, color } = appearances[tone];

  return (
    <section className="auth-form-card w-full max-w-[440px]" aria-labelledby="result-title">
      <span className={`mb-5 grid h-12 w-12 place-items-center rounded-2xl ${color}`}>
        <Icon size={24} aria-hidden="true" />
      </span>
      <h1 id="result-title" className="text-2xl font-bold tracking-tight text-slate-900">
        {title}
      </h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
      {action && (
        <Link
          href={action.href}
          className="btn-primary mt-6 inline-flex rounded-xl px-5 py-3 text-sm font-semibold"
        >
          {action.label}
        </Link>
      )}
    </section>
  );
}
