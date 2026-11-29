import type { CostEstimate } from "@/types/pricing";
import { formatPerMillion, formatTokens, formatUsd } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface CostBreakdownProps {
  estimate: CostEstimate;
  inputTokens: number;
  outputTokens: number;
  /** Decimal strings, USD per 1M tokens (null = unavailable). */
  inputPerMillion: string | null;
  outputPerMillion: string | null;
  free?: boolean;
  className?: string;
}

/** Compact input / output / total table. Every figure comes from the cost engine, never hard-coded. */
export function CostBreakdown({
  estimate,
  inputTokens,
  outputTokens,
  inputPerMillion,
  outputPerMillion,
  free = false,
  className,
}: CostBreakdownProps) {
  const money = (v: string | null) => (free ? "Free" : formatUsd(v));
  const rows = [
    {
      label: "Input",
      detail: `${formatTokens(inputTokens)} tok × ${formatPerMillion(inputPerMillion)}`,
      value: estimate.inputCost,
    },
    {
      label: "Output",
      detail: `${formatTokens(outputTokens)} tok × ${formatPerMillion(outputPerMillion)}`,
      value: estimate.outputCost,
    },
  ];
  const hasRequestFee = estimate.requestFee !== null && Number(estimate.requestFee) > 0;

  return (
    <dl className={cn("space-y-2.5 font-mono text-[12.5px]", className)}>
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <dt className="text-fg">{row.label}</dt>
            <dd className="truncate text-[11px] text-fg-2">{row.detail}</dd>
          </div>
          <dd className="tabular-nums text-fg">{money(row.value)}</dd>
        </div>
      ))}
      {hasRequestFee && (
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-fg">Per-request fee</dt>
          <dd className="tabular-nums text-fg">{formatUsd(estimate.requestFee)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between border-t border-line pt-2.5">
        <dt className="text-fg">Total</dt>
        <dd className="tabular-nums text-fg">{money(estimate.totalCost)}</dd>
      </div>
    </dl>
  );
}
