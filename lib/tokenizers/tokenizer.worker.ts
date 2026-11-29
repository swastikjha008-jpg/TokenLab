import type { TokenizerWorkerRequest, TokenizerWorkerResponse } from "../../types/token";
import { PromptTooLargeError } from "./types";
import { tokenizeForModel } from "./registry";

interface WorkerScope {
  onmessage: ((e: { data: TokenizerWorkerRequest }) => void) | null;
  postMessage(message: TokenizerWorkerResponse): void;
}
const ctx = self as unknown as WorkerScope;

ctx.onmessage = async ({ data }) => {
  const { requestId, text, model } = data;
  try {
    const result = await tokenizeForModel(model, text);
    ctx.postMessage({ requestId, ok: true, result });
  } catch (err) {
    if (err instanceof PromptTooLargeError) {
      ctx.postMessage({ requestId, ok: false, code: "PROMPT_TOO_LARGE", message: err.message });
    } else {
      // Deliberately generic: never echo prompt content.
      ctx.postMessage({ requestId, ok: false, code: "TOKENIZER_FAILED", message: "Tokenization failed." });
    }
  }
};
