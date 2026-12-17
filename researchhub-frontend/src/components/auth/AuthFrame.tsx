"use client";
import type React from "react";
import Link from "next/link";
import { BookOpenCheck, ShieldCheck, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
export function AuthFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_.92fr]">
      <section className="relative hidden overflow-hidden bg-[#111827] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -left-40 top-20 h-[500px] w-[500px] rounded-full bg-indigo-600/20 blur-[100px]" />
        <div className="absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-violet-600/20 blur-[100px]" />
        <Link href="/" className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500">
            <BookOpenCheck size={20} />
          </span>
          <span className="text-lg font-bold">
            Research<span className="text-indigo-300">Hub</span>
          </span>
        </Link>
        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.06] px-3 py-1.5 text-xs font-semibold text-indigo-200">
            <Sparkles size={13} /> Your research, in one place
          </span>
          <h1 className="mt-7 text-5xl font-semibold leading-[1.12] tracking-[-.04em]">
            Make space for the work that{" "}
            <span className="text-indigo-300">moves knowledge forward.</span>
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-slate-400">
            A connected workspace for research creation, peer review, integrity and collaboration.
          </p>
          <div className="mt-10 space-y-4 text-sm text-slate-300">
            <p className="flex items-center gap-3">
              <ShieldCheck size={17} className="text-emerald-400" /> Secure, role-aware research
              workflows
            </p>
            <p className="flex items-center gap-3">
              <BookOpenCheck size={17} className="text-indigo-300" /> One place from draft to
              publication
            </p>
          </div>
        </div>
        <p className="relative text-xs text-slate-600">
          © {new Date().getFullYear()} ResearchHub · Built for scholarly progress
        </p>
      </section>
      <section className="auth-panel relative flex items-center justify-center px-5 py-12">
        <div className="absolute right-5 top-5">
          <ThemeToggle />
        </div>
        <div className="auth-form-card w-full max-w-[440px]">
          <Link href="/" className="mb-10 flex items-center justify-center gap-2 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white">
              <BookOpenCheck size={18} />
            </span>
            <span className="font-bold">
              Research<span className="text-indigo-600">Hub</span>
            </span>
          </Link>
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-indigo-600">
              Welcome to ResearchHub
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{title}</h2>
            <p className="mt-2 text-sm text-slate-500">{subtitle}</p>
          </div>
          {children}
          <p className="mt-8 text-center text-[11px] text-slate-400">
            By continuing, you agree to use this platform responsibly and respectfully.
          </p>
        </div>
      </section>
    </main>
  );
}
