export type CollaborationState = "SELF" | "CONNECTED" | "PENDING" | "AVAILABLE";

type PersonName = {
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  email?: string | null;
  id?: number | string | null;
};

export function isOwnMessage(
  senderId: number | string | null | undefined,
  currentUserId: number | string | null | undefined,
): boolean {
  if (
    senderId === null ||
    senderId === undefined ||
    currentUserId === null ||
    currentUserId === undefined
  )
    return false;
  const sender = Number(senderId);
  const current = Number(currentUserId);
  return Number.isFinite(sender) && Number.isFinite(current) && sender === current;
}

export function getCollaborationState(
  targetUserId: number,
  currentUserId: number,
  connectedIds: ReadonlySet<number>,
  pendingIds: ReadonlySet<number>,
): CollaborationState {
  if (targetUserId === currentUserId) return "SELF";
  if (connectedIds.has(targetUserId)) return "CONNECTED";
  if (pendingIds.has(targetUserId)) return "PENDING";
  return "AVAILABLE";
}

export function getPersonDisplayName(person?: PersonName | null): string {
  if (!person) return "ResearchHub member";
  const fullName = [person.firstName, person.lastName].filter(Boolean).join(" ").trim();
  return fullName || person.username || person.email || `Researcher #${person.id ?? "—"}`;
}
