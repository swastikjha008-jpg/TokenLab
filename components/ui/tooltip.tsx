import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  content: string;
  children: ReactNode;
  side?: "top" | "bottom";
  /** "end" right-aligns the bubble to the trigger — use near the right edge of the screen. */
  align?: "center" | "end";
  className?: string;
}

/**
 * CSS-only tooltip, shown on hover and keyboard focus of the wrapped control.
 * It is `display: none` until shown, so it never contributes to page overflow.
 */
export function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  className,
}: TooltipProps) {
  return (
    <span className={cn("group/tip relative inline-flex", className)}>
      {children}
      <span
        role="tooltip"
        className={cn(
          "animate-pop pointer-events-none absolute z-50 hidden w-max max-w-[min(240px,calc(100vw-2rem))] rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs leading-snug text-fg shadow-xl group-hover/tip:block group-focus-within/tip:block",
          align === "center" ? "left-1/2 -translate-x-1/2 text-center" : "right-0 text-left",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {content}
      </span>
    </span>
  );
}
