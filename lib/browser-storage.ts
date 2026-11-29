/**
 * Safe localStorage helpers. Every call is guarded so server rendering,
 * private-mode browsers and quota errors never throw.
 */

const CHANGE_EVENT = "tokenlab:storage";

/** Prompt history is owned by lib/storage.ts (validated, versioned). This file is for light UI settings. */
export const STORAGE_KEYS = {
  settings: "tokenlab:settings:v1",
} as const;

export function readRaw(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeRaw(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Quota exceeded or storage disabled — the app keeps working in memory.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function removeRaw(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function subscribeToStorage(callback: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Parse JSON and run it through a sanitizer; corrupted data yields `fallback`. */
export function parseStored<T>(
  raw: string | null,
  sanitize: (value: unknown) => T,
  fallback: T,
): T {
  if (raw === null) return fallback;
  try {
    return sanitize(JSON.parse(raw));
  } catch {
    return fallback;
  }
}
