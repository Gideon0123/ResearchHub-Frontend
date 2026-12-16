"use client";
import type React from "react";
import { Suspense } from "react";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/endpoints";
import { toast } from "sonner";
function ResetPasswordContent() {
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.resetPassword(params.get("token") ?? "", password);
      toast.success("Password updated. You can sign in now.");
      window.location.assign("/login");
    } catch {
      toast.error("The reset link may be invalid or expired.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame title="Choose a new password" subtitle="Create a secure password for your account.">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-xs font-semibold">New password</label>
        <Input
          type="password"
          minLength={8}
          required
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="New password"
        />
        <Button disabled={busy} className="w-full">
          {busy ? "Updating…" : "Update password"}
        </Button>
      </form>
    </AuthFrame>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading…</div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
