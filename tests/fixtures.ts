import type { Model } from "../types/model";

/** Shape mirrors OpenRouter's documented GET /api/v1/models response. */
export function upstreamModel(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "anthropic/claude-sonnet-x",
    canonical_slug: "anthropic/claude-sonnet-x-20260101",
    name: "Anthropic: Claude Sonnet X",
    created: 1767225600,
    description: "A test model.",
    context_length: 200000,
    architecture: {
      modality: "text+image->text",
      input_modalities: ["text", "image"],
      output_modalities: ["text"],
      tokenizer: "Claude",
      instruct_type: null,
    },
    pricing: { prompt: "0.000003", completion: "0.000015", request: "0", image: "0.0048", input_cache_read: "0.0000003" },
    top_provider: { context_length: 200000, max_completion_tokens: 64000, is_moderated: true },
    per_request_limits: null,
    supported_parameters: ["tools", "temperature"],
    some_future_field: { nested: true },
    ...overrides,
  };
}

export function catalogueBody(models: Record<string, unknown>[] = [upstreamModel()]): string {
  return JSON.stringify({ data: models });
}

export function modelFixture(overrides: Partial<Model> = {}): Model {
  return {
    id: "test/model",
    canonicalSlug: null,
    name: "Test Model",
    author: "test",
    description: null,
    contextLength: 100000,
    maxCompletionTokens: 8000,
    tokenizer: null,
    inputModalities: ["text"],
    outputModalities: ["text"],
    inputPricePerToken: "0.000003",
    outputPricePerToken: "0.000015",
    inputPricePerMillion: "3.00",
    outputPricePerMillion: "15.00",
    requestPrice: null,
    cacheReadPrice: null,
    cacheWritePrice: null,
    isFree: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    supportedParameters: [],
    dataSource: "openrouter",
    ...overrides,
  };
}
