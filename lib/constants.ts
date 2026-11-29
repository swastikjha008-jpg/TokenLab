export const CATALOGUE_TTL_SECONDS = 3600;
export const CATALOGUE_CACHE_TAG = "openrouter-models";
/** Age beyond TTL (+ this grace) means revalidation is failing or overdue -> flagged stale. */
export const CATALOGUE_STALE_GRACE_SECONDS = 300;
export const UPSTREAM_TIMEOUT_MS = 10_000;
export const UPSTREAM_MAX_ATTEMPTS = 3;
export const UPSTREAM_BASE_DELAY_MS = 300;
/** Longest Retry-After we will sleep through inside one request. */
export const UPSTREAM_MAX_INLINE_RETRY_AFTER_SECONDS = 3;

export const MAX_PROMPT_CHARS = 200_000;
export const MAX_EXPECTED_OUTPUT_TOKENS = 100_000_000;
export const MAX_REQUEST_COUNT = 1_000_000_000;
export const DEFAULT_EXPECTED_OUTPUT_TOKENS = 1000;
export const TOKENIZE_DEBOUNCE_MS = 200;
export const TOKENIZER_TIMEOUT_MS = 8000;
/** Number of distinct token highlight colours the UI cycles through. Match your existing palette. */
export const TOKEN_COLOR_COUNT = 6;

export const CONTEXT_WARNING_PCT = 70;
export const CONTEXT_CRITICAL_PCT = 90;
export const CONTEXT_EXCEEDED_PCT = 100;

export const HISTORY_STORAGE_KEY = "tokenlab:prompt-history:v1";
export const MAX_HISTORY_ENTRIES = 200;
