import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PromptInsightProps {
  tone?: "info" | "warning" | "ok";
  title: string;
  children?: ReactNode;
}

const DOT = {
  info: "bg-accent-2",
  warning: "bg-warning",
  ok: "bg-success",
} as const;

/** One finding in the insights list. The tone dot is paired with a text title, never color alone. */
export function PromptInsight({ tone = "info", title, children }: PromptInsightProps) {
  return (
    <li className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3">
      <span aria-hidden="true" className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", DOT[tone])} />
      <div className="min-w-0 text-[13px] leading-snug">
        <p className="font-medium text-fg">{title}</p>
        {children && <div className="mt-1 text-fg-2">{children}</div>}
      </div>
    </li>
  );
}
