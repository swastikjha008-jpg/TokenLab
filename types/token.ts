export type TokenAccuracy = "exact" | "estimated";

export interface TokenSegment {
  index: number;
  /** Real vocabulary id, or null when the id is unknown / would not belong to the target model's vocabulary. */
  tokenId: number | null;
  /**
   * Display text. For tokens that split a multi-byte UTF-8 sequence this is a lossy
   * decode (contains U+FFFD); `byteValues` always carries the exact bytes.
   */
  text: string;
  byteValues: number[] | null;
  colorIndex: number;
}

export interface TokenizationResult {
  modelId: string;
  tokenCount: number;
  characterCount: number;
  wordCount: number;
  segments: TokenSegment[];
  accuracy: TokenAccuracy;
  encoding: string | null;
  method: string;
  limitations: string[];
}

/** Minimal model info a tokenizer needs; structurally compatible with `Model`. */
export interface TokenizerModelRef {
  id: string;
  author: string;
  tokenizer: string | null;
}

export interface TokenizerWorkerRequest {
  requestId: number;
  text: string;
  model: TokenizerModelRef;
}

export type TokenizerWorkerResponse =
  | { requestId: number; ok: true; result: TokenizationResult }
  | { requestId: number; ok: false; code: "PROMPT_TOO_LARGE" | "TOKENIZER_FAILED"; message: string };
