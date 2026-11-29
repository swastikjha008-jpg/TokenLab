"use client";

import { ArrowDown, ArrowUp, Loader2, Scale, X } from "lucide-react";
import { useMemo, useState } from "react";
import { ModelSelector } from "@/components/playground/model-selector";
import { BentoCard } from "@/components/shared/bento-card";
import { ProviderLogo } from "@/components/shared/provider-logo";
import { SourceBadge } from "@/components/shared/source-badge";
import type { CatalogueStatus } from "@/hooks/use-models";
import { buildComparisonRows, sortRows, type SortDirection, type SortKey, type TokenCountRef } from "@/lib/engines/comparison-engine";
import { formatPerMillion, formatUsd } from "@/lib/formatters";
import { cn, formatContext } from "@/lib/utils";
import type { Model } from "@/types/model";

interface ModelComparisonProps {
  /** Full catalogue (for the "add model" picker). */
  catalogue: Model[];
  status: CatalogueStatus;
  /** Models currently compared. */
  models: Model[];
  counts: Record<string, TokenCountRef | undefined>;
  pending: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onResetSet: () => void;
  isCustomSet: boolean;
  expectedOutputTokens: number;
  requestCount: number;
  compact: boolean;
  className?: string;
  delay?: number;
}

/** Column headers already say "/M", so drop the repeated suffix inside cells. */
function short(v: string | null): string {
  return formatPerMillion(v).replace(/\s*\/\s*1M$/, "");
}

