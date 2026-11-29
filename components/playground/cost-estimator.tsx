"use client";

import { CircleDollarSign } from "lucide-react";
import { useId, useMemo } from "react";
import { BentoCard } from "@/components/shared/bento-card";
import { CostBreakdown } from "@/components/shared/cost-breakdown";
import { ProviderLogo } from "@/components/shared/provider-logo";
import { SourceBadge } from "@/components/shared/source-badge";
import { NumberInput } from "@/components/ui/input";
import { MAX_EXPECTED_OUTPUT_TOKENS, MAX_REQUEST_COUNT } from "@/lib/constants";
import { D } from "@/lib/decimal";
import { estimateCost, unavailableCost } from "@/lib/engines/cost-engine";
import { formatPerMillion, formatUsd } from "@/lib/formatters";
import { formatNumber } from "@/lib/utils";
import type { TokenAccuracy } from "@/types/token";
import type { Model } from "@/types/model";

interface CostEstimatorProps {
  model: Model | null;
  inputTokens: number | null;
  inputAccuracy: TokenAccuracy | null;
  expectedOutputTokens: number;
  onExpectedOutputChange: (value: number) => void;
  requests: number;
  onRequestsChange: (value: number) => void;
  className?: string;
  delay?: number;
}

export function CostEstimator({
  model,
  inputTokens,
  inputAccuracy,
  expectedOutputTokens,
  onExpectedOutputChange,
  requests,
  onRequestsChange,
  className,
  delay,
}: CostEstimatorProps) {
  const outputId = useId();
  const requestsId = useId();

  const estimate = useMemo(() => {
    if (!model || inputTokens === null) return unavailableCost(1, "Token count or model is not available yet.");
    return estimateCost({
      inputTokens,
      expectedOutputTokens,
      requestCount: 1,
      pricing: model,
      inputTokenAccuracy: inputAccuracy ?? undefined,
    });
  }, [model, inputTokens, expectedOutputTokens, inputAccuracy]);

  const volumeTotal = useMemo(
    () => (estimate.totalCost === null ? null : new D(estimate.totalCost).times(requests).toString()),
    [estimate.totalCost, requests],
  );

  const free = model?.isFree === true;
  const unavailable = estimate.totalCost === null;
  const approx = inputAccuracy === "exact" ? "" : "~";

  return (
    <BentoCard
      title="Estimated Cost"
      description={model ? undefined : "Select a model"}
      icon={<CircleDollarSign className="size-4" aria-hidden="true" />}
      action={<SourceBadge />}
      className={className}
      delay={delay}
    >
      {model && (
        <div className="mb-4 flex items-center gap-2.5 text-[13px] text-fg-2">
          <ProviderLogo author={model.author} />
          <span className="min-w-0 flex-1 truncate text-fg">{model.name.replace(/^[^:]+:\s*/, "")}</span>
          <span className="shrink-0 font-mono text-[11.5px]">
            {formatPerMillion(model.inputPricePerMillion)} in · {formatPerMillion(model.outputPricePerMillion)} out
          </span>
        </div>
      )}

      <div className="rounded-xl border border-line bg-field p-4">
        <p className="font-mono text-[10.5px] tracking-wider text-fg-2 uppercase">Estimated total</p>
        {unavailable ? (
          <>
            <p className="mt-1 font-mono text-3xl font-medium text-fg-2">N/A</p>
            <p className="mt-1 text-xs text-fg-2">
              {model && inputTokens !== null ? "Pricing is unavailable for this model." : "Waiting for a model and prompt."}
            </p>
          </>
        ) : free ? (
          <>
            <p className="mt-1 font-mono text-3xl font-medium text-success">Free</p>
            <p className="mt-1 text-xs text-fg-2">Zero-priced on OpenRouter.</p>
          </>
        ) : (
          <p
            className="text-gradient mt-1 font-mono text-3xl leading-tight font-medium tracking-tight break-all tabular-nums"
            aria-label={`Estimated total ${formatUsd(estimate.totalCost)}`}
          >
            {formatUsd(estimate.totalCost)}
          </p>
        )}
        {inputTokens !== null && (
          <p className="mt-2 text-[11.5px] text-fg-2">
            Based on {approx}
            {formatNumber(inputTokens)} {inputAccuracy === "exact" ? "exact" : "approximate"} input tokens.
          </p>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={outputId} className="mb-1.5 block text-xs font-medium text-fg-2">
            Expected output tokens
          </label>
          <NumberInput
            id={outputId}
            value={expectedOutputTokens}
            onValueChange={onExpectedOutputChange}
            max={MAX_EXPECTED_OUTPUT_TOKENS}
          />
        </div>
        <div>
          <label htmlFor={requestsId} className="mb-1.5 block text-xs font-medium text-fg-2">
            Requests
          </label>
          <NumberInput id={requestsId} value={requests} onValueChange={onRequestsChange} min={1} max={MAX_REQUEST_COUNT} />
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <CostBreakdown
          estimate={estimate}
          inputTokens={inputTokens ?? 0}
          outputTokens={expectedOutputTokens}
          inputPerMillion={model?.inputPricePerMillion ?? null}
          outputPerMillion={model?.outputPricePerMillion ?? null}
          free={free}
        />
        {requests > 1 && !unavailable && !free && (
          <div className="mt-3 flex items-baseline justify-between rounded-lg bg-accent/10 px-3 py-2 font-mono text-[12.5px]">
            <span className="text-fg-2">× {formatNumber(requests)} requests</span>
            <span className="text-fg tabular-nums">{formatUsd(volumeTotal)}</span>
          </div>
        )}
        <details className="mt-3 text-[11.5px] leading-relaxed text-fg-2">
          <summary className="cursor-pointer underline-offset-2 hover:text-fg hover:underline">About this estimate</summary>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            {estimate.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>
      </div>
    </BentoCard>
  );
}
