"use client";
import type React from "react";
import Link from "next/link";
import { useState } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/endpoints";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.forgotPassword(email);
      toast.success("If the account exists, reset instructions have been sent.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame
      title="Reset your password"
      subtitle="We'll send a reset link to your registered email address."
    >
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-xs font-semibold text-slate-700">Email address</label>
        <Input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@university.edu"
        />
        <Button disabled={busy} className="w-full">
          {busy ? "Sending…" : "Send reset instructions"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-indigo-600">
          Back to sign in
        </Link>
      </p>
    </AuthFrame>
  );
}
