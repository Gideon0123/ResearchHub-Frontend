import React from "react";
import { cn } from "@/lib/utils";
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn("field min-h-28 resize-y", props.className)} />;
}
