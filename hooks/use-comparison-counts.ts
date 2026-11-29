"use client";

import { useEffect, useRef, useState } from "react";
import type { Model } from "@/types/model";
import type { TokenCountRef } from "@/lib/engines/comparison-engine";
import { TOKENIZE_DEBOUNCE_MS } from "@/lib/constants";
import { runTokenizer } from "./use-tokenizer";

export interface ComparisonCounts {
  counts: Record<string, TokenCountRef | undefined>;
  /** True while counts for the current prompt/models are still being computed. */
  pending: boolean;
}

/**
 * Counts the prompt once per comparison model, each with ITS OWN tokenizer/estimator, through the
 * same shared worker as the main editor. Results for a stale prompt are discarded; models already
 * counted for the current prompt are not recomputed when the set changes.
 */
export function useComparisonCounts(text: string, models: Model[]): ComparisonCounts {
  const [state, setState] = useState<{ text: string | null; counts: Record<string, TokenCountRef> }>({
    text: null,
    counts: {},
  });
  const ticket = useRef(0);
  const key = models.map((m) => m.id).join("|");

  useEffect(() => {
    const mine = ++ticket.current;
    const timer = setTimeout(async () => {
      // Keep counts that are still valid for this exact prompt.
      const kept = state.text === text ? { ...state.counts } : {};
      const todo = models.filter((m) => !kept[m.id]);
      for (const m of todo) {
        const res = await runTokenizer({ id: m.id, author: m.author, tokenizer: m.tokenizer }, text);
        if (ticket.current !== mine) return;
        if (res.ok) kept[m.id] = { count: res.result.tokenCount, accuracy: res.result.accuracy };
      }
      if (ticket.current === mine) setState({ text, counts: kept });
    }, TOKENIZE_DEBOUNCE_MS * 2);

    return () => {
      clearTimeout(timer);
      ticket.current++;
    };
    // `models` is represented by `key`; `state` is intentionally read, not a trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, key]);

  const upToDate = state.text === text && models.every((m) => state.counts[m.id]);
  return { counts: state.counts, pending: !upToDate };
}
