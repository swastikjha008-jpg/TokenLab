"use client";

import { useMemo, useState } from "react";
import { countCharacters, countWords } from "@/lib/utils";

export interface TextStats {
  characters: number;
  words: number;
  lines: number;
}

/** Prompt text plus instant (non-debounced) character / word / line stats. */
export function usePrompt(initialText: string) {
  const [text, setText] = useState(initialText);
  const stats = useMemo<TextStats>(
    () => ({
      characters: countCharacters(text),
      words: countWords(text),
      lines: text.length === 0 ? 0 : text.split("\n").length,
    }),
    [text],
  );
  return { text, setText, stats };
}
