import type { Model } from "../../types/model";
import type { CostEstimate } from "../../types/pricing";
import type { TokenAccuracy } from "../../types/token";
import { MAX_EXPECTED_OUTPUT_TOKENS, MAX_REQUEST_COUNT } from "../constants";
import { D, parseNonNegativeDecimal, toPlain } from "../decimal";
import { assertNonNegativeInteger, assertPositiveInteger } from "../validation";

export type PricingFields = Pick<Model, "inputPricePerToken" | "outputPricePerToken" | "requestPrice">;

export interface CostInput {
  inputTokens: number;
  expectedOutputTokens: number;
  requestCount?: number;
  pricing: PricingFields;
  /** When "estimated", a limitation is added so the UI never implies exact input counts. */
  inputTokenAccuracy?: TokenAccuracy;
}

const BASE_LIMITATIONS = [
  "Actual output length is unknown before inference; output cost uses your expected output tokens.",
  "OpenRouter catalogue prices are reference prices; different hosting providers may charge different rates.",
  "Reasoning tokens, caching, tool use, web search and multimodal processing can change the real cost.",
];

/** Estimate with all money fields null (used when token counts or prices are unavailable). */
export function unavailableCost(requestCount: number, reason: string): CostEstimate {
  return {
    inputCost: null,
    outputCost: null,
    requestFee: null,
    totalCost: null,
    requestCount,
    estimated: true,
    currency: "USD",
    limitations: [reason, ...BASE_LIMITATIONS],
  };
}

/**
 * Exact decimal arithmetic, no intermediate rounding.
 * Throws RangeError for invalid numeric inputs (programmer/validation error);
 * returns nulls (never zero) when a required price is unavailable.
 */
export function estimateCost(input: CostInput): CostEstimate {
  const requestCount = input.requestCount ?? 1;
  assertNonNegativeInteger("inputTokens", input.inputTokens);
  assertNonNegativeInteger("expectedOutputTokens", input.expectedOutputTokens, MAX_EXPECTED_OUTPUT_TOKENS);
  assertPositiveInteger("requestCount", requestCount, MAX_REQUEST_COUNT);

  const inPrice = parseNonNegativeDecimal(input.pricing.inputPricePerToken);
  const outPrice = parseNonNegativeDecimal(input.pricing.outputPricePerToken);
  const reqFee = parseNonNegativeDecimal(input.pricing.requestPrice);

  const limitations = [...BASE_LIMITATIONS];
  if (input.inputTokenAccuracy === "estimated") {
    limitations.unshift("Input token count is an estimate for this model, so input cost is approximate.");
  }

  if (inPrice === null || outPrice === null) {
    const missing = [inPrice === null ? "input" : null, outPrice === null ? "output" : null]
      .filter(Boolean)
      .join(" and ");
    return { ...unavailableCost(requestCount, `Pricing for ${missing} tokens is unavailable, so no total is shown.`) };
  }

  const inputCost = inPrice.mul(input.inputTokens);
  const outputCost = outPrice.mul(input.expectedOutputTokens);
  const perRequest = inputCost.add(outputCost).add(reqFee ?? new D(0));
  const total = perRequest.mul(requestCount);

  return {
    inputCost: toPlain(inputCost.mul(requestCount)),
    outputCost: toPlain(outputCost.mul(requestCount)),
    requestFee: reqFee ? toPlain(reqFee.mul(requestCount)) : null,
    totalCost: toPlain(total),
    requestCount,
    estimated: true,
    currency: "USD",
    limitations,
  };
}
