"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { authApi } from "@/lib/api/endpoints";
function VerifyEmailContent() {
  const params = useSearchParams();
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      setState("error");
      return;
    }
    authApi
      .verifyEmail(token)
      .then(() => setState("success"))
      .catch(() => setState("error"));
  }, [params]);
  return (
    <AuthFrame
      title="Email verification"
      subtitle="Confirm your email to activate your research account."
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
        {state === "loading" ? (
          <LoaderCircle className="mx-auto animate-spin text-indigo-600" size={32} />
        ) : state === "success" ? (
          <CheckCircle2 className="mx-auto text-emerald-600" size={36} />
        ) : (
          <div className="text-rose-600">Verification link is invalid or expired.</div>
        )}
        <p className="mt-4 text-sm font-semibold">
          {state === "loading"
            ? "Verifying your email…"
            : state === "success"
              ? "Your email is verified."
              : "We couldn't verify this email."}
        </p>
        <Link href="/login" className="mt-5 inline-flex text-sm font-semibold text-indigo-600">
          Continue to sign in
        </Link>
      </div>
    </AuthFrame>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading…</div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
