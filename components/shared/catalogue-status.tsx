"use client";

import { Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import type { CatalogueState } from "@/hooks/use-models";
import { useNow } from "@/hooks/use-now";
import { formatRelativeTime } from "@/lib/format-time";
import { formatTokens } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface CatalogueStatusProps {
  catalogue: CatalogueState;
  onRetry: () => void;
  className?: string;
}

/** One-line freshness indicator for the live model catalogue. */
export function CatalogueStatus({ catalogue, onRetry, className }: CatalogueStatusProps) {
  const now = useNow();
  const { status, meta, models } = catalogue;
  const pill =
    "inline-flex min-h-8 items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11.5px] leading-none";

  if (status === "loading") {
    return (
      <p role="status" className={cn(pill, "border-white/10 text-fg-2", className)}>
        <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
        Loading live model data…
      </p>
    );
  }

  if (status === "unavailable") {
    return (
      <p role="status" className={cn(pill, "border-warning/30 bg-warning/[0.07] text-warning", className)}>
        <TriangleAlert aria-hidden="true" className="size-3.5" />
        Model data unavailable
        <button type="button" onClick={onRetry} className="ml-1 rounded underline underline-offset-2 hover:text-fg">
          Retry
        </button>
      </p>
    );
  }

  const stale = status === "stale";
  const refreshing = status === "refreshing";
  const updated = meta ? formatRelativeTime(meta.lastUpdated, now) : null;

  return (
    <p
      role="status"
      className={cn(
        pill,
        stale ? "border-warning/30 bg-warning/[0.07] text-warning" : "border-white/10 text-fg-2",
        className,
      )}
    >
      {refreshing ? (
        <RefreshCw aria-hidden="true" className="size-3.5 animate-spin" />
      ) : (
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", stale ? "bg-warning" : "bg-success shadow-[0_0_8px_#34d399]")}
        />
      )}
      <span className="text-fg">OpenRouter</span>
      <span className="hidden sm:inline">· {formatTokens(models.length)} models</span>
      {updated && <span>· {stale ? `last known prices, updated ${updated}` : `updated ${updated}`}</span>}
      {stale && (
        <button type="button" onClick={onRetry} className="ml-1 rounded underline underline-offset-2 hover:text-fg">
          Retry
        </button>
      )}
    </p>
  );
}
