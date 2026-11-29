import { z } from "zod";
import { CatalogueError } from "./errors";

const price = z.union([z.string(), z.number()]).nullish();

/**
 * Lenient per-model schema: only `id` is mandatory; everything else is optional so
 * additive/unknown upstream fields (passthrough) never break validation.
 */
const upstreamModelSchema = z
  .object({
    id: z.string().min(1),
    canonical_slug: z.string().nullish(),
    name: z.string().nullish(),
    description: z.string().nullish(),
    created: z.number().nullish(),
    context_length: z.number().nullish(),
    architecture: z
      .object({
        modality: z.string().nullish(),
        input_modalities: z.array(z.string()).nullish(),
        output_modalities: z.array(z.string()).nullish(),
        tokenizer: z.string().nullish(),
      })
      .passthrough()
      .nullish(),
    pricing: z
      .object({
        prompt: price,
        completion: price,
        request: price,
        input_cache_read: price,
        input_cache_write: price,
      })
      .passthrough()
      .nullish(),
    top_provider: z
      .object({
        context_length: z.number().nullish(),
        max_completion_tokens: z.number().nullish(),
      })
      .passthrough()
      .nullish(),
    supported_parameters: z.array(z.string()).nullish(),
  })
  .passthrough();

export type UpstreamModel = z.infer<typeof upstreamModelSchema>;

const envelopeSchema = z.object({ data: z.array(z.unknown()) }).passthrough();

const invalid = () =>
  new CatalogueError("UPSTREAM_INVALID_RESPONSE", 502, "The model catalogue returned an unexpected response.");

/**
 * Validate the catalogue envelope strictly, individual models leniently:
 * one malformed entry is skipped (and counted) instead of failing the whole catalogue.
 */
export function parseUpstreamCatalogue(json: unknown): { models: UpstreamModel[]; skipped: number } {
  const envelope = envelopeSchema.safeParse(json);
  if (!envelope.success) throw invalid();

  const models: UpstreamModel[] = [];
  let skipped = 0;
  for (const raw of envelope.data.data) {
    const parsed = upstreamModelSchema.safeParse(raw);
    if (parsed.success) models.push(parsed.data);
    else skipped++;
  }
  if (models.length === 0) throw invalid();
  return { models, skipped };
}
