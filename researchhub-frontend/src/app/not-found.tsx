import Link from "next/link";
import { BookOpenCheck } from "lucide-react";
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8fc] px-6">
      <div className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-white">
          <BookOpenCheck size={25} />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-indigo-600">
          404 · Page not found
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">
          This page isn't in your workspace.
        </h1>
        <p className="mt-3 text-sm text-slate-500">
          The link may be outdated or the page may have moved.
        </p>
        <Link
          href="/"
          className="btn-primary mt-6 inline-flex rounded-xl px-5 py-3 text-sm font-semibold"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
