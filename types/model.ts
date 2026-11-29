/** Provider-independent internal model representation (see spec: data_normalization). */
export interface Model {
  id: string;
  canonicalSlug: string | null;
  name: string;
  /** Model author taken from the id prefix (e.g. "anthropic"), NOT the hosting provider. */
  author: string;
  description: string | null;
  contextLength: number | null;
  maxCompletionTokens: number | null;
  /** Upstream tokenizer family label (e.g. "GPT", "Claude"). Never treated as an exact tokenizer. */
  tokenizer: string | null;
  inputModalities: string[];
  outputModalities: string[];
  /** Decimal strings, USD per single token. null = unavailable (never zero). */
  inputPricePerToken: string | null;
  outputPricePerToken: string | null;
  /** Decimal strings, USD per one million tokens. */
  inputPricePerMillion: string | null;
  outputPricePerMillion: string | null;
  requestPrice: string | null;
  cacheReadPrice: string | null;
  cacheWritePrice: string | null;
  /** true only when BOTH prompt and completion prices are known and zero; null when unknown. */
  isFree: boolean | null;
  createdAt: string | null;
  supportedParameters: string[];
  dataSource: "openrouter";
}
