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
export default function RegisterPage() {
  type RegistrationForm = {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    password: string;
    phoneNo: string;
    institution: string;
    faculty: string;
    department: string;
  };
  const [form, setForm] = useState<RegistrationForm>({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    phoneNo: "",
    institution: "",
    faculty: "",
    department: "",
  });
  const [busy, setBusy] = useState(false);
  const update = (key: string, value: string) => setForm(old => ({ ...old, [key]: value }));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.register(form);
      toast.success("Account created. Check your email to verify your account.");
      window.location.assign("/login?registered=1");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  const fields: [keyof RegistrationForm, string, string][] = [
    ["firstName", "First name", "Ada"],
    ["lastName", "Last name", "Okafor"],
    ["username", "Username", "ada.okafor"],
    ["email", "University email", "ada@university.edu"],
    ["phoneNo", "Phone number", "+234…"],
    ["institution", "Institution", "University name"],
    ["faculty", "Faculty", "Faculty of Science"],
    ["department", "Department", "Computer Science"],
  ];
  return (
    <AuthFrame
      title="Create your account"
      subtitle="Set up your academic profile and start collaborating."
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {fields.map(([key, label, placeholder]) => (
            <div key={key}>
              <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                {label}
              </label>
              <Input
                required={["firstName", "lastName", "username", "email", "phoneNo"].includes(key)}
                type={key === "email" ? "email" : "text"}
                placeholder={placeholder}
                value={form[key]}
                onChange={e => update(key, e.target.value)}
              />
            </div>
          ))}
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">Password</label>
          <Input
            required
            type="password"
            minLength={8}
            placeholder="Uppercase, lowercase and number"
            value={form.password}
            onChange={e => update("password", e.target.value)}
          />
          <p className="mt-1 text-[10px] text-slate-400">
            At least 8 characters with uppercase, lowercase and a number.
          </p>
        </div>
        <Button disabled={busy} className="w-full py-3">
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <div className="mt-6 text-center text-sm text-slate-500">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-indigo-600 hover:underline">
          Sign in
        </Link>
      </div>
    </AuthFrame>
  );
}
