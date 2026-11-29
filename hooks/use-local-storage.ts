"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  parseStored,
  readRaw,
  removeRaw,
  subscribeToStorage,
  writeRaw,
} from "@/lib/browser-storage";

/**
 * SSR-safe localStorage binding built on useSyncExternalStore. The server
 * (and the hydration pass) always see `fallback`, so there are no hydration
 * mismatches, and corrupted data is sanitized instead of crashing.
 *
 * `fallback` and `sanitize` must be referentially stable (module-level).
 */
export function useLocalStorage<T>(
  key: string,
  fallback: T,
  sanitize: (value: unknown) => T,
) {
  const raw = useSyncExternalStore(
    subscribeToStorage,
    () => readRaw(key),
    () => null,
  );

  const value = useMemo(
    () => parseStored(raw, sanitize, fallback),
    [raw, sanitize, fallback],
  );

  const setValue = useCallback(
    (next: T | ((previous: T) => T)) => {
      const previous = parseStored(readRaw(key), sanitize, fallback);
      const resolved =
        typeof next === "function" ? (next as (p: T) => T)(previous) : next;
      writeRaw(key, JSON.stringify(resolved));
    },
    [key, sanitize, fallback],
  );

  const reset = useCallback(() => removeRaw(key), [key]);

  return [value, setValue, reset] as const;
}
