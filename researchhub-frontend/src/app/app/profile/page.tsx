"use client";

import type { ReactNode } from "react";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth/AuthProvider";
import { authApi } from "@/lib/api/endpoints";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/shared/Loading";
import { formatDate, getErrorMessage } from "@/lib/utils";
import {
  Mail,
  Phone,
  Building2,
  GraduationCap,
  UserRound,
  ShieldCheck,
  CalendarDays,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";

type Profile = {
  id: number;
  firstName?: string;
  lastName?: string;
  email: string;
  username?: string;
  phoneNo?: string;
  role?: string;
  department?: string;
  faculty?: string;
  institution?: string;
  status?: string;
  emailVerified?: boolean;
  accountNonLocked?: boolean;
  registeredAt?: string;
};

export default function ProfilePage() {
  const { user } = useAuth();
  const profile = useQuery({
    queryKey: ["current-logged-in-user"],
    queryFn: authApi.getCurrentLoggedInUser,
  });
  const data = (profile.data ?? user) as Profile | null;
  const fullName =
    [data?.firstName, data?.lastName].filter(Boolean).join(" ") || "ResearchHub member";

  return (
    <>
      <PageHeader
        eyebrow="MY ACCOUNT"
        title="My profile"
        description="Your personal and academic details associated with your ResearchHub account."
        action={
          <Button variant="outline" onClick={() => profile.refetch()} disabled={profile.isFetching}>
            <RefreshCw size={14} /> Refresh details
          </Button>
        }
      />
      {profile.isLoading ? (
        <Loading label="Loading your profile…" />
      ) : profile.isError ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-semibold">We could not load your latest profile.</p>
            <p className="mt-2 text-xs text-slate-500">{getErrorMessage(profile.error)}</p>
            <Button className="mt-4" onClick={() => profile.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <Card>
            <CardContent className="p-6">
              <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl font-bold text-white">
                {(data?.firstName?.[0] ?? data?.email?.[0] ?? "R").toUpperCase()}
                {data?.lastName?.[0]?.toUpperCase() ?? ""}
              </div>
              <h2 className="mt-4 text-center text-lg font-bold">{fullName}</h2>
              <p className="mt-1 text-center text-xs text-slate-500">
                @{data?.username || "username unavailable"}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <Badge>{data?.role || "MEMBER"}</Badge>
                <Badge tone={data?.status === "ACTIVE" ? "success" : "neutral"}>
                  {data?.status || "UNKNOWN"}
                </Badge>
              </div>
              <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-xs">
                <p className="flex items-center gap-2 text-slate-500">
                  <Mail size={14} /> {data?.email}
                </p>
                <p className="flex items-center gap-2 text-slate-500">
                  <Phone size={14} /> {data?.phoneNo || "No phone number added"}
                </p>
                <p className="flex items-center gap-2 text-slate-500">
                  <CalendarDays size={14} /> Joined {formatDate(data?.registeredAt)}
                </p>
              </div>
              <Link
                href="/app/settings"
                className="mt-5 block text-center text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Edit account settings
              </Link>
            </CardContent>
          </Card>
          <div className="space-y-5">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <GraduationCap size={18} className="text-indigo-500" />
                  <h2 className="text-sm font-bold">Academic information</h2>
                </div>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Info
                    label="Institution"
                    value={data?.institution}
                    icon={<Building2 size={15} />}
                  />
                  <Info label="Faculty" value={data?.faculty} icon={<GraduationCap size={15} />} />
                  <Info
                    label="Department"
                    value={data?.department}
                    icon={<UserRound size={15} />}
                  />
                  <Info
                    label="ResearchHub user ID"
                    value={data?.id != null ? String(data.id) : undefined}
                    icon={<UserRound size={15} />}
                  />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-indigo-500" />
                  <h2 className="text-sm font-bold">Account verification and security</h2>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <SecurityItem
                    label="Email verification"
                    value={data?.emailVerified ? "Verified" : "Not verified"}
                    positive={Boolean(data?.emailVerified)}
                  />
                  <SecurityItem
                    label="Login access"
                    value={data?.accountNonLocked === false ? "Locked" : "Enabled"}
                    positive={data?.accountNonLocked !== false}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Info({ label, value, icon }: { label: string; value?: string; icon: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-100 p-4">
      <div className="flex items-center gap-2 text-slate-400">
        {icon}
        <span className="text-[10px] font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-2 text-sm font-semibold">{value || "Not provided"}</p>
    </div>
  );
}

function SecurityItem({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-100 p-4">
      <div>
        <p className="text-[10px] text-slate-400">{label}</p>
        <p className="mt-1 text-xs font-semibold">{value}</p>
      </div>
      <span
        className={`h-2.5 w-2.5 rounded-full ${positive ? "bg-emerald-500" : "bg-amber-500"}`}
      />
    </div>
  );
}
