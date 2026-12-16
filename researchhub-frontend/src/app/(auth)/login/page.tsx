"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/AuthProvider";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";
export default function LoginPage() {
  const { signIn } = useAuth();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  async function submit(values: LoginInput) {
    setBusy(true);
    try {
      await signIn(values.email, values.password);
      toast.success("Welcome back");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFrame title="Welcome back" subtitle="Sign in to continue your research journey.">
      <form onSubmit={handleSubmit(submit)} className="space-y-5">
        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-700">Email address</label>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@university.edu"
            {...register("email")}
          />
          {errors.email && <p className="mt-1 text-[11px] text-rose-600">{errors.email.message}</p>}
        </div>
        <div>
          <div className="mb-2 flex justify-between">
            <label className="text-xs font-semibold text-slate-700">Password</label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              type={show ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              {...register("password")}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-3 top-3 text-slate-400"
            >
              {show ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-[11px] text-rose-600">{errors.password.message}</p>
          )}
        </div>
        <Button type="submit" disabled={busy} className="w-full py-3">
          {busy ? "Signing in…" : "Sign in to your workspace"} <ArrowRight size={16} />
        </Button>
      </form>
      <div className="mt-5 text-center text-xs text-slate-500">
        Need another verification email?{" "}
        <Link href="/resend-verification" className="font-semibold text-indigo-600">
          Resend it
        </Link>
      </div>
      <div className="mt-4 text-center text-sm text-slate-500">
        New to ResearchHub?{" "}
        <Link href="/register" className="font-semibold text-indigo-600 hover:underline">
          Create an account
        </Link>
      </div>
    </AuthFrame>
  );
}
