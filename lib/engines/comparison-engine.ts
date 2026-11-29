import type { Model } from "../../types/model";
import type { CostEstimate } from "../../types/pricing";
import type { TokenAccuracy } from "../../types/token";
import { D, parseNonNegativeDecimal } from "../decimal";
import { estimateCost, unavailableCost } from "./cost-engine";

export interface ModelFilters {
  query?: string;
  authors?: string[];
  pricing?: "all" | "free" | "paid";
  minContextLength?: number;
}

export function filterModels(models: Model[], f: ModelFilters): Model[] {
  const q = f.query?.trim().toLowerCase();
  const authors = f.authors && f.authors.length > 0 ? new Set(f.authors.map((a) => a.toLowerCase())) : null;
  return models.filter((m) => {
    if (q && !`${m.name} ${m.id} ${m.author}`.toLowerCase().includes(q)) return false;
    if (authors && !authors.has(m.author.toLowerCase())) return false;
    if (f.pricing === "free" && m.isFree !== true) return false;
    if (f.pricing === "paid" && m.isFree !== false) return false;
    if (f.minContextLength !== undefined && (m.contextLength === null || m.contextLength < f.minContextLength)) {
      return false;
    }
    return true;
  });
}

/** Per-model token count; each model is counted with ITS OWN tokenizer/estimator. */
export interface TokenCountRef {
  count: number;
  accuracy: TokenAccuracy;
}

export interface ComparisonRow {
  model: Model;
  inputTokens: number | null;
  tokenAccuracy: TokenAccuracy | null;
  cost: CostEstimate;
  isCheapest: boolean;
}

export function buildComparisonRows(
  models: Model[],
  tokenCounts: Record<string, TokenCountRef | undefined>,
  opts: { expectedOutputTokens: number; requestCount?: number },
): ComparisonRow[] {
  const requestCount = opts.requestCount ?? 1;
  const rows = models.map<ComparisonRow>((model) => {
    const tc = tokenCounts[model.id];
    const cost = tc
      ? estimateCost({
          inputTokens: tc.count,
          expectedOutputTokens: opts.expectedOutputTokens,
          requestCount,
          pricing: model,
          inputTokenAccuracy: tc.accuracy,
        })
      : unavailableCost(requestCount, "No token count is available for this model yet.");
    return { model, inputTokens: tc?.count ?? null, tokenAccuracy: tc?.accuracy ?? null, cost, isCheapest: false };
  });
  return markCheapest(rows);
}

/** Highlights the lowest comparable total; unavailable prices are excluded. Needs >= 2 comparable rows. */
export function markCheapest(rows: ComparisonRow[]): ComparisonRow[] {
  const comparable = rows
    .map((r) => (r.cost.totalCost === null ? null : new D(r.cost.totalCost)))
    .filter((d): d is NonNullable<typeof d> => d !== null);
  if (comparable.length < 2) return rows.map((r) => ({ ...r, isCheapest: false }));
  const min = comparable.reduce((a, b) => (a.lte(b) ? a : b));
  return rows.map((r) => ({ ...r, isCheapest: r.cost.totalCost !== null && new D(r.cost.totalCost).eq(min) }));
}

export type SortKey = "inputPrice" | "outputPrice" | "estimatedCost" | "contextLength" | "createdAt" | "name";
export type SortDirection = "asc" | "desc";

function sortValue(row: ComparisonRow, key: SortKey): number | string | null {
  const m = row.model;
  switch (key) {
    case "inputPrice":
      return parseNonNegativeDecimal(m.inputPricePerToken)?.toNumber() ?? null;
    case "outputPrice":
      return parseNonNegativeDecimal(m.outputPricePerToken)?.toNumber() ?? null;
    case "estimatedCost":
      return row.cost.totalCost === null ? null : new D(row.cost.totalCost).toNumber();
    case "contextLength":
      return m.contextLength;
    case "createdAt":
      return m.createdAt === null ? null : Date.parse(m.createdAt);
    case "name":
      return m.name.toLowerCase();
  }
}

/** Unavailable values always sort last, regardless of direction. Ties fall back to name. */
export function sortRows(rows: ComparisonRow[], key: SortKey, direction: SortDirection = "asc"): ComparisonRow[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = sortValue(a, key);
    const vb = sortValue(b, key);
    if (va === null && vb === null) return a.model.name.localeCompare(b.model.name);
    if (va === null) return 1;
    if (vb === null) return -1;
    const cmp = typeof va === "string" && typeof vb === "string" ? va.localeCompare(vb) : (va as number) - (vb as number);
    return cmp !== 0 ? cmp * sign : a.model.name.localeCompare(b.model.name);
  });
}
