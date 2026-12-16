"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center">
      <h2 className="text-lg font-bold">This workspace view couldn't load</h2>
      <p className="mt-2 text-sm text-slate-500">Your work is safe. Try loading this page again.</p>
      <Button className="mt-5" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
