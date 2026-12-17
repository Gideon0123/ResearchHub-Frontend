"use client";

import type React from "react";
import { Suspense } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { ArrowDown, Check, CheckCheck, MessageCircle, Plus, Search, Send, UserRound } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loading } from "@/components/shared/Loading";
import { conversationApi, collaborationApi, authApi } from "@/lib/api/endpoints";
import { ResearcherPicker, type ResearcherOption } from "@/components/shared/ResearcherPicker";
import { useConversationSocket } from "@/lib/realtime/useConversationSocket";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getErrorMessage } from "@/lib/utils";
import { isOwnMessage } from "@/lib/presentation";
import { toast } from "sonner";
import type { ChatMessage, Conversation } from "@/types";

function ConversationsContent() {
  const { user } = useAuth();
  const params = useSearchParams();
  const initialId = Number(params.get("id")) || undefined;
  const [selected, setSelected] = useState<number | undefined>(initialId);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [participant, setParticipant] = useState<ResearcherOption | null>(null);
  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);
  const [presence, setPresence] = useState<Record<number, boolean>>({});
  const bottom = useRef<HTMLDivElement>(null);
  const messageScroller = useRef<HTMLDivElement>(null);
  const shouldStickToBottom = useRef(true);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const qc = useQueryClient();

  const currentUserQuery = useQuery({
    queryKey: ["current-logged-in-user"],
    queryFn: authApi.getCurrentLoggedInUser,
    staleTime: 30_000,
  });
  const list = useQuery({ queryKey: ["conversations"], queryFn: conversationApi.mine });
  const conversations = list.data ?? [];
  const currentUserId = Number(currentUserQuery.data?.id ?? user?.id ?? user?.userId);

  const directory = useQuery({
    queryKey: ["conversation-researcher-directory"],
    queryFn: () => collaborationApi.researchers({ page: 1, size: 100 }),
    staleTime: 60_000,
  });
  const directoryPeople = (directory.data as any)?.content ?? [];

  useEffect(() => {
    if (!selected && conversations.length) setSelected(conversations[0].id);
  }, [selected, conversations]);

  const selectedConversation = conversations.find(c => c.id === selected);
  const conversationDetails = useQuery({
    queryKey: ["conversation-detail", selected],
    queryFn: () => conversationApi.get(selected!),
    enabled: !!selected,
  });
  const conversationUnread = useQuery({
    queryKey: ["conversation-unread-by-id", selected],
    queryFn: () => conversationApi.unreadByConversation(selected!),
    enabled: !!selected,
  });
  const activeConversation =
    (conversationDetails.data as Conversation | undefined) ?? selectedConversation;

  const history = useQuery({
    queryKey: ["conversation-messages", selected],
    queryFn: () => conversationApi.messages(selected!, { page: 1, size: 50 }),
    enabled: !!selected && Number.isFinite(currentUserId),
  });
  const presenceQuery = useQuery({
    queryKey: ["conversation-presence", selected],
    queryFn: () => conversationApi.presence(selected!),
    enabled: !!selected,
  });

  useEffect(() => {
    const participants = presenceQuery.data?.participants ?? [];
    if (participants.length) {
      setPresence(
        Object.fromEntries(participants.map((p: any) => [p.userId, p.online])) as Record<
          number,
          boolean
        >,
      );
    }
  }, [presenceQuery.data]);

  const baseMessages = (history.data as any)?.content ?? [];
  const acknowledgeRef = useRef<(id: number) => void>(() => {});
  const readRef = useRef<(id: number) => void>(() => {});

  const onMessage = (m: ChatMessage) => {
    setLiveMessages(old => (old.some(x => x.id === m.id) ? old : [...old, m]));

    if (Number(m.senderId) !== currentUserId) {
      setTimeout(() => {
        acknowledgeRef.current?.(m.id);
        readRef.current?.(m.id);
      }, 250);
    }
  };

  const handlers = useMemo(
    () => ({
      onMessage,
      onStatus: (v: any) =>
        setLiveMessages(old =>
          old.map(m =>
            m.id === v.messageId
              ? { ...m, deliveredAt: v.deliveredAt ?? m.deliveredAt, readAt: v.readAt ?? m.readAt }
              : m,
          ),
        ),
      onPresence: (v: any) => setPresence(old => ({ ...old, [v.userId]: v.online })),
      onRead: () => {},
      onError: (v: any) =>
        toast.error(typeof v === "string" ? v : "Conversation connection error"),
    }),
    [currentUserId],
  );

  const socket = useConversationSocket(selected, handlers);
  acknowledgeRef.current = socket.acknowledgeDelivered;
  readRef.current = socket.markMessageRead;

  const messages = useMemo(() => {
    const map = new Map<number, ChatMessage>();
    [...baseMessages, ...liveMessages].forEach(m => map.set(m.id, m));

    return [...map.values()].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }, [baseMessages, liveMessages]);

  useEffect(() => {
    shouldStickToBottom.current = true;
    setShowScrollToBottom(false);
  }, [selected]);

  useEffect(() => {
    if (shouldStickToBottom.current) {
      bottom.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, selected]);

  function handleMessageScroll() {
    const element = messageScroller.current;
    if (!element) return;
    const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    shouldStickToBottom.current = distanceFromBottom < 120;
    setShowScrollToBottom(distanceFromBottom >= 120);
  }

  function scrollToLatest() {
    shouldStickToBottom.current = true;
    bottom.current?.scrollIntoView({ behavior: "smooth" });
    setShowScrollToBottom(false);
  }

  function clearUnreadLocally(conversationId: number) {
    qc.setQueryData<Conversation[]>(["conversations"], old =>
      old?.map(conversation =>
        conversation.id === conversationId ? { ...conversation, unreadCount: 0 } : conversation,
      ),
    );
    qc.setQueryData(["conversation-unread-by-id", conversationId], 0);
  }

  useEffect(() => {
    if (!selected) return;
    clearUnreadLocally(selected);
    if (socket.connected) {
      socket.markConversationRead();
    } else {
      conversationApi
        .markRead(selected)
        .then(() => {
          qc.invalidateQueries({ queryKey: ["conversation-unread-by-id", selected] });
          qc.invalidateQueries({ queryKey: ["conversations"] });
        })
        .catch(() => {});
    }
  }, [socket.connected, selected]);

  const create = useMutation({
    mutationFn: () => {
      if (!participant) throw new Error("Select a researcher first.");
      return conversationApi.create(participant.id);
    },
    onSuccess: async c => {
      await qc.invalidateQueries({ queryKey: ["conversations"] });
      setSelected(c.id);
      setShowCreate(false);
      setParticipant(null);
      toast.success("Conversation created");
    },
    onError: e => toast.error(getErrorMessage(e)),
  });

  function send(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;

    if (!socket.connected) {
      toast.error("Conversation is reconnecting. Please wait.");
      return;
    }

    if (socket.sendMessage(content)) setText("");
  }

  const otherId = (c: Conversation) =>
    c.participantOneId === currentUserId ? c.participantTwoId : c.participantOneId;

  const researcherName = (id: number) => {
    const person = directoryPeople.find((p: any) => Number(p.id) === id);

    return person
      ? [person.firstName, person.lastName].filter(Boolean).join(" ") ||
          person.username ||
          `Researcher #${id}`
      : `Researcher #${id}`;
  };

  const filtered = conversations.filter(
    c =>
      String(c.id).includes(filter) ||
      researcherName(otherId(c)).toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        eyebrow="REAL-TIME COMMUNICATION"
        title="Conversations"
        description="Private, live conversations with your research collaborators."
        action={
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold">
            {socket.connected ? (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live connection
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-amber-500" />{" "}
                {socket.connecting ? "Connecting…" : "Offline"}
              </>
            )}
          </div>
        }
      />

      <Card className="grid min-h-[650px] overflow-hidden lg:grid-cols-[290px_1fr]">
        <aside className="border-b border-slate-100 bg-slate-50/70 lg:border-b-0 lg:border-r">
          <div className="border-b border-slate-100 p-4">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-3 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Find a conversation"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              />
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Recent conversations
              </span>
              <button
                onClick={() => setShowCreate(true)}
                className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                title="Start conversation"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="max-h-[570px] overflow-y-auto p-2">
            {filtered.map(c => {
              const oid = otherId(c);

              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelected(c.id);
                    setLiveMessages([]);
                    clearUnreadLocally(c.id);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                    selected === c.id
                      ? "bg-white shadow-sm ring-1 ring-slate-200"
                      : "hover:bg-white/80"
                  }`}
                >
                  <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    <UserRound size={17} />
                    <span
                      className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white ${
                        presence[oid] ? "bg-emerald-500" : "bg-slate-300"
                      }`}
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-slate-800">
                      {researcherName(oid)}
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-400">
                      Conversation #{c.id}
                    </span>
                  </span>

                  {(c.unreadCount ?? 0) > 0 && <Badge tone="info">{c.unreadCount}</Badge>}
                </button>
              );
            })}

            {!filtered.length && (
              <p className="py-10 text-center text-xs text-slate-400">No conversations yet.</p>
            )}
          </div>
        </aside>

        <section className="flex min-h-[650px] min-w-0 flex-col bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-indigo-700">
                <UserRound size={17} />
              </span>

              <div>
                <p className="text-xs font-bold">
                  {activeConversation
                    ? researcherName(otherId(activeConversation))
                    : "Select a conversation"}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                  {socket.connected ? (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Connected
                      securely
                    </>
                  ) : (
                    "Connecting to conversation service…"
                  )}
                </p>
              </div>
            </div>

            <span className="text-[10px] text-slate-400">
              Conversation #{selected ?? "—"}
              {selected && conversationUnread.data ? ` · ${conversationUnread.data} unread` : ""}
            </span>
          </div>

          <div
            ref={messageScroller}
            onScroll={handleMessageScroll}
            className="shell-grid relative flex-1 space-y-4 overflow-y-auto p-5"
          >
            {!selected ? (
              <div className="grid h-full place-items-center text-center">
                <div>
                  <MessageCircle className="mx-auto text-slate-300" size={32} />
                  <p className="mt-3 text-sm font-semibold">Your conversations live here</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Choose an existing conversation or start a new one.
                  </p>
                </div>
              </div>
            ) : history.isLoading ? (
              <Loading label="Loading messages…" />
            ) : (
              messages.map(m => {
                const own = isOwnMessage(m.senderId, currentUserId);

                return (
                  <div key={m.id} className={`flex ${own ? "justify-start" : "justify-end"}`}>
                    <div
                      className={`max-w-[78%] rounded-2xl px-4 py-3 shadow-sm ${
                        own
                          ? "message-bubble-received rounded-bl-md border border-slate-200 bg-white text-slate-700"
                          : "message-bubble-sent rounded-br-md bg-blue-600 text-white"
                      }`}
                    >
                      <p className="whitespace-pre-wrap text-xs leading-5">{m.content}</p>
                      <div
                        className={`mt-2 flex items-center justify-end gap-1.5 text-[9px] ${
                          own ? "text-slate-400" : "text-blue-100"
                        }`}
                      >
                        <span>
                          {new Date(m.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>

                        {own &&
                          (m.readAt ? (
                            <CheckCheck size={12} />
                          ) : m.deliveredAt ? (
                            <CheckCheck size={12} />
                          ) : (
                            <Check size={12} />
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            <div ref={bottom} />
            {showScrollToBottom && selected && (
              <button
                type="button"
                onClick={scrollToLatest}
                aria-label="Scroll to latest messages"
                title="Scroll to latest messages"
                className="sticky bottom-2 left-full z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-slate-200 bg-white text-indigo-700 shadow-lg transition hover:bg-indigo-50"
              >
                <ArrowDown size={18} />
              </button>
            )}
          </div>

          <form onSubmit={send} className="border-t border-slate-100 bg-white p-4">
            <div className="flex items-end gap-2">
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(e);
                  }
                }}
                disabled={!selected}
                placeholder="Write a message… (Enter to send)"
                className="field max-h-32 min-h-12 flex-1 resize-y py-3 text-xs"
              />

              <Button
                type="submit"
                disabled={!selected || !text.trim() || !socket.connected}
                className="h-12 w-12 px-0"
              >
                <Send size={16} />
              </Button>
            </div>

            <p className="mt-2 text-[9px] text-slate-400">
              Messages use the Conversation Service STOMP channel. Enter sends · Shift + Enter adds
              a line.
            </p>
          </form>
        </section>
      </Card>

      {showCreate && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/40 px-4"
          onMouseDown={() => setShowCreate(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onMouseDown={e => e.stopPropagation()}
          >
            <h2 className="text-base font-bold">Start a conversation</h2>
            <p className="mt-1 text-xs text-slate-500">
              Search for the researcher by name or academic affiliation. The application will use
              their internal ID automatically.
            </p>

            <label className="mb-2 mt-5 block text-xs font-semibold">Researcher</label>
            <ResearcherPicker
              value={participant?.id ?? null}
              selectedResearcher={participant}
              onChange={setParticipant}
              excludeId={currentUserId}
              placeholder="Search and select a researcher…"
            />

            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
              <Button disabled={!participant || create.isPending} onClick={() => create.mutate()}>
                {create.isPending ? "Creating…" : "Create conversation"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function ConversationsPage() {
  return (
    <Suspense fallback={<Loading label="Loading conversations…" />}>
      <ConversationsContent />
    </Suspense>
  );
}
