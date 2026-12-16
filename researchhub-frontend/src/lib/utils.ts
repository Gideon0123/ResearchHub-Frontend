import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export function initials(first?: string, last?: string, email?: string) {
  const value = `${first ?? ""} ${last ?? ""}`.trim();
  return value
    ? value
        .split(/\s+/)
        .slice(0, 2)
        .map(x => x[0])
        .join("")
        .toUpperCase()
    : (email?.[0] ?? "U").toUpperCase();
}
export function fullName(user?: { firstName?: string; lastName?: string; email?: string }) {
  return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "Researcher";
}
export function formatDate(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric" }).format(
        d,
      );
}
export function titleCase(value?: string) {
  return (value ?? "—")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, c => c.toUpperCase());
}
export function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error && "response" in error) {
    const response = (error as { response?: { data?: { message?: string; errors?: unknown } } })
      .response?.data;
    if (response?.message) return response.message;
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
