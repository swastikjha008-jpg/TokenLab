import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/** Marks prices as OpenRouter reference prices (the playground's counterpart to the landing "Demo data" badge). */
export function SourceBadge({ className }: { className?: string }) {
  return (
    <Tooltip
      align="end"
      content="Reference prices from OpenRouter's public catalogue. Hosting providers may bill differently."
    >
      <span
        tabIndex={0}
        className={cn(
          "inline-flex cursor-help items-center gap-1.5 rounded-full border border-success/25 bg-success/[0.07] px-2 py-0.5 font-mono text-[10.5px] font-medium tracking-wider text-success uppercase",
          className,
        )}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
        OpenRouter
      </span>
    </Tooltip>
  );
}
