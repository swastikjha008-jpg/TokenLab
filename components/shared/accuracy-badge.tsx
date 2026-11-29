import { Check, Loader2, Sigma, TriangleAlert } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import type { TokenAccuracyIndicator } from "@/hooks/use-tokenizer";
import { cn } from "@/lib/utils";

interface AccuracyBadgeProps {
  indicator: TokenAccuracyIndicator;
  encoding?: string | null;
  className?: string;
}

/**
 * Says how much to trust a token count. "Exact" is only ever shown for a verified tokenizer;
 * everything else is labelled an estimate. Meaning is carried by text and icon, not color alone.
 */
export function AccuracyBadge({ indicator, encoding, className }: AccuracyBadgeProps) {
  const base =
    "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-medium tracking-wider uppercase";

  if (indicator === "loading") {
    return (
      <span className={cn(base, "border-white/10 text-fg-2", className)} role="status">
        <Loader2 aria-hidden="true" className="size-3 animate-spin" />
        Counting
      </span>
    );
  }

  if (indicator === "unavailable") {
    return (
      <span className={cn(base, "border-warning/30 bg-warning/[0.07] text-warning", className)}>
        <TriangleAlert aria-hidden="true" className="size-3" />
        Unavailable
      </span>
    );
  }

  const exact = indicator === "verified";
  return (
    <Tooltip
      align="end"
      content={
        exact
          ? `Exact for the ${encoding ?? "model"} encoding on plain text. Not an API billing figure: message framing and tools add tokens.`
          : "Heuristic estimate. This model's real tokenizer isn't available locally, so counts and cost are approximate."
      }
    >
      <span
        tabIndex={0}
        className={cn(
          base,
          "cursor-help",
          exact
            ? "border-success/30 bg-success/[0.08] text-success"
            : "border-accent/30 bg-accent/10 text-accent-2",
          className,
        )}
      >
        {exact ? <Check aria-hidden="true" className="size-3" /> : <Sigma aria-hidden="true" className="size-3" />}
        {exact ? `Exact${encoding ? ` · ${encoding}` : ""}` : "Estimated"}
      </span>
    </Tooltip>
  );
}
