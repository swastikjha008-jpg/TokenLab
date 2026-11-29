import type { Model } from "../../types/model";
import { D, parseNonNegativeDecimal, toMinTwoDecimals, toPlain, type Dec } from "../decimal";
import type { UpstreamModel } from "./upstream-validation";

const MILLION = 1_000_000;

function cleanText(value: string | null | undefined): string | null {
  if (value == null) return null;
  // Strip control characters; the UI must still render this as text, never HTML.
  const t = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return t === "" ? null : t;
}

function positiveInt(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : null;
}

function authorFromId(id: string): string {
  const i = id.indexOf("/");
  return i > 0 ? id.slice(0, i) : "unknown";
}

function toIso(created: number | null | undefined): string | null {
  if (typeof created !== "number" || !Number.isFinite(created) || created <= 0) return null;
  const ms = created > 1e11 ? created : created * 1000; // seconds (documented) or ms (defensive)
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** "text+image->text" -> { input: ["text","image"], output: ["text"] } */
function parseModalityString(modality: string | null | undefined): { input: string[]; output: string[] } {
  if (!modality) return { input: [], output: [] };
  const [i, o] = modality.split("->");
  const split = (s: string | undefined) => (s ? s.split("+").map((x) => x.trim()).filter(Boolean) : []);
  return { input: split(i), output: split(o) };
}

function perMillion(perToken: Dec | null): string | null {
  return perToken === null ? null : toMinTwoDecimals(perToken.mul(MILLION));
}

export function normalizeModel(u: UpstreamModel): Model {
  const pricing = u.pricing ?? {};
  const prompt = parseNonNegativeDecimal(pricing.prompt);
  const completion = parseNonNegativeDecimal(pricing.completion);
  const request = parseNonNegativeDecimal(pricing.request);
  const cacheRead = parseNonNegativeDecimal(pricing.input_cache_read);
  const cacheWrite = parseNonNegativeDecimal(pricing.input_cache_write);

  const fromString = parseModalityString(u.architecture?.modality);
  const inputModalities = u.architecture?.input_modalities ?? fromString.input;
  const outputModalities = u.architecture?.output_modalities ?? fromString.output;

  // Free only when both core prices are KNOWN and zero (a lone zero field is not enough).
  let isFree: boolean | null = null;
  if (prompt !== null && completion !== null) {
    isFree = prompt.isZero() && completion.isZero() && (request === null || request.isZero());
  }

  return {
    id: u.id,
    canonicalSlug: cleanText(u.canonical_slug),
    name: cleanText(u.name) ?? u.id,
    author: authorFromId(u.id),
    description: cleanText(u.description),
    contextLength: positiveInt(u.context_length) ?? positiveInt(u.top_provider?.context_length),
    maxCompletionTokens: positiveInt(u.top_provider?.max_completion_tokens),
    tokenizer: cleanText(u.architecture?.tokenizer),
    inputModalities,
    outputModalities,
    inputPricePerToken: prompt && toPlain(prompt),
    outputPricePerToken: completion && toPlain(completion),
    inputPricePerMillion: perMillion(prompt),
    outputPricePerMillion: perMillion(completion),
    requestPrice: request && toPlain(request),
    cacheReadPrice: cacheRead && toPlain(cacheRead),
    cacheWritePrice: cacheWrite && toPlain(cacheWrite),
    isFree,
    createdAt: toIso(u.created),
    supportedParameters: u.supported_parameters ?? [],
    dataSource: "openrouter",
  };
}

/** Normalise and de-duplicate by stable model id (first occurrence wins; variants keep distinct ids). */
export function normalizeCatalogue(upstream: UpstreamModel[]): Model[] {
  const seen = new Set<string>();
  const out: Model[] = [];
  for (const u of upstream) {
    if (seen.has(u.id)) continue;
    seen.add(u.id);
    out.push(normalizeModel(u));
  }
  return out;
}

/**
 * Text-in / text-out models (multimodal models that accept text are retained).
 * If upstream gives no modality info at all we keep the model rather than hide it.
 */
export function isTextModel(m: Pick<Model, "inputModalities" | "outputModalities">): boolean {
  const unknown = m.inputModalities.length === 0 && m.outputModalities.length === 0;
  if (unknown) return true;
  return m.inputModalities.includes("text") && m.outputModalities.includes("text");
}

export function filterTextModels(models: Model[]): Model[] {
  return models.filter(isTextModel);
}

export { D };
