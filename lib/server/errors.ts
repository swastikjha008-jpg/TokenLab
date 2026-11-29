import type { ApiErrorCode } from "../../types/api";

/** Error with a safe, client-presentable message. Never carries upstream bodies. */
export class CatalogueError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly status: 429 | 502 | 503,
    message: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "CatalogueError";
  }
}
