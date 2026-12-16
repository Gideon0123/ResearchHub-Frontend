"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Shield,
  Lock,
  Unlock,
  UserCheck,
  UserX,
  PauseCircle,
  AlertTriangle,
} from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/shared/DataTable";
import { Badge, statusTone } from "@/components/ui/badge";
import { adminApi } from "@/lib/api/endpoints";
import { toast } from "sonner";
import { getErrorMessage, titleCase } from "@/lib/utils";
import { useAuth } from "@/lib/auth/AuthProvider";
import type { User } from "@/types";

type UserAction = "enable" | "disable" | "unlock" | "lock" | "suspend";
const roles = ["ADMIN", "RESEARCHER", "STUDENT", "REVIEWER", "LECTURER"];

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [keyword, setKeyword] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [suspendDays, setSuspendDays] = useState<Record<number, string>>({});
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin-users", keyword, page],
    queryFn: () =>
      keyword.trim()
        ? adminApi.searchUsers({ keyword: keyword.trim(), page, size: 20 })
        : adminApi.users({ page, size: 20 }),
    enabled: currentUser?.role === "ADMIN",
  });

  const userDetails = useQuery({
    queryKey: ["admin-user-detail", selectedUserId],
    queryFn: () => adminApi.user(selectedUserId!),
    enabled: !!selectedUserId,
  });
  const update = useMutation({
    mutationFn: ({ id, action, days }: { id: number; action: UserAction; days?: number }) => {
      if (action === "suspend") return adminApi.suspend(id, days ?? 1);
      return adminApi[action](id);
    },
    onSuccess: async (_data, variables) => {
      toast.success(
        variables.action === "suspend"
          ? "User suspended"
          : `User ${variables.action === "lock" ? "locked" : variables.action === "unlock" ? "unlocked" : variables.action === "disable" ? "disabled" : "enabled"} successfully`,
      );
      await qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });
  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: number; role: string }) => adminApi.updateRole(id, role),
    onSuccess: () => {
      toast.success("User role updated");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });

  if (currentUser?.role !== "ADMIN")
    return (
      <div className="rounded-2xl border border-rose-100 bg-white p-10 text-center">
        <Shield className="mx-auto text-rose-500" size={28} />
        <h2 className="mt-3 font-bold">Administrator access required</h2>
        <p className="mt-1 text-xs text-slate-500">
          Your current role cannot access user administration.
        </p>
      </div>
    );

  const pageData = q.data as any;
  const rows: User[] = pageData?.content ?? [];
  const currentId = Number(currentUser?.id ?? currentUser?.userId);
  const columns = [
    {
      key: "id",
      label: "User",
      render: (u: User) => (
        <div className="min-w-[170px]">
          <p className="font-semibold text-slate-800">
            {u.firstName} {u.lastName}
          </p>
          <p className="mt-1 text-[10px] text-slate-400">{u.email}</p>
          <p className="mt-1 text-[10px] text-slate-400">{u.username ?? ""}</p>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (u: User) => (
        <select
          aria-label={`Change role for ${u.email}`}
          value={u.role ?? "STUDENT"}
          disabled={changeRole.isPending}
          onChange={e => changeRole.mutate({ id: Number(u.userId ?? u.id), role: e.target.value })}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700"
        >
          {roles.map(r => (
            <option key={r} value={r}>
              {titleCase(r)}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "status",
      label: "Account status",
      render: (u: User) => (
        <div className="space-y-1">
          <Badge tone={statusTone(u.status)}>{titleCase(u.status ?? "ACTIVE")}</Badge>
          {u.emailVerified === false && (
            <span className="block text-[10px] text-amber-600">Email unverified</span>
          )}
        </div>
      ),
    },
    {
      key: "access",
      label: "Login access",
      render: (u: User) => (
        <Badge tone={u.accountNonLocked === false ? "danger" : "success"}>
          {u.accountNonLocked === false ? "Locked" : "Unlocked"}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "Account actions",
      render: (u: User) => {
        const id = Number(u.userId ?? u.id);
        const isSelf = id === currentId;
        const disabled = update.isPending;
        const isDisabled = String(u.status).toUpperCase() === "DISABLED";
        const isSuspended = String(u.status).toUpperCase() === "SUSPENDED";
        return (
          <div className="flex min-w-[270px] flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedUserId(id)}>
              View
            </Button>
            <Button
              size="sm"
              variant={u.accountNonLocked === false ? "success" : "outline"}
              disabled={disabled || isSelf}
              title={isSelf ? "You cannot lock your own account" : undefined}
              onClick={() =>
                update.mutate({ id, action: u.accountNonLocked === false ? "unlock" : "lock" })
              }
            >
              {u.accountNonLocked === false ? (
                <>
                  <Unlock size={13} /> Unlock
                </>
              ) : (
                <>
                  <Lock size={13} /> Lock
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant={isDisabled ? "success" : "danger"}
              disabled={disabled || isSelf}
              title={isSelf ? "You cannot disable your own account" : undefined}
              onClick={() => update.mutate({ id, action: isDisabled ? "enable" : "disable" })}
            >
              {isDisabled ? (
                <>
                  <UserCheck size={13} /> Enable
                </>
              ) : (
                <>
                  <UserX size={13} /> Disable
                </>
              )}
            </Button>
            {!isSuspended && (
              <div className="flex items-center gap-1">
                <Input
                  aria-label={`Suspension duration for ${u.email}`}
                  type="number"
                  min="1"
                  max="365"
                  value={suspendDays[id] ?? "1"}
                  onChange={e => setSuspendDays(old => ({ ...old, [id]: e.target.value }))}
                  className="h-8 w-16 px-2 text-xs"
                />
                <Button
                  size="sm"
                  variant="warning"
                  disabled={disabled || isSelf || !(Number(suspendDays[id] ?? 1) > 0)}
                  title={
                    isSelf
                      ? "You cannot suspend your own account"
                      : "Suspend for the selected number of days"
                  }
                  onClick={() =>
                    update.mutate({ id, action: "suspend", days: Number(suspendDays[id] ?? 1) })
                  }
                >
                  <PauseCircle size={13} /> Suspend
                </Button>
              </div>
            )}
            {isSelf && (
              <span className="basis-full text-[10px] text-amber-600">
                Your own account cannot be locked, disabled or suspended here.
              </span>
            )}
            {isSuspended && (
              <span className="basis-full text-[10px] text-amber-600">
                Suspended. The supplied API collection does not include an unsuspend endpoint.
              </span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="ADMINISTRATION"
        title="User management"
        description="Search users and manage roles, login access, account availability and temporary suspensions."
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <Search size={15} className="absolute left-3 top-3 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Search by name, email, username, institution…"
              value={keyword}
              onChange={e => {
                setKeyword(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <p className="text-xs text-slate-400">
            {pageData?.totalElements ?? rows.length} accounts
          </p>
        </div>
        <DataTable rows={rows} loading={q.isLoading} empty="No users found." columns={columns} />
        <div className="flex items-center justify-between border-t border-slate-100 p-4">
          <span className="text-xs text-slate-400">
            Page {page} of {pageData?.totalPages ?? 1}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(v => v - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!pageData || pageData.last}
              onClick={() => setPage(v => v + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>
      {selectedUserId && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/50 p-4"
          onMouseDown={() => setSelectedUserId(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onMouseDown={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">User profile</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Account details returned by the Auth Service.
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setSelectedUserId(null)}>
                Close
              </Button>
            </div>
            {userDetails.isLoading ? (
              <p className="py-8 text-center text-xs text-slate-400">Loading account…</p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {Object.entries((userDetails.data as any) ?? {})
                  .filter(
                    ([key, value]) =>
                      value !== null && value !== undefined && typeof value !== "object",
                  )
                  .map(([key, value]) => (
                    <div key={key}>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {titleCase(key.replace(/([A-Z])/g, " $1"))}
                      </p>
                      <p className="mt-1 break-words text-xs font-semibold text-slate-700">
                        {String(value)}
                      </p>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        <AlertTriangle size={15} className="mt-0.5 shrink-0" /> Locking prevents login without
        disabling the account. Disabling changes account status. Suspension is time-based and
        requires a duration in days.
      </div>
    </>
  );
}
