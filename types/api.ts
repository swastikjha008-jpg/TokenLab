import type { Model } from "./model";

export interface ModelsMeta {
  source: "OpenRouter";
  currency: "USD";
  totalModels: number;
  /** Time the catalogue was actually retrieved from OpenRouter (not the time of this response). */
  lastUpdated: string;
  cacheTTL: number;
  isStale: boolean;
  /** Upstream entries dropped because they failed validation. */
  skippedModels: number;
}

export interface ModelsSuccessResponse {
  success: true;
  data: Model[];
  meta: ModelsMeta;
}

export type ApiErrorCode =
  | "INVALID_QUERY"
  | "UPSTREAM_RATE_LIMITED"
  | "UPSTREAM_INVALID_RESPONSE"
  | "CATALOGUE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface ApiErrorResponse {
  success: false;
  error: { code: ApiErrorCode; message: string };
}

export type ModelsResponse = ModelsSuccessResponse | ApiErrorResponse;
