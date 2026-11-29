"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { ApiErrorResponse, ModelsMeta, ModelsResponse } from "../types/api";
import type { Model } from "../types/model";
import { CATALOGUE_TTL_SECONDS } from "../lib/constants";

export type CatalogueStatus = "loading" | "ready" | "refreshing" | "stale" | "unavailable";

export interface CatalogueState {
  models: Model[];
  meta: ModelsMeta | null;
  status: CatalogueStatus;
  /** Safe message from the last failed refresh (cleared on success). */
  error: string | null;
}

const TTL_MS = CATALOGUE_TTL_SECONDS * 1000;
const INITIAL: CatalogueState = { models: [], meta: null, status: "loading", error: null };

// ---- module-level store: one catalogue shared by every component, one in-flight request ----
let state: CatalogueState = INITIAL;
let clientFetchedAt = 0;
let inflight: Promise<void> | null = null;
let subscribers = 0;
let intervalId: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function set(next: CatalogueState) {
  state = next;
  listeners.forEach((l) => l());
}

function isClientStale(): boolean {
  return state.meta === null || state.meta.isStale || Date.now() - clientFetchedAt > TTL_MS;
}

export function refreshCatalogue(): Promise<void> {
  if (inflight) return inflight; // dedupe concurrent requests
  set(state.models.length > 0 ? { ...state, status: "refreshing" } : { ...state, status: "loading", error: null });

  inflight = (async () => {
    try {
      const res = await fetch("/api/models");
      const body = (await res.json()) as ModelsResponse;
      if (!body.success) throw new Error((body as ApiErrorResponse).error.message);
      clientFetchedAt = Date.now();
      set({ models: body.data, meta: body.meta, status: body.meta.isStale ? "stale" : "ready", error: null });
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : "The model catalogue is unavailable.";
      // Keep the last good catalogue; never substitute demo prices.
      set(
        state.models.length > 0
          ? { ...state, status: "stale", error: message }
          : { models: [], meta: null, status: "unavailable", error: message },
      );
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

function ensureFresh() {
  if (isClientStale()) void refreshCatalogue();
}

function onFocus() {
  ensureFresh();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (subscribers++ === 0) {
    window.addEventListener("focus", onFocus);
    intervalId = setInterval(() => void refreshCatalogue(), TTL_MS);
  }
  return () => {
    listeners.delete(listener);
    if (--subscribers === 0) {
      window.removeEventListener("focus", onFocus);
      if (intervalId) clearInterval(intervalId);
      intervalId = null;
    }
  };
}

export function useModels() {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => INITIAL);
  useEffect(() => {
    ensureFresh();
  }, []);
  const retry = useCallback(() => refreshCatalogue(), []);
  return { ...snapshot, refresh: retry };
}