function SortButton({
  label,
  active,
  direction,
  onClick,
}: {
  label: string;
  active: boolean;
  direction: SortDirection;
  onClick: () => void;
}) {
  const Icon = active && direction === "desc" ? ArrowDown : ArrowUp;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Sort by ${label}${active ? (direction === "asc" ? ", ascending" : ", descending") : ""}`}
      className={cn(
        "ml-auto inline-flex items-center gap-1 rounded uppercase transition-colors hover:text-fg",
        active ? "text-fg" : "text-fg-2",
      )}
    >
      {label}
      <Icon aria-hidden="true" className={cn("size-3", !active && "opacity-40")} />
    </button>
  );
}

export function ModelComparison({
  catalogue,
  status,
  models,
  counts,
  pending,
  selectedId,
  onSelect,
  onAdd,
  onRemove,
  onResetSet,
  isCustomSet,
  expectedOutputTokens,
  requestCount,
  compact,
  className,
  delay,
}: ModelComparisonProps) {
  const [sortKey, setSortKey] = useState<SortKey>("estimatedCost");
  const [direction, setDirection] = useState<SortDirection>("asc");

  const rows = useMemo(
    () => sortRows(buildComparisonRows(models, counts, { expectedOutputTokens, requestCount }), sortKey, direction),
    [models, counts, expectedOutputTokens, requestCount, sortKey, direction],
  );
  const memberIds = useMemo(() => new Set(models.map((m) => m.id)), [models]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setDirection((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setDirection(key === "contextLength" ? "desc" : "asc");
    }
  };
  const ariaSort = (k: SortKey) =>
    sortKey === k ? (direction === "asc" ? ("ascending" as const) : ("descending" as const)) : ("none" as const);

  const cell = compact ? "px-3 py-1.5" : "px-3 py-2.5";

  return (
    <BentoCard
      title="Model Comparison"
      description="Each model counts your prompt with its own tokenizer."
      icon={<Scale className="size-4" aria-hidden="true" />}
      action={<SourceBadge />}
      className={className}
      delay={delay}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <ModelSelector
          variant="add"
          models={catalogue}
          status={status}
          disabledIds={memberIds}
          onChange={onAdd}
          align="start"
        />
        {isCustomSet && (
          <button
            type="button"
            onClick={onResetSet}
            className="rounded-lg px-2 py-1 text-[12.5px] text-fg-2 underline-offset-2 hover:text-fg hover:underline"
          >
            Reset to popular models
          </button>
        )}
        {pending && models.length > 0 && (
          <span role="status" className="ml-auto inline-flex items-center gap-1.5 font-mono text-[11px] text-fg-2">
            <Loader2 aria-hidden="true" className="size-3 animate-spin" />
            Counting…
          </span>
        )}
      </div>

      <div className="max-h-[480px] overflow-auto rounded-xl border border-line bg-field">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm whitespace-nowrap">
          <caption className="sr-only">Estimated cost per model for the current prompt, using OpenRouter reference prices</caption>
          <thead className="sticky top-0 z-10 bg-field shadow-[0_1px_0_var(--color-line)]">
            <tr className="font-mono text-[10.5px] tracking-wider text-fg-2 uppercase">
              <th scope="col" aria-sort={ariaSort("name")} className={cn(cell, "font-medium")}>
                <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 uppercase hover:text-fg">
                  Model
                  {sortKey === "name" && (direction === "asc" ? <ArrowUp className="size-3" aria-hidden="true" /> : <ArrowDown className="size-3" aria-hidden="true" />)}
                </button>
              </th>
              <th scope="col" aria-sort={ariaSort("contextLength")} className={cn(cell, "text-right font-medium")}>
                <SortButton label="Context" active={sortKey === "contextLength"} direction={direction} onClick={() => toggleSort("contextLength")} />
              </th>
              <th scope="col" className={cn(cell, "text-right font-medium")}>Tokens</th>
              <th scope="col" aria-sort={ariaSort("inputPrice")} className={cn(cell, "text-right font-medium")}>
                <SortButton label="Input /M" active={sortKey === "inputPrice"} direction={direction} onClick={() => toggleSort("inputPrice")} />
              </th>
              <th scope="col" aria-sort={ariaSort("outputPrice")} className={cn(cell, "text-right font-medium")}>
                <SortButton label="Output /M" active={sortKey === "outputPrice"} direction={direction} onClick={() => toggleSort("outputPrice")} />
              </th>
              <th scope="col" aria-sort={ariaSort("estimatedCost")} className={cn(cell, "text-right font-medium")}>
                <SortButton label="Est. total" active={sortKey === "estimatedCost"} direction={direction} onClick={() => toggleSort("estimatedCost")} />
              </th>
              <th scope="col" className="w-8 px-1">
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[13px] text-fg-2">
                  {catalogue.length === 0 ? "Model data is unavailable. Use Retry once it's back." : "No models in the comparison. Add one above."}
                </td>
              </tr>
            )}
            {rows.map(({ model, inputTokens, tokenAccuracy, cost, isCheapest }) => {
              const isSelected = model.id === selectedId;
              const free = model.isFree === true;
              return (
                <tr
                  key={model.id}
                  className={cn(
                    "border-b border-white/[0.05] transition-colors last:border-0 hover:bg-white/[0.03]",
                    isSelected && "bg-accent/[0.08] hover:bg-accent/[0.1]",
                  )}
                >
                  <th scope="row" className={cn(cell, "font-normal")}>
                    <button
                      type="button"
                      onClick={() => onSelect(model.id)}
                      aria-pressed={isSelected}
                      aria-label={`Select ${model.name}`}
                      className="group flex w-full min-w-0 items-center gap-2.5 text-left"
                    >
                      <ProviderLogo author={model.author} size={26} />
                      <span className="min-w-0 max-w-[170px] truncate text-fg group-hover:text-white">
                        {model.name.replace(/^[^:]+:\s*/, "")}
                      </span>
                      {isSelected && (
                        <span className="shrink-0 rounded-full bg-brand px-1.5 py-px font-mono text-[9.5px] font-semibold tracking-wider text-white uppercase">
                          Selected
                        </span>
                      )}
                      {isCheapest && (
                        <span className="shrink-0 rounded-full border border-success/30 bg-success/10 px-1.5 py-px font-mono text-[9.5px] font-semibold tracking-wider text-success uppercase">
                          Lowest
                        </span>
                      )}
                    </button>
                  </th>
                  <td className={cn(cell, "text-right font-mono text-[12.5px] text-fg-2 tabular-nums")}>
                    {formatContext(model.contextLength)}
                  </td>
                  <td className={cn(cell, "text-right font-mono text-[12.5px] text-fg-2 tabular-nums")}>
                    {inputTokens === null ? "…" : `${tokenAccuracy === "exact" ? "" : "~"}${inputTokens.toLocaleString("en-US")}`}
                  </td>
                  <td className={cn(cell, "text-right font-mono text-[12.5px] text-fg-2 tabular-nums")}>
                    {short(model.inputPricePerMillion)}
                  </td>
                  <td className={cn(cell, "text-right font-mono text-[12.5px] text-fg-2 tabular-nums")}>
                    {short(model.outputPricePerMillion)}
                  </td>
                  <td className={cn(cell, "text-right font-mono text-[12.5px] tabular-nums")}>
                    <span className={cn(cost.totalCost === null ? "text-fg-3" : free ? "text-success" : "text-fg")}>
                      {inputTokens === null ? "…" : free && cost.totalCost !== null ? "Free" : formatUsd(cost.totalCost)}
                    </span>
                  </td>
                  <td className="px-1 text-right">
                    <button
                      type="button"
                      onClick={() => onRemove(model.id)}
                      aria-label={`Remove ${model.name} from comparison`}
                      className="inline-flex size-6 items-center justify-center rounded-md text-fg-3 transition-colors hover:bg-white/[0.07] hover:text-fg"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[11.5px] leading-relaxed text-fg-2">
        Token counts marked “~” are estimates; only models with a verified tokenizer show exact counts. Prices are
        OpenRouter reference prices and may differ by hosting provider. “Lowest” compares priced models only.
      </p>
    </BentoCard>
  );
}
