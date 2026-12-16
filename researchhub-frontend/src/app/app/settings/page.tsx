"use client";
import type React from "react";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/AuthProvider";
import { authApi } from "@/lib/api/endpoints";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";
import { Save, ShieldAlert } from "lucide-react";

export default function SettingsPage() {
  const { user, refreshUser, signOut } = useAuth();
  const [oldPassword, setOld] = useState("");
  const [newPassword, setNew] = useState("");
  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    username: "",
    phoneNo: "",
    institution: "",
    faculty: "",
    department: "",
  });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user)
      setProfile({
        firstName: user.firstName ?? "",
        lastName: user.lastName ?? "",
        username: user.username ?? "",
        phoneNo: user.phoneNo ?? "",
        institution: user.institution ?? "",
        faculty: user.faculty ?? "",
        department: user.department ?? "",
      });
  }, [user]);

  const saveProfile = useMutation({
    mutationFn: () => authApi.updateUser(Number(user?.userId ?? user?.id), profile),
    onSuccess: async () => {
      toast.success("Profile updated");
      await refreshUser();
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  async function change(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.changePassword(oldPassword, newPassword);
      toast.success("Password changed");
      setOld("");
      setNew("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  async function logoutAll() {
    try {
      await authApi.logoutAll();
      toast.success("Signed out from all devices");
      window.location.assign("/login");
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  }
  async function deleteAccount() {
    const id = Number(user?.userId ?? user?.id);
    if (!id || !window.confirm("Permanently delete your account? This action cannot be undone."))
      return;
    try {
      await authApi.deleteUser(id);
      toast.success("Account deleted");
      await signOut();
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="PREFERENCES"
        title="Account settings"
        description="Manage your profile information, password and active sessions."
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <Card>
            <CardContent className="p-6">
              <h2 className="text-sm font-bold">Profile information</h2>
              <p className="mt-1 text-xs text-slate-400">
                Update the details displayed across ResearchHub.
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ["firstName", "First name"],
                    ["lastName", "Last name"],
                    ["username", "Username"],
                    ["phoneNo", "Phone number"],
                    ["institution", "Institution"],
                    ["faculty", "Faculty"],
                    ["department", "Department"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1.5 block text-xs font-semibold">{label}</label>
                    <Input
                      value={profile[key]}
                      onChange={e => setProfile(old => ({ ...old, [key]: e.target.value }))}
                    />
                  </div>
                ))}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Email</label>
                  <Input value={user?.email ?? ""} disabled />
                  <p className="mt-1 text-[10px] text-slate-400">
                    Email changes are not exposed by the supplied Postman collection.
                  </p>
                </div>
              </div>
              <Button
                className="mt-5"
                disabled={saveProfile.isPending}
                onClick={() => saveProfile.mutate()}
              >
                <Save size={14} />
                {saveProfile.isPending ? "Saving…" : "Save profile"}
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Change password</h2>
              <form onSubmit={change} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Current password</label>
                  <Input
                    type="password"
                    required
                    value={oldPassword}
                    onChange={e => setOld(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">New password</label>
                  <Input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={e => setNew(e.target.value)}
                  />
                </div>
                <Button className="w-full" disabled={busy}>
                  {busy ? "Updating…" : "Update password"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-5">
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Session security</h2>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Sign out from all active sessions on other devices. Your current session will also
                end.
              </p>
              <Button variant="outline" className="mt-4 w-full" onClick={logoutAll}>
                Sign out all devices
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-rose-600">
                <ShieldAlert size={17} />
                <h2 className="text-sm font-bold">Danger zone</h2>
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Permanently delete your ResearchHub account. This uses the account deletion endpoint
                and cannot be undone.
              </p>
              <Button variant="danger" className="mt-4 w-full" onClick={deleteAccount}>
                Delete my account
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
