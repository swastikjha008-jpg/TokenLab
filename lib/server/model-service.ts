import type { ModelsMeta } from "../../types/api";
import type { Model } from "../../types/model";
import { CATALOGUE_STALE_GRACE_SECONDS, CATALOGUE_TTL_SECONDS } from "../constants";
import { CatalogueError } from "./errors";
import { filterTextModels, normalizeCatalogue } from "./model-normalizer";
import { fetchUpstreamCatalogue, type FetchOptions } from "./openrouter-client";
import { parseUpstreamCatalogue } from "./upstream-validation";

interface Snapshot {
  models: Model[];
  skipped: number;
  fetchedAt: Date;
}

export interface CatalogueResult {
  models: Model[];
  meta: ModelsMeta;
}

/**
 * Best-effort per-instance fallback ONLY. Serverless instances are ephemeral, so
 * correctness never depends on this: the Next.js Data Cache (see openrouter-client)
 * is the shared cache, and staleness is derived from the data's own timestamp.
 */
let lastGood: Snapshot | null = null;
let inflight: Promise<Snapshot> | null = null;

async function loadSnapshot(fetchOpts?: FetchOptions): Promise<Snapshot> {
  const { json, fetchedAt } = await fetchUpstreamCatalogue(fetchOpts);
  const { models: upstream, skipped } = parseUpstreamCatalogue(json);
  const snapshot: Snapshot = { models: normalizeCatalogue(upstream), skipped, fetchedAt };
  // Never let an older response overwrite a newer one; preserve the original retrieval time.
  if (!lastGood || snapshot.fetchedAt >= lastGood.fetchedAt) lastGood = snapshot;
  return snapshot;
}

export async function getCatalogue(
  options: { textOnly?: boolean; fetchOpts?: FetchOptions; now?: Date } = {},
): Promise<CatalogueResult> {
  const textOnly = options.textOnly ?? true;
  const now = options.now ?? new Date();

  let snapshot: Snapshot;
  let servedFromFallback = false;

  try {
    inflight ??= loadSnapshot(options.fetchOpts).finally(() => {
      inflight = null;
    });
    snapshot = await inflight;
  } catch (err) {
    if (lastGood) {
      snapshot = lastGood;
      servedFromFallback = true;
    } else if (err instanceof CatalogueError) {
      throw err;
    } else {
      throw new CatalogueError("CATALOGUE_UNAVAILABLE", 503, "The model catalogue is temporarily unavailable.");
    }
  }

  const ageSeconds = (now.getTime() - snapshot.fetchedAt.getTime()) / 1000;
  const overdue = ageSeconds > CATALOGUE_TTL_SECONDS + CATALOGUE_STALE_GRACE_SECONDS;
  const models = textOnly ? filterTextModels(snapshot.models) : snapshot.models;

  return {
    models,
    meta: {
      source: "OpenRouter",
      currency: "USD",
      totalModels: models.length,
      lastUpdated: snapshot.fetchedAt.toISOString(),
      cacheTTL: CATALOGUE_TTL_SECONDS,
      isStale: servedFromFallback || overdue,
      skippedModels: snapshot.skipped,
    },
  };
}

/** Test helper: clears per-instance state. */
export function __resetCatalogueStateForTests(): void {
  lastGood = null;
  inflight = null;
}
