import type { TokenSegment, TokenizationResult, TokenizerModelRef } from "../../types/token";
import { TOKEN_COLOR_COUNT } from "../constants";
import { countCharacters, countWords } from "../utils";
import { REQUEST_OVERHEAD_NOTE, type TokenizerAdapter } from "./types";

const encoder = new TextEncoder();

// GPT-style pre-tokenisation: words, short digit groups, punctuation runs, whitespace.
const PIECE = /\s*[\p{L}\p{M}]+|\s*\p{N}{1,3}|\s*[^\s\p{L}\p{M}\p{N}]+|\s+/gu;

function estimatePieceTokens(piece: string): number {
  const core = piece.replace(/^\s+/, "");
  if (core === "") return 1; // pure whitespace run
  const bytes = encoder.encode(core).length;
  const ascii = bytes === [...core].length;
  return Math.max(1, Math.ceil(bytes / (ascii ? 5 : 3)));
}

function splitIntoParts(piece: string, parts: number): string[] {
  const chars = [...piece];
  if (parts <= 1 || chars.length <= 1) return [piece];
  const n = Math.min(parts, chars.length);
  const size = Math.ceil(chars.length / n);
  const out: string[] = [];
  for (let i = 0; i < chars.length; i += size) out.push(chars.slice(i, i + size).join(""));
  return out;
}

/**
 * Deterministic heuristic estimate. It NEVER invents token ids (tokenId/byteValues are null);
 * segments are an approximate visual split, and their count always equals tokenCount.
 */
export function estimateTokens(text: string, model: TokenizerModelRef, extraLimitations: string[] = []): TokenizationResult {
  const segments: TokenSegment[] = [];
  let count = 0;
  for (const m of text.matchAll(PIECE)) {
    const piece = m[0];
    const n = estimatePieceTokens(piece);
    for (const part of splitIntoParts(piece, n)) {
      segments.push({ index: count, tokenId: null, text: part, byteValues: null, colorIndex: count % TOKEN_COLOR_COUNT });
      count++;
    }
  }
  return {
    modelId: model.id,
    tokenCount: count,
    characterCount: countCharacters(text),
    wordCount: countWords(text),
    segments,
    accuracy: "estimated",
    encoding: null,
    method: "heuristic-estimator",
    limitations: [
      ...extraLimitations,
      "Heuristic estimate: no verified tokenizer is available for this model, so the count and token boundaries are approximate.",
      REQUEST_OVERHEAD_NOTE,
    ],
  };
}

export const fallbackAdapter: TokenizerAdapter = {
  id: "fallback-estimator",
  supportedModels: ["Any model without a verified or compatible tokenizer"],
  supports: () => true,
  accuracy: "estimated",
  encoding: null,
  tokenize: async (text, model) => estimateTokens(text, model),
};
