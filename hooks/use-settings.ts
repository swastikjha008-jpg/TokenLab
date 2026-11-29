"use client";

import { useCallback } from "react";
import { STORAGE_KEYS } from "@/lib/browser-storage";
import { useLocalStorage } from "./use-local-storage";

export interface PlaygroundSettings {
  showBoundaries: boolean;
  compactTable: boolean;
  /** Last selected model id (restored once the catalogue has loaded). */
  modelId: string | null;
  /** User-curated comparison set; null = automatic defaults. */
  comparisonIds: string[] | null;
}

const DEFAULTS: PlaygroundSettings = {
  showBoundaries: true,
  compactTable: false,
  modelId: null,
  comparisonIds: null,
};

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function sanitizeSettings(value: unknown): PlaygroundSettings {
  if (typeof value !== "object" || value === null) return DEFAULTS;
  const v = value as Record<string, unknown>;
  const ids = Array.isArray(v.comparisonIds)
    ? v.comparisonIds.filter((x): x is string => typeof x === "string").slice(0, 40)
    : null;
  return {
    showBoundaries: bool(v.showBoundaries, DEFAULTS.showBoundaries),
    compactTable: bool(v.compactTable, DEFAULTS.compactTable),
    modelId: typeof v.modelId === "string" && v.modelId.length < 200 ? v.modelId : null,
    comparisonIds: ids,
  };
}

export function useSettings() {
  const [settings, setSettings, reset] = useLocalStorage<PlaygroundSettings>(
    STORAGE_KEYS.settings,
    DEFAULTS,
    sanitizeSettings,
  );

  const update = useCallback(
    (patch: Partial<PlaygroundSettings>) => setSettings((prev) => ({ ...prev, ...patch })),
    [setSettings],
  );

  return { settings, update, reset };
}
