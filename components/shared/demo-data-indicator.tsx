import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

interface DemoDataIndicatorProps {
  label?: string;
  hint?: string;
  className?: string;
}

/** Marks values that come from the local demonstration catalogue. */
export function DemoDataIndicator({
  label = "Demo data",
  hint = "Illustrative placeholder values — not live pricing.",
  className,
}: DemoDataIndicatorProps) {
  return (
    <Tooltip content={hint} align="end">
      <span
        tabIndex={0}
        className={cn(
          "inline-flex cursor-help items-center gap-1.5 rounded-full border border-warning/25 bg-warning/[0.07] px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-wider text-warning",
          className,
        )}
      >
        <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
        {label}
      </span>
    </Tooltip>
  );
}
