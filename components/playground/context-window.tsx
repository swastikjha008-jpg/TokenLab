"use client";

import { Gauge, TriangleAlert } from "lucide-react";
import { BentoCard } from "@/components/shared/bento-card";
import { ContextProgress } from "@/components/shared/context-progress";
import { EmptyState } from "@/components/shared/empty-state";
import { ProviderLogo } from "@/components/shared/provider-logo";
import { analyzeContext } from "@/lib/engines/context-engine";
import { formatPercent } from "@/lib/formatters";
import { cn, formatNumber } from "@/lib/utils";
import type { Model } from "@/types/model";
import { useMemo } from "react";

interface ContextWindowProps {
  model: Model | null;
  inputTokens: number | null;
  /** True when the input count is an estimate (non-verified tokenizer). */
  estimated: boolean;
  reservedOutputTokens: number;
  isEmpty: boolean;
  className?: string;
  delay?: number;
}

export function ContextWindow({
  model,
  inputTokens,
  estimated,
  reservedOutputTokens,
  isEmpty,
  className,
  delay,
}: ContextWindowProps) {
  const analysis = useMemo(
    () =>
      model && inputTokens !== null
        ? analyzeContext({
            inputTokens,
            expectedOutputTokens: reservedOutputTokens,
            contextLength: model.contextLength,
            maxCompletionTokens: model.maxCompletionTokens,
          })
        : null,
    [model, inputTokens, reservedOutputTokens],
  );

  const approx = estimated ? "~" : "";
  const known = analysis !== null && analysis.status !== "unknown";
  const stats = analysis
    ? [
        { label: estimated ? "Input tokens (est.)" : "Input tokens", value: `${approx}${formatNumber(analysis.inputTokens)}` },
        { label: "Reserved output", value: formatNumber(analysis.reservedOutputTokens) },
        { label: "Model capacity", value: analysis.contextLength ? formatNumber(analysis.contextLength) : "Unknown" },
        { label: "Remaining", value: analysis.remainingContext === null ? "—" : formatNumber(analysis.remainingContext) },
      ]
    : [];

  return (
    <BentoCard
      title="Context Window"
      description={model ? `Capacity for ${model.name.replace(/^[^:]+:\s*/, "")}` : "Select a model"}
      icon={<Gauge className="size-4" aria-hidden="true" />}
      action={model ? <ProviderLogo author={model.author} size={28} /> : undefined}
      className={className}
      delay={delay}
    >
      {!model || isEmpty || analysis === null ? (
        <EmptyState
          icon={<Gauge className="size-4" aria-hidden="true" />}
          title={isEmpty ? "No prompt yet" : "Waiting for a model"}
          description="Enter a prompt to see how much of the context window it uses."
        />
      ) : (
        <div className="flex flex-1 flex-col">
          {known ? (
            <>
              <div className="flex items-end justify-between gap-3">
                <p
                  className={cn(
                    "font-mono text-5xl leading-none font-medium tracking-tight tabular-nums",
                    analysis.status === "exceeded" ? "text-[#f87171]" : analysis.status === "unknown" ? "text-fg-2" : "text-fg",
                  )}
                  aria-label={`${estimated ? "Estimated context" : "Context"} utilization ${formatPercent(analysis.utilizationPercent)}`}
                >
                  {formatPercent(analysis.utilizationPercent).replace("%", "")}
                  <span className="ml-0.5 text-2xl text-fg-2">%</span>
                </p>
                <p className="pb-0.5 text-right font-mono text-[11px] leading-snug text-fg-2">
                  {estimated ? "estimated" : "exact input"}
                  <br />
                  utilization
                </p>
              </div>
              <ContextProgress
                percent={analysis.utilizationPercent}
                status={analysis.status}
                leftLabel={`${formatNumber(analysis.reservedContext)} / ${formatNumber(analysis.contextLength ?? 0)}`}
                className="mt-5"
              />
            </>
          ) : (
            <EmptyState title="Context size unavailable" description="This model's context window isn't published." />
          )}

          {analysis.warnings
            .filter((w) => w.code !== "CONTEXT_UNKNOWN")
            .map((w) => (
              <div
                key={w.code}
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/[0.07] p-3 text-[13px] leading-snug text-warning"
              >
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <p>{w.message}</p>
              </div>
            ))}

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4">
            {stats.map((s) => (
              <div key={s.label} className="min-w-0">
                <dt className="truncate font-mono text-[10.5px] tracking-wider text-fg-2 uppercase">{s.label}</dt>
                <dd className="mt-0.5 truncate font-mono text-sm text-fg tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </BentoCard>
  );
}
