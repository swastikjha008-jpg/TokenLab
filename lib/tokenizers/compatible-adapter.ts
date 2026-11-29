import type { TokenizationResult, TokenizerModelRef } from "../../types/token";
import { countCharacters, countWords } from "../utils";
import { LONG_RUN_NOTE, encodeToSegments, type TiktokenEncoding } from "./openai-adapter";
import { REQUEST_OVERHEAD_NOTE, type TokenizerAdapter } from "./types";

/**
 * Approximate adapters: a public BPE vocabulary similar to (but NOT the same as) the
 * target model's. Always "estimated", and token ids are withheld because they would not
 * belong to the target model's vocabulary.
 *
 * Keyed by OpenRouter's `architecture.tokenizer` label. Anthropic ("Claude") and Google
 * ("Gemini") have no verified public local tokenizer here, so they use the heuristic estimator.
 */
const COMPATIBLE: Record<string, { encoding: TiktokenEncoding; note: string }> = {
  GPT: {
    encoding: "o200k_base",
    note: "Approximated with the o200k_base encoding; this OpenAI model id has no verified encoding mapping.",
  },
  Llama3: {
    encoding: "cl100k_base",
    note: "Approximated with cl100k_base; Llama 3's tokenizer has a larger, different vocabulary.",
  },
};

export function compatibleEncodingFor(model: TokenizerModelRef): { encoding: TiktokenEncoding; note: string } | null {
  return model.tokenizer ? (COMPATIBLE[model.tokenizer] ?? null) : null;
}

export const compatibleAdapter: TokenizerAdapter = {
  id: "compatible-bpe",
  supportedModels: Object.keys(COMPATIBLE).map((k) => `tokenizer family "${k}" (approximate)`),
  supports: (m) => compatibleEncodingFor(m) !== null,
  accuracy: "estimated",
  encoding: null,
  async tokenize(text, model): Promise<TokenizationResult> {
    const match = compatibleEncodingFor(model);
    if (!match) throw new Error("No compatible encoding for model");
    const { segments, count, approximated } = await encodeToSegments(match.encoding, text, false);
    return {
      modelId: model.id,
      tokenCount: count,
      characterCount: countCharacters(text),
      wordCount: countWords(text),
      segments,
      accuracy: "estimated",
      encoding: match.encoding,
      method: "compatible-bpe",
      limitations: approximated ? [match.note, LONG_RUN_NOTE, REQUEST_OVERHEAD_NOTE] : [match.note, REQUEST_OVERHEAD_NOTE],
    };
  },
};
