import type { TokenAccuracy, TokenizationResult, TokenizerModelRef } from "../../types/token";

export interface TokenizerAdapter {
  id: string;
  /** Human-readable list of model families this adapter covers (documentation / UI). */
  supportedModels: string[];
  supports(model: TokenizerModelRef): boolean;
  tokenize(text: string, model: TokenizerModelRef): Promise<TokenizationResult>;
  accuracy: TokenAccuracy;
  encoding: string | null;
}

export class PromptTooLargeError extends Error {
  constructor(public readonly limit: number) {
    super(`Prompt exceeds the ${limit.toLocaleString("en-US")} character analysis limit.`);
    this.name = "PromptTooLargeError";
  }
}

export const REQUEST_OVERHEAD_NOTE =
  "Plain-text count only: message framing, system prompts, tool schemas and other request overhead can add tokens, so this is not an API billing figure.";
