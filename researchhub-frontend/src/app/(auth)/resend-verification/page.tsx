"use client";
import { useState } from "react";
import type React from "react";
import Link from "next/link";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/endpoints";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
export default function ResendVerificationPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.resendVerification(email);
      toast.success("Verification email requested. Check your inbox.");
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame
      title="Verify your email"
      subtitle="If you haven't received your verification message, request another one."
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-2 block text-xs font-semibold">Email address</label>
          <Input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@university.edu"
          />
        </div>
        <Button className="w-full" disabled={busy}>
          {busy ? "Sending…" : "Resend verification email"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        <Link href="/login" className="font-semibold text-indigo-600">
          Back to sign in
        </Link>
      </p>
    </AuthFrame>
  );
}
