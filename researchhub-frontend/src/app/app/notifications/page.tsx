"use client";

import type { ReactNode } from "react";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Trash2, Inbox, Clock, MailOpen, Mail, Tag } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, statusTone } from "@/components/ui/badge";
import { notificationApi } from "@/lib/api/endpoints";
import { formatDate, titleCase, getErrorMessage } from "@/lib/utils";
import { toast } from "sonner";
import type { Notification } from "@/types";

type NotificationDetail = Notification & { sentAt?: string };

export default function NotificationsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const detail = useQuery({
    queryKey: ["notification-detail", selectedId],
    queryFn: () => notificationApi.get(selectedId!),
    enabled: selectedId !== null,
  });
  const query = useQuery({
    queryKey: ["notifications", unreadOnly],
    queryFn: () =>
      unreadOnly
        ? notificationApi.unread({ page: 1, size: 30 })
        : notificationApi.mine({ page: 1, size: 30 }),
  });
  const rows = query.data?.content ?? [];

  const refresh = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["notifications"] }),
      qc.invalidateQueries({ queryKey: ["unread-count"] }),
    ]);
  };

  const mark = useMutation({
    mutationFn: (id: number) => notificationApi.markRead(id),
    onSuccess: refresh,
    onError: error => toast.error(getErrorMessage(error)),
  });
  const markAll = useMutation({
    mutationFn: notificationApi.readAll,
    onSuccess: async () => {
      toast.success("All notifications marked as read");
      await refresh();
    },
    onError: error => toast.error(getErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => notificationApi.remove(id),
    onSuccess: async () => {
      toast.success("Notification deleted");
      await refresh();
      if (selectedId !== null) setSelectedId(null);
    },
    onError: error => toast.error(getErrorMessage(error)),
  });

  const selected = detail.data as NotificationDetail | undefined;

  return (
    <>
      <PageHeader
        eyebrow="UPDATES"
        title="Notifications"
        description="Stay up to date with submissions, review activity, integrity checks and collaboration."
        action={
          <Button
            variant="outline"
            onClick={() => markAll.mutate()}
            disabled={markAll.isPending || rows.length === 0}
          >
            <CheckCheck size={15} /> Mark all as read
          </Button>
        }
      />

      <Card>
        <div className="flex items-center gap-2 border-b border-slate-100 p-4">
          <Button
            size="sm"
            variant={!unreadOnly ? "primary" : "outline"}
            onClick={() => setUnreadOnly(false)}
          >
            All notifications
          </Button>
          <Button
            size="sm"
            variant={unreadOnly ? "primary" : "outline"}
            onClick={() => setUnreadOnly(true)}
          >
            Unread only
          </Button>
        </div>
        <CardContent className="p-0">
          {rows.map(notification => (
            <article
              key={notification.id}
              className={`flex gap-4 border-b border-slate-100 px-5 py-5 last:border-0 ${notification.read ? "" : "bg-indigo-50/30"}`}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <Bell size={17} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setSelectedId(notification.id)}
                    className="text-left text-xs font-bold text-slate-800 hover:text-indigo-600"
                  >
                    {notification.title}
                  </button>
                  <Badge tone={statusTone(notification.status)}>
                    {titleCase(notification.type ?? notification.status)}
                  </Badge>
                  {!notification.read && (
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" aria-label="Unread" />
                  )}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-500">
                  {notification.message}
                </p>
                <p className="mt-2 text-[10px] text-slate-400">
                  {formatDate(notification.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                {!notification.read && (
                  <button
                    onClick={() => mark.mutate(notification.id)}
                    className="text-[10px] font-semibold text-indigo-600"
                  >
                    Mark read
                  </button>
                )}
                <button
                  onClick={() => setSelectedId(notification.id)}
                  className="text-[10px] font-semibold text-slate-500"
                >
                  View details
                </button>
                <button
                  aria-label="Delete notification"
                  onClick={() => remove.mutate(notification.id)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </article>
          ))}
          {!rows.length && !query.isLoading && (
            <div className="py-16 text-center">
              <Inbox className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 text-sm font-semibold">You're all caught up</p>
              <p className="mt-1 text-xs text-slate-400">New updates will appear here.</p>
            </div>
          )}
          {query.isLoading && (
            <div className="p-10 text-center text-xs text-slate-400">Loading notifications…</div>
          )}
          {query.isError && (
            <div className="p-8 text-center text-xs text-rose-500">
              {getErrorMessage(query.error)}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedId !== null && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/50 p-4"
          onMouseDown={() => setSelectedId(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="notification-detail-title"
            className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onMouseDown={event => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                  Notification centre
                </p>
                <h2 id="notification-detail-title" className="mt-1 text-sm font-bold">
                  Notification details
                </h2>
              </div>
              <Button size="sm" variant="outline" onClick={() => setSelectedId(null)}>
                Close
              </Button>
            </div>
            {detail.isLoading ? (
              <p className="py-10 text-center text-xs text-slate-400">Loading notification…</p>
            ) : detail.isError ? (
              <div className="py-8">
                <p className="text-xs text-rose-500">{getErrorMessage(detail.error)}</p>
                <Button className="mt-3" size="sm" onClick={() => detail.refetch()}>
                  Try again
                </Button>
              </div>
            ) : selected ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone(selected.status)}>{titleCase(selected.status)}</Badge>
                    <Badge>{titleCase(selected.type ?? "GENERAL")}</Badge>
                    <Badge tone={selected.read ? "success" : "info"}>
                      {selected.read ? "Read" : "Unread"}
                    </Badge>
                  </div>
                  <h3 className="mt-3 text-base font-bold">{selected.title}</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {selected.message}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailItem
                    icon={<HashIcon />}
                    label="Notification ID"
                    value={`#${selected.id}`}
                  />
                  <DetailItem
                    icon={<Tag size={15} />}
                    label="Category"
                    value={titleCase(selected.type ?? "General")}
                  />
                  <DetailItem
                    icon={<Clock size={15} />}
                    label="Created"
                    value={formatDate(selected.createdAt)}
                  />
                  <DetailItem
                    icon={<Mail size={15} />}
                    label="Delivery status"
                    value={titleCase(selected.status ?? "Unknown")}
                  />
                  {selected.sentAt && (
                    <DetailItem
                      icon={<MailOpen size={15} />}
                      label="Sent"
                      value={formatDate(selected.sentAt)}
                    />
                  )}
                </div>
                {!selected.read && (
                  <Button
                    className="w-full"
                    onClick={() => mark.mutate(selected.id)}
                    disabled={mark.isPending}
                  >
                    <CheckCheck size={14} /> Mark as read
                  </Button>
                )}
              </div>
            ) : null}
          </section>
        </div>
      )}
    </>
  );
}

function HashIcon() {
  return <span className="text-sm font-bold">#</span>;
}

function DetailItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 p-3">
      <span className="mt-0.5 text-indigo-500">{icon}</span>
      <div>
        <p className="text-[10px] text-slate-400">{label}</p>
        <p className="mt-1 text-xs font-semibold">{value}</p>
      </div>
    </div>
  );
}
