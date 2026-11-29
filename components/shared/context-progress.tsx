import { Progress } from "@/components/ui/progress";
import type { ContextStatus } from "@/lib/engines/context-engine";
import { formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface ContextProgressProps {
  /** Raw utilization; may exceed 100. */
  percent: number | null;
  status?: ContextStatus;
  label?: string;
  leftLabel?: string;
  animateIn?: boolean;
  className?: string;
}

const TONE = {
  normal: "brand",
  unknown: "brand",
  warning: "warning",
  critical: "warning",
  exceeded: "danger",
} as const;

/** Labelled context-usage bar: gradient fill, amber near the limit, red when exceeded. */
export function ContextProgress({
  percent,
  status = "normal",
  label = "Estimated context utilization",
  leftLabel = "Context used",
  animateIn,
  className,
}: ContextProgressProps) {
  const tone = TONE[status];
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between font-mono text-[11px] tracking-wider text-fg-2 uppercase">
        <span>{leftLabel}</span>
        <span className={cn(tone === "brand" && "text-fg", tone === "warning" && "text-warning", tone === "danger" && "text-[#f87171]")}>
          {formatPercent(percent)}
        </span>
      </div>
      <Progress value={percent ?? 0} label={label} tone={tone} animateIn={animateIn} />
    </div>
  );
}
