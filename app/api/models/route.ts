import { z } from "zod";
import type { ApiErrorCode, ApiErrorResponse, ModelsSuccessResponse } from "../../../types/api";
import { CatalogueError } from "../../../lib/server/errors";
import { getCatalogue } from "../../../lib/server/model-service";

export const runtime = "nodejs";

// Only `textOnly` is supported; unknown params are rejected (400) rather than ignored.
const querySchema = z.object({ textOnly: z.enum(["true", "false"]).optional() }).strict();

function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  extraHeaders: Record<string, string> = {},
): Response {
  const body: ApiErrorResponse = { success: false, error: { code, message } };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...extraHeaders } });
}

export async function GET(request: Request): Promise<Response> {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const query = querySchema.safeParse(params);
  if (!query.success) {
    return errorResponse(400, "INVALID_QUERY", "Unsupported or invalid query parameters.");
  }

  try {
    const { models, meta } = await getCatalogue({ textOnly: query.data.textOnly !== "false" });
    const body: ModelsSuccessResponse = { success: true, data: models, meta };
    return Response.json(body, {
      status: 200,
      headers: {
        // Short CDN window; the authoritative 1h cache is the Next.js Data Cache.
        // Stale responses are not cached by the CDN so recovery is picked up quickly.
        "Cache-Control": meta.isStale
          ? "no-store"
          : "public, s-maxage=300, stale-while-revalidate=3600",
      },
    });
  } catch (err) {
    if (err instanceof CatalogueError) {
      const headers: Record<string, string> = {};
      if (err.retryAfterSeconds !== undefined) headers["Retry-After"] = String(err.retryAfterSeconds);
      return errorResponse(err.status, err.code, err.message, headers);
    }
    console.error("[tokenlab] /api/models unexpected failure:", err instanceof Error ? err.name : "unknown");
    return errorResponse(500, "INTERNAL_ERROR", "Something went wrong.");
  }
}
