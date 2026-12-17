import Link from "next/link";
import { ArrowLeft, BookOpenCheck, SearchX } from "lucide-react";
export default function NotFound() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#11131b] px-6 py-16 text-white">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-violet-600/15 blur-3xl" />
      <div className="relative w-full max-w-xl rounded-3xl border border-white/10 bg-white/[.06] p-8 text-center shadow-2xl shadow-black/30 backdrop-blur-2xl sm:p-12">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-indigo-500/15 text-indigo-300">
          <BookOpenCheck size={27} />
        </div>
        <p className="mt-7 text-xs font-bold uppercase tracking-[.22em] text-indigo-300">
          404 · Page not found
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          This page isn’t in your workspace.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-300">
          The link may be outdated, or the page may have moved. Head back to ResearchHub and find
          what you need from there.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold">
            <ArrowLeft size={15} /> Return home
          </Link>
          <Link href="/app/research" className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
            <SearchX size={15} /> Browse papers
          </Link>
        </div>
      </div>
    </main>
  );
}
