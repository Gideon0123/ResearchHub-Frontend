import React from "react";
import { cn } from "@/lib/utils";
export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
}) {
  return (
    <span
      className={cn(
        "status-pill",
        tone === "success" && "success",
        tone === "warning" && "warning",
        tone === "danger" && "danger",
        tone === "info" && "info",
      )}
    >
      {children}
    </span>
  );
}
export function statusTone(value?: string): "neutral" | "success" | "warning" | "danger" | "info" {
  const v = (value ?? "").toUpperCase();
  if (
    [
      "APPROVED",
      "PUBLISHED",
      "ACCEPTED",
      "COMPLETED",
      "PASSED",
      "SENT",
      "READ",
      "DELIVERED",
      "SUBMITTED",
    ].includes(v)
  )
    return "success";
  if (
    [
      "PENDING",
      "UNDER_REVIEW",
      "IN_PROGRESS",
      "PROCESSING",
      "INVITATION_SENT",
      "SUSPENDED",
    ].includes(v)
  )
    return "warning";
  if (
    ["REJECTED", "FAILED", "DECLINED", "FLAGGED", "DEAD_LETTERED", "DISABLED", "LOCKED"].includes(v)
  )
    return "danger";
  if (["DRAFT", "REVISION_REQUIRED", "INVITATION_ACCEPTED"].includes(v)) return "info";
  return "neutral";
}
