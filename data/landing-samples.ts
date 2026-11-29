/**
 * Static figures for the landing page's illustrative visuals ONLY.
 * Every consumer labels them "Demo data". The playground never imports this file — it uses the live
 * OpenRouter catalogue. Money is computed with the real (decimal) cost engine, never typed by hand.
 */
import { D, toPlain } from "@/lib/decimal";
import { estimateCost } from "@/lib/engines/cost-engine";

export interface SampleModel {
  /** OpenRouter author slug, used to pick the logo. */
  author: string;
  name: string;
  contextLength: number;
  /** USD per 1M tokens, decimal strings. Illustrative. */
  inputPerMillion: string;
  outputPerMillion: string;
}

export const SAMPLE_PROMPT = `You are a support agent for a developer tools company.
Answer using only the documentation excerpt below.

Documentation:
Rate limits reset every 60 seconds. Retry with exponential backoff.
Requests over the limit return HTTP 429 with a Retry-After header.

Format:
- Answer in two short sentences
- Link the relevant section when you can

Customer question:
How long should I wait before retrying a rate-limited request?`;

export const TOKEN_SAMPLE =
  "Every token counts when you're building with AI. Models read text as tokens, not words, so a short sentence can cost more than you'd expect, and a long one less.";

/** A longer document is assumed to follow the excerpt shown in the preview. */
export const SCENARIO = { inputTokens: 38_400, outputTokens: 4_000, contextLength: 200_000 };

export const PREVIEW_MODEL: SampleModel = {
  author: "anthropic",
  name: "Claude Sonnet",
  contextLength: 200_000,
  inputPerMillion: "3",
  outputPerMillion: "15",
};

export const COST_MODEL: SampleModel = {
  author: "openai",
  name: "GPT mini",
  contextLength: 128_000,
  inputPerMillion: "0.25",
  outputPerMillion: "2",
};

export const COMPARE_MODELS: SampleModel[] = [
  { author: "google", name: "Gemini Flash", contextLength: 1_000_000, inputPerMillion: "0.30", outputPerMillion: "2.50" },
  { author: "anthropic", name: "Claude Haiku", contextLength: 200_000, inputPerMillion: "1", outputPerMillion: "5" },
  { author: "mistralai", name: "Mistral Large", contextLength: 128_000, inputPerMillion: "2", outputPerMillion: "6" },
  { author: "deepseek", name: "DeepSeek Chat", contextLength: 128_000, inputPerMillion: "0.28", outputPerMillion: "0.42" },
];

function perToken(perMillion: string): string {
  return toPlain(new D(perMillion).div(1_000_000));
}

/** Exact-decimal cost for a sample model, through the same engine the playground uses. */
export function sampleCost(model: SampleModel, inputTokens: number, outputTokens: number) {
  return estimateCost({
    inputTokens,
    expectedOutputTokens: outputTokens,
    pricing: {
      inputPricePerToken: perToken(model.inputPerMillion),
      outputPricePerToken: perToken(model.outputPerMillion),
      requestPrice: null,
    },
    inputTokenAccuracy: "estimated",
  });
}
