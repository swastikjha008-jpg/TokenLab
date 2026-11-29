import {
  CATALOGUE_CACHE_TAG,
  CATALOGUE_TTL_SECONDS,
  UPSTREAM_BASE_DELAY_MS,
  UPSTREAM_MAX_ATTEMPTS,
  UPSTREAM_MAX_INLINE_RETRY_AFTER_SECONDS,
  UPSTREAM_TIMEOUT_MS,
} from "../constants";
import { sleep } from "../utils";
import { CatalogueError } from "./errors";

/** Fixed, controlled upstream URL. This module is deliberately NOT a generic proxy. */
export const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";

export interface FetchOptions {
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
  timeoutMs?: number;
  maxAttempts?: number;
  baseDelayMs?: number;
  apiKey?: string | undefined;
}

export interface UpstreamFetchResult {
  json: unknown;
  /** When OpenRouter produced this response (Date header), preserved across Data Cache hits. */
  fetchedAt: Date;
}

function parseRetryAfter(header: string | null): number | null {
  if (!header) return null;
  const secs = Number(header);
  if (Number.isFinite(secs) && secs >= 0) return Math.ceil(secs);
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

const unavailable = () =>
  new CatalogueError("CATALOGUE_UNAVAILABLE", 503, "The model catalogue is temporarily unavailable.");

/**
 * GET the public catalogue. Uses the Next.js Data Cache (revalidate 1h, tagged) so
 * the upstream is hit at most ~once an hour per deployment region, with request-driven
 * stale-while-revalidate. Retries use exponential backoff + jitter; 429 is respected.
 */
export async function fetchUpstreamCatalogue(opts: FetchOptions = {}): Promise<UpstreamFetchResult> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const sleepImpl = opts.sleepImpl ?? sleep;
  const timeoutMs = opts.timeoutMs ?? UPSTREAM_TIMEOUT_MS;
  const maxAttempts = opts.maxAttempts ?? UPSTREAM_MAX_ATTEMPTS;
  const baseDelay = opts.baseDelayMs ?? UPSTREAM_BASE_DELAY_MS;
  const apiKey = opts.apiKey ?? process.env.OPENROUTER_API_KEY;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  let lastError: CatalogueError = unavailable();

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const backoff = () => sleepImpl(baseDelay * 2 ** (attempt - 1) + Math.floor(Math.random() * 100));
    const hasMore = attempt < maxAttempts;

    let res: Response;
    try {
      res = await fetchImpl(OPENROUTER_MODELS_URL, {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(timeoutMs),
        // `next` is a Next.js extension to RequestInit.
        next: { revalidate: CATALOGUE_TTL_SECONDS, tags: [CATALOGUE_CACHE_TAG] },
      } as RequestInit);
    } catch {
      // network error or timeout
      lastError = unavailable();
      if (hasMore) await backoff();
      continue;
    }

    if (res.status === 429) {
      const retryAfter = parseRetryAfter(res.headers.get("retry-after"));
      lastError = new CatalogueError(
        "UPSTREAM_RATE_LIMITED",
        429,
        "The model catalogue is rate limited. Please try again shortly.",
        retryAfter ?? 60,
      );
      if (hasMore && retryAfter !== null && retryAfter <= UPSTREAM_MAX_INLINE_RETRY_AFTER_SECONDS) {
        await sleepImpl(retryAfter * 1000);
        continue;
      }
      throw lastError;
    }

    if (res.status === 401 || res.status === 403) {
      // Upstream access requirements changed; surfaced to the client as a generic outage.
      console.error(`[tokenlab] OpenRouter catalogue auth failure (HTTP ${res.status}); check OPENROUTER_API_KEY.`);
      throw unavailable();
    }

    if (res.status >= 500) {
      lastError = unavailable();
      if (hasMore) await backoff();
      continue;
    }

    if (!res.ok) {
      console.error(`[tokenlab] OpenRouter catalogue unexpected HTTP ${res.status}.`);
      throw unavailable();
    }

    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new CatalogueError("UPSTREAM_INVALID_RESPONSE", 502, "The model catalogue returned an unexpected response.");
    }

    const dateHeader = res.headers.get("date");
    const parsed = dateHeader ? new Date(dateHeader) : null;
    const fetchedAt = parsed && !Number.isNaN(parsed.getTime()) ? parsed : new Date();
    return { json, fetchedAt };
  }

  throw lastError;
}
