import type { Model } from "../types/model";
import type { PromptHistoryEntry } from "../types/prompt";
import { HISTORY_STORAGE_KEY, MAX_HISTORY_ENTRIES } from "./constants";
import { promptHistoryEntrySchema, promptHistoryStoreSchema } from "./validation";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadResult = { entries: PromptHistoryEntry[]; status: "ok" | "empty" | "corrupt" | "unavailable"; droppedEntries: number };
export type SaveResult = { ok: true } | { ok: false; reason: "quota" | "unavailable" };

function getStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // e.g. blocked by privacy settings
  }
}

/**
 * Validates persisted data. Invalid entries are dropped individually; unreadable JSON is
 * moved to a ":corrupt" backup key (so nothing is silently destroyed) and history starts empty.
 * Call from an effect (not during render) to avoid hydration mismatches.
 */
export function loadHistory(storage?: StorageLike): LoadResult {
  const s = getStorage(storage);
  if (!s) return { entries: [], status: "unavailable", droppedEntries: 0 };
  let raw: string | null;
  try {
    raw = s.getItem(HISTORY_STORAGE_KEY);
  } catch {
    return { entries: [], status: "unavailable", droppedEntries: 0 };
  }
  if (raw === null) return { entries: [], status: "empty", droppedEntries: 0 };

  try {
    const store = promptHistoryStoreSchema.parse(JSON.parse(raw));
    const entries: PromptHistoryEntry[] = [];
    let dropped = 0;
    for (const e of store.entries) {
      const parsed = promptHistoryEntrySchema.safeParse(e);
      if (parsed.success) entries.push(parsed.data);
      else dropped++;
    }
    return { entries, status: "ok", droppedEntries: dropped };
  } catch {
    try {
      s.setItem(`${HISTORY_STORAGE_KEY}:corrupt`, raw);
      s.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    return { entries: [], status: "corrupt", droppedEntries: 0 };
  }
}

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof Error) && typeof err !== "object") return false;
  const e = err as { name?: string; code?: number };
  return e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014;
}

export function saveHistory(entries: PromptHistoryEntry[], storage?: StorageLike): SaveResult {
  const s = getStorage(storage);
  if (!s) return { ok: false, reason: "unavailable" };
  try {
    s.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, entries }));
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: isQuotaError(err) ? "quota" : "unavailable" };
  }
}

export function clearHistory(storage?: StorageLike): SaveResult {
  const s = getStorage(storage);
  if (!s) return { ok: false, reason: "unavailable" };
  try {
    s.removeItem(HISTORY_STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

// ---- pure list operations (the hook persists the result) ----

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function defaultTitle(prompt: string): string {
  const first = prompt.trim().split(/\r?\n/)[0] ?? "";
  return first.length > 60 ? `${first.slice(0, 57)}...` : first || "Untitled prompt";
}

export function addEntry(
  entries: PromptHistoryEntry[],
  input: { prompt: string; modelId: string | null; expectedOutputTokens: number; title?: string },
  now: Date = new Date(),
): PromptHistoryEntry[] {
  const ts = now.toISOString();
  const entry: PromptHistoryEntry = {
    id: newId(),
    title: (input.title?.trim() || defaultTitle(input.prompt)).slice(0, 200),
    prompt: input.prompt,
    modelId: input.modelId,
    expectedOutputTokens: input.expectedOutputTokens,
    createdAt: ts,
    updatedAt: ts,
  };
  return [entry, ...entries].slice(0, MAX_HISTORY_ENTRIES);
}

export function renameEntry(entries: PromptHistoryEntry[], id: string, title: string, now: Date = new Date()): PromptHistoryEntry[] {
  const t = title.trim().slice(0, 200);
  if (!t) return entries;
  return entries.map((e) => (e.id === id ? { ...e, title: t, updatedAt: now.toISOString() } : e));
}

export function deleteEntry(entries: PromptHistoryEntry[], id: string): PromptHistoryEntry[] {
  return entries.filter((e) => e.id !== id);
}

export function searchHistory(entries: PromptHistoryEntry[], query: string): PromptHistoryEntry[] {
  const q = query.trim().toLowerCase();
  return q ? entries.filter((e) => `${e.title}\n${e.prompt}`.toLowerCase().includes(q)) : entries;
}

/** Resolve a saved model id against the CURRENT catalogue; null if it was removed/renamed. */
export function findModelForHistory(entry: Pick<PromptHistoryEntry, "modelId">, models: Model[]): Model | null {
  if (!entry.modelId) return null;
  return models.find((m) => m.id === entry.modelId) ?? models.find((m) => m.canonicalSlug === entry.modelId) ?? null;
}
