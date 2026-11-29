import type { TokenizationResult, TokenizerModelRef } from "../../types/token";
import { MAX_PROMPT_CHARS } from "../constants";
import { compatibleAdapter } from "./compatible-adapter";
import { estimateTokens, fallbackAdapter } from "./fallback-estimator";
import { openAiAdapter } from "./openai-adapter";
import { PromptTooLargeError, type TokenizerAdapter } from "./types";

/** Priority order: verified exact -> compatible approximate -> heuristic. */
const ADAPTERS: TokenizerAdapter[] = [openAiAdapter, compatibleAdapter, fallbackAdapter];

export function resolveAdapter(model: TokenizerModelRef): TokenizerAdapter {
  return ADAPTERS.find((a) => a.supports(model)) ?? fallbackAdapter;
}

export function listAdapters(): readonly TokenizerAdapter[] {
  return ADAPTERS;
}

/**
 * Tokenise locally for one model. Enforces the input size limit and degrades to the
 * heuristic estimator (clearly labelled) if tokenizer assets fail to load.
 */
export async function tokenizeForModel(model: TokenizerModelRef, text: string): Promise<TokenizationResult> {
  if (text.length > MAX_PROMPT_CHARS) throw new PromptTooLargeError(MAX_PROMPT_CHARS);
  const adapter = resolveAdapter(model);
  try {
    return await adapter.tokenize(text, model);
  } catch {
    return estimateTokens(text, model, [
      "The model-specific tokenizer could not be loaded, so a heuristic estimate is shown instead.",
    ]);
  }
}
