"use client";

import { useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Users, UserPlus, Check, X, Send, Link2, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge, statusTone } from "@/components/ui/badge";
import { collaborationApi, researchApi } from "@/lib/api/endpoints";
import { getErrorMessage, titleCase } from "@/lib/utils";
import { toast } from "sonner";
import { ResearcherPicker, type ResearcherOption } from "@/components/shared/ResearcherPicker";
import { useAuth } from "@/lib/auth/AuthProvider";
import { getCollaborationState, getPersonDisplayName } from "@/lib/presentation";

export default function CollaborationPage() {
  const [term, setTerm] = useState("");
  const [profileId, setProfileId] = useState<number | null>(null);
  const [receiver, setReceiver] = useState<ResearcherOption | null>(null);
  const [message, setMessage] = useState(
    "Hello, I would like to connect and explore a research collaboration.",
  );
  const qc = useQueryClient();
  const { user } = useAuth();
  const currentUserId = Number(user?.id ?? user?.userId);

  const researchers = useQuery({
    queryKey: ["researcher-directory"],
    queryFn: () => collaborationApi.researchers({ page: 1, size: 100 }),
    staleTime: 60_000,
  });
  const researcherPapers = useQuery({
    queryKey: ["researcher-directory-papers"],
    queryFn: () => researchApi.papers({ page: 1, size: 100 }),
    staleTime: 60_000,
  });
  const researcherProfile = useQuery({
    queryKey: ["researcher-profile", profileId],
    queryFn: () => collaborationApi.researcher(profileId!),
    enabled: !!profileId,
  });
  const received = useQuery({
    queryKey: ["collab-received"],
    queryFn: () => collaborationApi.received({ page: 1, size: 20 }),
  });
  const sent = useQuery({
    queryKey: ["collab-sent"],
    queryFn: () => collaborationApi.sent({ page: 1, size: 20 }),
  });
  const connections = useQuery({
    queryKey: ["connections"],
    queryFn: () => collaborationApi.connections({ page: 1, size: 20 }),
  });

  const request = useMutation({
    mutationFn: () => {
      if (!receiver) throw new Error("Choose a researcher first.");
      return collaborationApi.request(receiver.id, message);
    },
    onSuccess: async () => {
      toast.success("Collaboration request sent");
      setReceiver(null);
      await qc.invalidateQueries({ queryKey: ["collab-sent"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });

  const respond = useMutation({
    mutationFn: ({ id, accept }: { id: number; accept: boolean }) =>
      accept ? collaborationApi.accept(id) : collaborationApi.reject(id),
    onSuccess: async () => {
      toast.success("Request updated");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["collab-received"] }),
        qc.invalidateQueries({ queryKey: ["connections"] }),
      ]);
    },
    onError: e => toast.error(getErrorMessage(e)),
  });

  const cancel = useMutation({
    mutationFn: (id: number) => collaborationApi.cancel(id),
    onSuccess: async () => {
      toast.success("Request cancelled");
      await qc.invalidateQueries({ queryKey: ["collab-sent"] });
    },
    onError: e => toast.error(getErrorMessage(e)),
  });

  const allPeople = (researchers.data as any)?.content ?? [];
  const allPapers = (researcherPapers.data as any)?.content ?? [];

  const people = allPeople.filter((person: any) => {
    if (!term.trim()) return true;

    const needle = term.toLowerCase();
    const name = [person.firstName, person.lastName].filter(Boolean).join(" ").toLowerCase();
    const profile = [
      name,
      person.username,
      person.email,
      person.institution,
      person.faculty,
      person.department,
      person.role,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const paperMatch = allPapers.some(
      (paper: any) =>
        String(paper.title ?? "")
          .toLowerCase()
          .includes(needle) &&
        String(paper.authorName ?? "").toLowerCase() === name,
    );

    return profile.includes(needle) || paperMatch;
  });

  const incoming = (received.data as any)?.content ?? [];
  const outgoing = (sent.data as any)?.content ?? [];
  const linked = (connections.data as any)?.content ?? [];

  const personId = (person: any) =>
    Number(
      person?.id ??
      person?.userId ??
      person?.researcherId ??
      person?.senderId ??
      person?.receiverId ??
      person?.senderUserId ??
      person?.receiverUserId ??
      person?.sender?.id ??
      person?.receiver?.id,
    );

  const personName = (person: any) =>
    getPersonDisplayName({ ...person, id: personId(person) });

  const resolveRequestPerson = (requestItem: any, direction: "sender" | "receiver") => {
    const nested = requestItem?.[direction]?.user ?? requestItem?.[direction];

    if (nested && (nested.firstName || nested.lastName || nested.username || nested.email)) {
      return nested;
    }

    const id = Number(
      nested?.id ??
      nested?.userId ??
      requestItem?.[`${direction}Id`] ??
      requestItem?.[`${direction}UserId`] ??
      (direction === "sender" ? requestItem?.senderId : requestItem?.receiverId),
    );

    return (
      allPeople.find((person: any) => Number(person.id ?? person.userId) === id) ?? {
        id,
        firstName: requestItem?.[`${direction}FirstName`],
        lastName: requestItem?.[`${direction}LastName`],
        username: requestItem?.[`${direction}Username`],
        email: requestItem?.[`${direction}Email`],
      }
    );
  };

  const outgoingResearcherIds = Array.from(
    new Set<number>(
      outgoing
        .map((request: any) => Number(request.receiverId ?? request.receiverUserId))
        .filter((id: number) => Number.isFinite(id) && id > 0),
    ),
  );

  const outgoingResearcherProfiles = useQueries({
    queries: outgoingResearcherIds.map(id => ({
      queryKey: ["researcher-profile", id],
      queryFn: () => collaborationApi.researcher(id),
      staleTime: 60_000,
    })),
  });

  const outgoingResearchersById = new Map<number, any>(
    outgoingResearcherProfiles.map((query, index) => {
      const profile = query.data as any;
      const researcher = profile?.user ?? profile;
      return [outgoingResearcherIds[index], researcher];
    }),
  );

  const connectionPeerId = (item: any) => {
    const nested = item?.user ?? item?.researcher ?? item?.connectedUser;
    if (nested) return personId(nested);

    const first = Number(
      item?.participantOneId ?? item?.userOneId ?? item?.senderId ?? item?.senderUserId,
    );
    const second = Number(
      item?.participantTwoId ?? item?.userTwoId ?? item?.receiverId ?? item?.receiverUserId,
    );

    if (Number.isFinite(first) && Number.isFinite(second)) {
      return first === currentUserId ? second : first;
    }

    return Number(item?.researcherId ?? item?.userId ?? item?.id);
  };

  const connectedIds = new Set<number>(
    linked.map(connectionPeerId).filter((id: number) => Number.isFinite(id) && id > 0),
  );

  const pendingIds = new Set<number>(
    [
      ...incoming
        .filter((item: any) => item.status === "PENDING")
        .map((item: any) => personId(resolveRequestPerson(item, "sender"))),
      ...outgoing
        .filter((item: any) => item.status === "PENDING")
        .map((item: any) => personId(resolveRequestPerson(item, "receiver"))),
    ].filter((id: number) => Number.isFinite(id) && id > 0),
  );

  return (
    <>
      <PageHeader
        eyebrow="RESEARCH NETWORK"
        title="Collaboration"
        description="Discover people by name and academic interests, build connections and grow research together."
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {[
          { n: "Connections", v: linked.length, i: Users },
          {
            n: "Incoming requests",
            v: incoming.filter((x: any) => x.status === "PENDING").length,
            i: UserPlus,
          },
          { n: "Requests sent", v: outgoing.length, i: Send },
        ].map(s => (
          <Card key={s.n}>
            <CardContent className="flex items-center gap-3 p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                <s.i size={18} />
              </span>
              <div>
                <p className="text-xl font-bold">{s.v}</p>
                <p className="text-xs text-slate-500">{s.n}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
        <div className="space-y-5">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold">Find researchers</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Search by name, username, institution, faculty or department.
                  </p>
                </div>
                <Users size={18} className="text-indigo-500" />
              </div>

              <div className="relative mt-4">
                <Search size={15} className="absolute left-3 top-3 text-slate-400" />
                <Input
                  className="pl-9"
                  value={term}
                  onChange={e => setTerm(e.target.value)}
                  placeholder="e.g. Chijioke, Computer Science, UNIZIK…"
                />
              </div>

              <div className="mt-4 space-y-2">
                {people.map((person: any) => (
                  <div
                    key={person.id}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                  >
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                      {person.firstName?.[0] ?? "R"}
                      {person.lastName?.[0] ?? ""}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">
                        {personName(person)}
                      </p>
                      <p className="truncate text-[10px] text-slate-400">
                        {[person.department, person.faculty, person.institution]
                          .filter(Boolean)
                          .join(" · ") ||
                          person.role ||
                          "ResearchHub member"}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setProfileId(Number(person.id))}
                      >
                        Profile
                      </Button>

                      {(() => {
                        const state = getCollaborationState(
                          Number(person.id),
                          currentUserId,
                          connectedIds,
                          pendingIds,
                        );
                        const disabled = state !== "AVAILABLE";

                        return (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={disabled}
                            className={disabled ? "cursor-not-allowed opacity-40" : ""}
                            title={
                              state === "CONNECTED"
                                ? "You are already connected"
                                : state === "PENDING"
                                  ? "A request is already pending"
                                  : state === "SELF"
                                    ? "This is your account"
                                    : undefined
                            }
                            onClick={() => {
                              setReceiver(person);
                              document
                                .getElementById("request-box")
                                ?.scrollIntoView({ behavior: "smooth", block: "center" });
                            }}
                          >
                            <UserPlus size={13} />
                            {state === "CONNECTED"
                              ? "Connected"
                              : state === "PENDING"
                                ? "Request pending"
                                : state === "SELF"
                                  ? "You"
                                  : "Connect"}
                          </Button>
                        );
                      })()}
                    </div>
                  </div>
                ))}

                {(researchers.isLoading || researcherPapers.isLoading) && (
                  <p className="py-6 text-center text-xs text-slate-400">
                    Loading the researcher directory…
                  </p>
                )}

                {!term && (
                  <p className="py-7 text-center text-xs text-slate-400">
                    Browse the directory above or type a name, institution, department or paper
                    title to filter it.
                  </p>
                )}

                {term.length > 0 &&
                  !researchers.isLoading &&
                  !researcherPapers.isLoading &&
                  !people.length && (
                    <p className="py-7 text-center text-xs text-slate-400">
                      No researchers matched your search.
                    </p>
                  )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Your connections</h2>
                <Badge>{linked.length}</Badge>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {linked.map((person: any, index: number) => {
                  const peerId = connectionPeerId(person);
                  const peer =
                    person.user ??
                    person.researcher ??
                    person.connectedUser ??
                    allPeople.find(
                      (candidate: any) => Number(candidate.id ?? candidate.userId) === peerId,
                    ) ?? { id: peerId };

                  return (
                    <div
                      key={person.id ?? person.userId ?? index}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                        <Link2 size={16} />
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{personName(peer)}</p>
                        <p className="truncate text-[10px] text-slate-400">
                          Researcher ID: #{peerId || "—"} ·{" "}
                          {peer.department ?? peer.institution ?? "Connected researcher"}
                        </p>
                      </div>
                    </div>
                  );
                })}

                {!linked.length && (
                  <p className="py-5 text-xs text-slate-400">
                    Your accepted connections will appear here.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card id="request-box">
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Send a collaboration request</h2>
              <p className="mt-1 text-xs text-slate-400">
                Select a person from the searchable directory. No need to know their internal ID.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">Researcher</label>
                  <ResearcherPicker
                    value={receiver?.id ?? null}
                    selectedResearcher={receiver}
                    onChange={setReceiver}
                    placeholder="Search and select a researcher…"
                  />
                </div>

                {receiver && (
                  <div className="rounded-xl bg-indigo-50 p-3 text-xs text-indigo-900">
                    <p className="font-semibold">{personName(receiver)}</p>
                    <p className="mt-1 text-[10px] text-indigo-700">
                      {[receiver.department, receiver.institution].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    Introduction message
                  </label>
                  <textarea
                    className="field min-h-24"
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    maxLength={1000}
                  />
                </div>

                <Button
                  disabled={!receiver || !message.trim() || request.isPending}
                  className="w-full"
                  onClick={() => request.mutate()}
                >
                  <Send size={14} />
                  {request.isPending ? "Sending…" : "Send request"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Incoming requests</h2>
                <Badge>{incoming.filter((x: any) => x.status === "PENDING").length} pending</Badge>
              </div>

              <div className="mt-3 space-y-3">
                {incoming.map((r: any) => {
                  const sender = resolveRequestPerson(r, "sender");

                  return (
                    <div key={r.id} className="border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold">{personName(sender)}</p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            Researcher ID: #{personId(sender) || "—"} · Request #{r.id}
                          </p>
                        </div>
                        <Badge tone={statusTone(r.status)}>{titleCase(r.status)}</Badge>
                      </div>

                      <p className="mt-1 text-[11px] text-slate-500">{r.message}</p>

                      {r.status === "PENDING" && (
                        <div className="mt-2 flex gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            disabled={respond.isPending}
                            onClick={() => respond.mutate({ id: r.id, accept: true })}
                          >
                            <Check size={13} /> Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={respond.isPending}
                            onClick={() => respond.mutate({ id: r.id, accept: false })}
                          >
                            <X size={13} /> Decline
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {!incoming.length && (
                  <p className="py-5 text-xs text-slate-400">No incoming requests.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-bold">Requests you sent</h2>

              <div className="mt-3 space-y-3">
                {outgoing.map((r: any) => {
                  const receiverId = Number(r.receiverId ?? r.receiverUserId);

                  const receiverProfileQuery = outgoingResearcherProfiles.find(
                    (query, index) => outgoingResearcherIds[index] === receiverId,
                  );

                  const profile = receiverProfileQuery?.data as any;
                  const recipient = profile?.user ?? profile?.data?.user ?? profile?.data ?? profile;

                  const recipientName =
                    [recipient?.firstName, recipient?.lastName].filter(Boolean).join(" ").trim() ||
                    recipient?.username ||
                    recipient?.email ||
                    `Researcher #${receiverId || "—"}`;

                  return (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-3 border-t border-slate-100 pt-3"
                    >
                      <div>
                        <p className="text-xs font-semibold">{recipientName}</p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          Researcher ID: #{receiverId || "—"} · Request #{r.id}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[10px] text-slate-400">{r.message}</p>
                        <div className="mt-2">
                          <Badge tone={statusTone(r.status)}>{titleCase(r.status)}</Badge>
                        </div>
                      </div>

                      {r.status === "PENDING" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={cancel.isPending}
                          onClick={() => cancel.mutate(r.id)}
                        >
                          <Trash2 size={13} /> Cancel
                        </Button>
                      )}
                    </div>
                  );
                })}

                {!outgoing.length && (
                  <p className="py-5 text-xs text-slate-400">No outgoing requests.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {profileId && (
        <div
          className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/50 p-4"
          onMouseDown={() => setProfileId(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onMouseDown={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold">Researcher profile</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Profile and research papers returned by the Collaboration Service.
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setProfileId(null)}>
                Close
              </Button>
            </div>

            {researcherProfile.isLoading ? (
              <p className="py-8 text-center text-xs text-slate-400">
                Loading researcher profile…
              </p>
            ) : (
              <div className="mt-5">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-bold">
                    {personName((researcherProfile.data as any)?.user)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {[
                      (researcherProfile.data as any)?.user?.department,
                      (researcherProfile.data as any)?.user?.faculty,
                      (researcherProfile.data as any)?.user?.institution,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-2 text-[10px] text-slate-400">
                    {(researcherProfile.data as any)?.connected
                      ? "Already connected"
                      : (researcherProfile.data as any)?.pendingRequest
                        ? "A request is already pending"
                        : "Not connected yet"}
                  </p>
                </div>

                <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Research papers
                </h3>

                <div className="mt-2 space-y-2">
                  {((researcherProfile.data as any)?.papers?.content ?? []).map((paper: any) => (
                    <div key={paper.id} className="rounded-xl border border-slate-100 p-3">
                      <p className="text-xs font-semibold">{paper.title}</p>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-5 text-slate-500">
                        {paper.abstractText}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {[paper.category, paper.status].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  ))}

                  {!((researcherProfile.data as any)?.papers?.content ?? []).length && (
                    <p className="py-4 text-xs text-slate-400">
                      No research papers are listed on this profile.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}