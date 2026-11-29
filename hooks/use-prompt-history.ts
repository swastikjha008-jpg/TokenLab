"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { PromptHistoryEntry } from "@/types/prompt";
import {
  addEntry,
  clearHistory,
  deleteEntry,
  loadHistory,
  renameEntry,
  saveHistory,
  type LoadResult,
  type SaveResult,
} from "@/lib/storage";
import { HISTORY_STORAGE_KEY } from "@/lib/constants";

export interface HistoryState {
  entries: PromptHistoryEntry[];
  /** Whether browser storage could be read. "unavailable" = private mode / blocked. */
  status: LoadResult["status"];
  droppedEntries: number;
  /** Set when the last write failed (quota or blocked); the in-memory list is still shown. */
  saveError: Extract<SaveResult, { ok: false }>["reason"] | null;
}

const INITIAL: HistoryState = { entries: [], status: "empty", droppedEntries: 0, saveError: null };

// Module-level store: SSR/hydration always see INITIAL, the real data loads after subscribe.
let state: HistoryState = INITIAL;
let loaded = false;
const listeners = new Set<() => void>();

function set(next: HistoryState) {
  state = next;
  listeners.forEach((l) => l());
}

function refreshFromStorage() {
  const result = loadHistory();
  loaded = true;
  set({ entries: result.entries, status: result.status, droppedEntries: result.droppedEntries, saveError: null });
}

function onStorageEvent(e: StorageEvent) {
  if (e.key === null || e.key === HISTORY_STORAGE_KEY) refreshFromStorage();
}

function subscribe(listener: () => void) {
  if (!loaded) refreshFromStorage();
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorageEvent);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorageEvent);
  };
}

function commit(entries: PromptHistoryEntry[]) {
  const result = saveHistory(entries);
  set({ ...state, entries, saveError: result.ok ? null : result.reason });
}

export function usePromptHistory() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => INITIAL);

  const save = useCallback(
    (input: { title: string; prompt: string; modelId: string | null; expectedOutputTokens: number }) =>
      commit(addEntry(state.entries, input)),
    [],
  );
  const rename = useCallback((id: string, title: string) => commit(renameEntry(state.entries, id, title)), []);
  const remove = useCallback((id: string) => commit(deleteEntry(state.entries, id)), []);
  const clear = useCallback(() => {
    const result = clearHistory();
    set({ ...state, entries: [], saveError: result.ok ? null : result.reason });
  }, []);

  return { ...snapshot, save, rename, remove, clear };
}
