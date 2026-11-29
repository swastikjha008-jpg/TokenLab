"use client";

import { useEffect, useRef, useState } from "react";
import type { TokenizationResult, TokenizerModelRef, TokenizerWorkerRequest, TokenizerWorkerResponse } from "../types/token";
import { TOKENIZE_DEBOUNCE_MS, TOKENIZER_TIMEOUT_MS } from "../lib/constants";

export type TokenAccuracyIndicator = "verified" | "estimated" | "loading" | "unavailable";

export interface TokenizerState {
  result: TokenizationResult | null;
  indicator: TokenAccuracyIndicator;
  /** Safe message when tokenization failed or the prompt is too large. Prompt text is preserved by the caller. */
  error: string | null;
}

// ---- shared worker + request bookkeeping ----
let worker: Worker | null = null;
let nextRequestId = 0;
const pending = new Map<number, (r: TokenizerWorkerResponse) => void>();

function failAll(message: string) {
  for (const [requestId, resolve] of pending) {
    resolve({ requestId, ok: false, code: "TOKENIZER_FAILED", message });
  }
  pending.clear();
}

function getWorker(): Worker | null {
  if (worker) return worker;
  try {
    const w = new Worker(new URL("../lib/tokenizers/tokenizer.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<TokenizerWorkerResponse>) => {
      pending.get(e.data.requestId)?.(e.data);
      pending.delete(e.data.requestId);
    };
    w.onerror = () => {
      failAll("Tokenizer worker crashed.");
      w.terminate();
      worker = null;
    };
    worker = w;
  } catch {
    worker = null;
  }
  return worker;
}

export async function runTokenizer(model: TokenizerModelRef, text: string): Promise<TokenizerWorkerResponse> {
  const requestId = ++nextRequestId;
  const w = getWorker();
  if (!w) {
    // Main-thread fallback if workers are unavailable.
    try {
      const { tokenizeForModel } = await import("../lib/tokenizers/registry");
      return { requestId, ok: true, result: await tokenizeForModel(model, text) };
    } catch (err) {
      const tooLarge = err instanceof Error && err.name === "PromptTooLargeError";
      return {
        requestId,
        ok: false,
        code: tooLarge ? "PROMPT_TOO_LARGE" : "TOKENIZER_FAILED",
        message: tooLarge ? (err as Error).message : "Tokenization failed.",
      };
    }
  }
  return new Promise((resolve) => {
    // Safety net: a stuck worker would queue every later request behind it. After the timeout we
    // kill it (a fresh one is created on demand) and show a clearly labelled heuristic estimate.
    const timer = setTimeout(async () => {
      if (!pending.delete(requestId)) return;
      w.terminate();
      if (worker === w) worker = null;
      failAll("Tokenizer worker was restarted.");
      const { estimateTokens } = await import("../lib/tokenizers/fallback-estimator");
      resolve({
        requestId,
        ok: true,
        result: estimateTokens(text, model, ["Exact tokenization took too long, so a heuristic estimate is shown instead."]),
      });
    }, TOKENIZER_TIMEOUT_MS);
    pending.set(requestId, (r) => {
      clearTimeout(timer);
      resolve(r);
    });
    const req: TokenizerWorkerRequest = { requestId, text, model };
    w.postMessage(req);
  });
}

export function useTokenizer(text: string, model: TokenizerModelRef | null): TokenizerState {
  const [state, setState] = useState<TokenizerState>({ result: null, indicator: "loading", error: null });
  const latest = useRef(0);
  const modelId = model?.id ?? null;
  const author = model?.author ?? null;
  const family = model?.tokenizer ?? null;

  useEffect(() => {
    if (modelId === null || author === null) return; // reported as "unavailable" by the return value below
    const ref: TokenizerModelRef = { id: modelId, author, tokenizer: family };
    const ticket = ++latest.current;
    // Intentional: flag "loading" immediately while the debounced job is queued.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((s) => ({ ...s, indicator: "loading" })); // keep the previous result visible while recomputing

    const timer = setTimeout(async () => {
      const res = await runTokenizer(ref, text);
      if (ticket !== latest.current) return; // outdated: prompt/model changed meanwhile
      if (res.ok) {
        setState({
          result: res.result,
          indicator: res.result.accuracy === "exact" ? "verified" : "estimated",
          error: null,
        });
      } else {
        setState((s) => ({ result: s.result, indicator: "unavailable", error: res.message }));
      }
    }, TOKENIZE_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      latest.current++; // discard any in-flight result
    };
  }, [text, modelId, author, family]);

  if (modelId === null) return { result: null, indicator: "unavailable", error: null };
  return state;
}
