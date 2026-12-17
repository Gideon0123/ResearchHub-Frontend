"use client";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  FileSearch,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
export default function HomePage() {
  return (
    <main className="landing-root min-h-screen overflow-x-clip bg-[#fbfcff] text-slate-900">
      <header className="landing-nav sticky top-0 z-50 w-full border-b">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white">
              <BookOpenCheck size={21} />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Research<span className="text-indigo-600">Hub</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#workspace">Workspace</a>
            <a href="#workflow">How it works</a>
            <a href="#features">Capabilities</a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/login"
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="btn-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              Get started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>
      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-[1.05fr_.95fr] lg:pt-24">
        <div className="absolute -left-40 top-0 -z-0 h-96 w-96 rounded-full bg-indigo-100/70 blur-3xl" />
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
            <Sparkles size={14} /> A clearer way to do meaningful research
          </div>
          <h1 className="max-w-2xl text-5xl font-semibold leading-[1.08] tracking-[-.045em] text-slate-950 md:text-6xl">
            Research moves forward when{" "}
            <span className="text-indigo-600">everything connects.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
            From the first draft to peer review and publication, bring your research, people and
            process into one thoughtful workspace.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="btn-primary flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold"
            >
              Create your workspace <ArrowRight size={17} />
            </Link>
            <a
              href="#workspace"
              className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Explore the platform
            </a>
          </div>
          <div className="mt-10 flex items-center gap-5 text-xs font-medium text-slate-500">
            <span className="flex items-center gap-2">
              <ShieldCheck size={15} className="text-emerald-600" /> Role-aware access
            </span>
            <span className="flex items-center gap-2">
              <Workflow size={15} className="text-indigo-600" /> Connected workflows
            </span>
          </div>
        </div>
        <div className="relative z-10">
          <div className="absolute -right-8 -top-8 h-52 w-52 rounded-full bg-violet-200/50 blur-3xl" />
          <div className="relative rounded-[28px] border border-slate-200 bg-white p-3 shadow-[0_30px_100px_rgba(41,48,92,.15)]">
            <div className="landing-preview-bg rounded-[20px] bg-[#f7f8fc] p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-400">YOUR RESEARCH SPACE</p>
                  <h3 className="mt-1 text-lg font-bold">Good afternoon, researcher</h3>
                </div>
                <div className="h-9 w-9 rounded-full bg-indigo-100" />
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3">
                {[
                  ["Research papers", "08"],
                  ["In review", "03"],
                  ["Collaborators", "12"],
                ].map(([a, b]) => (
                  <div key={a} className="rounded-xl border border-slate-100 bg-white p-3">
                    <p className="text-[10px] text-slate-400">{a}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{b}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl border border-slate-100 bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Research activity</span>
                  <span className="text-[10px] text-slate-400">This month</span>
                </div>
                <div className="mt-5 flex h-28 items-end gap-2">
                  {[32, 48, 40, 67, 54, 82, 61, 95, 73, 88, 66, 100].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-md bg-indigo-200"
                      style={{ height: `${h}%`, opacity: 0.55 + h / 240 }}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-100 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <FileSearch size={14} className="text-indigo-600" /> Similarity report
                  </div>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="grid h-12 w-12 place-items-center rounded-full border-[5px] border-emerald-100 border-t-emerald-500 text-xs font-bold">
                      4%
                    </div>
                    <div>
                      <p className="text-xs font-semibold">Within threshold</p>
                      <p className="text-[10px] text-slate-400">Latest analysis</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 bg-white p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <MessagesSquare size={14} className="text-violet-600" /> Team discussion
                  </div>
                  <div className="mt-4 flex -space-x-2">
                    <span className="h-7 w-7 rounded-full border-2 border-white bg-amber-200" />
                    <span className="h-7 w-7 rounded-full border-2 border-white bg-indigo-200" />
                    <span className="h-7 w-7 rounded-full border-2 border-white bg-emerald-200" />
                    <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-slate-100 text-[9px] font-bold">
                      +4
                    </span>
                  </div>
                  <p className="mt-2 text-[10px] text-slate-400">Work better, together</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="features" className="border-y border-slate-100 bg-white py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-600">
              One connected platform
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
              Every stage of research, thoughtfully connected.
            </h2>
            <p className="mt-4 text-slate-600">
              A single place to create, evaluate, protect and share scholarly work.
            </p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                i: BookOpenCheck,
                t: "Research management",
                d: "Organise papers, categories, drafts and submissions.",
              },
              {
                i: Users,
                t: "Peer review",
                d: "Coordinate assignments, revisions and editorial decisions.",
              },
              {
                i: FileSearch,
                t: "Integrity analysis",
                d: "Run similarity checks and explore detailed reports.",
              },
              {
                i: MessagesSquare,
                t: "Collaboration",
                d: "Find researchers and stay connected through conversations.",
              },
            ].map(x => (
              <div key={x.t} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-6">
                <x.i className="text-indigo-600" size={23} />
                <h3 className="mt-5 font-semibold">{x.t}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="workflow" className="mx-auto max-w-7xl px-6 py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-indigo-600">
              Designed for progress
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
              Less coordination overhead. More time for the work.
            </h2>
            <p className="mt-5 max-w-xl leading-7 text-slate-600">
              Bring your drafts, reviews, reports and research relationships together. Clear status,
              focused actions and real-time conversations help your work keep moving.
            </p>
          </div>
          <div className="space-y-3">
            {[
              "Create and organise your research",
              "Submit work into a structured review workflow",
              "Check integrity and manage revisions",
              "Connect with researchers and collaborate",
            ].map((t, i) => (
              <div
                key={t}
                className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
                  0{i + 1}
                </span>
                <span className="text-sm font-semibold text-slate-700">{t}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 text-xs text-slate-500 sm:flex-row">
          <span>© {new Date().getFullYear()} ResearchHub. Built for scholarly progress.</span>
          <span>Research · Review · Integrity · Collaboration</span>
        </div>
      </footer>
    </main>
  );
}
