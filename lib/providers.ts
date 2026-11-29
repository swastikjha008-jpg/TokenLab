import type { Model } from "@/types/model";

export interface ProviderInfo {
  /** Stable key, also the logo file name in /public/logos (without extension). */
  id: string;
  name: string;
  /** Path under /public, or null to fall back to a monogram badge. */
  logo: string | null;
  /** Accent used by the monogram fallback. */
  color: string;
}

/** Provider display data keyed by OpenRouter author slug (the id prefix, e.g. "meta-llama"). */
const P = (id: string, name: string, color: string, logo: string | null = id): ProviderInfo => ({
  id,
  name,
  color,
  logo: logo ? `/logos/${logo}.svg` : null,
});

const AUTHORS: Record<string, ProviderInfo> = {
  openai: P("openai", "OpenAI", "#10B981"),
  anthropic: P("anthropic", "Anthropic", "#D97757"),
  google: P("google", "Google", "#3B82F6"),
  deepseek: P("deepseek", "DeepSeek", "#4D6BFE"),
  "meta-llama": P("meta", "Meta", "#0A84FF"),
  meta: P("meta", "Meta", "#0A84FF"),
  "x-ai": P("xai", "xAI", "#EDEDEF"),
  mistralai: P("mistral", "Mistral", "#FA520F"),
  qwen: P("qwen", "Qwen", "#615CED"),
  nvidia: P("nvidia", "NVIDIA", "#76B900"),
  microsoft: P("microsoft", "Microsoft", "#00A4EF"),
  cohere: P("cohere", "Cohere", "#39594D"),
  amazon: P("amazon", "Amazon", "#FF9900"),
  perplexity: P("perplexity", "Perplexity", "#22B8CD"),
  moonshotai: P("moonshot", "Moonshot AI", "#EDEDEF"),
  "z-ai": P("zhipu", "Z.ai", "#3859FF"),
  minimax: P("minimax", "MiniMax", "#F23F5D"),
  baidu: P("baidu", "Baidu", "#2932E1"),
  bytedance: P("bytedance", "ByteDance", "#3C8CFF"),
  "bytedance-seed": P("bytedance", "ByteDance Seed", "#3C8CFF"),
  tencent: P("tencent", "Tencent", "#0052D9"),
  ai21: P("ai21", "AI21 Labs", "#EDEDEF"),
  inflection: P("inflection", "Inflection", "#EDEDEF"),
  nousresearch: P("nous", "Nous Research", "#EDEDEF"),
  liquid: P("liquid", "Liquid AI", "#EDEDEF"),
  "ibm-granite": P("ibm", "IBM", "#EDEDEF"),
  alibaba: P("alibaba", "Alibaba", "#FF6A00"),
  "stepfun-ai": P("stepfun", "StepFun", "#005AFF"),
  openrouter: P("openrouter", "OpenRouter", "#6566F1"),
  huggingfaceh4: P("huggingface", "Hugging Face", "#FFD21E"),
  "01-ai": P("yi", "01.AI", "#003425"),
  snowflake: P("snowflake", "Snowflake", "#29B5E8"),
  sambanova: P("sambanova", "SambaNova", "#EE7624"),
  internlm: P("internlm", "InternLM", "#3D7BFF"),
  rekaai: P("reka", "Reka", "#EDEDEF"),
};

/** Providers pinned to the top of pickers, in this order. */
export const FEATURED_AUTHORS = [
  "openai",
  "anthropic",
  "google",
  "deepseek",
  "meta-llama",
  "x-ai",
  "mistralai",
] as const;

function titleCase(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Deterministic accent for providers we have no data for. */
function hashColor(slug: string): string {
  let h = 0;
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `hsl(${h % 360} 70% 62%)`;
}

export function getProvider(author: string): ProviderInfo {
  return (
    AUTHORS[author.toLowerCase()] ?? {
      id: author,
      name: titleCase(author) || "Unknown",
      logo: null,
      color: hashColor(author),
    }
  );
}

export function isFeaturedAuthor(author: string): boolean {
  return (FEATURED_AUTHORS as readonly string[]).includes(author);
}

export interface ProviderGroup {
  author: string;
  provider: ProviderInfo;
  models: Model[];
}

/** Featured providers first (fixed order), then everyone else A–Z. Models keep their incoming order. */
export function groupByProvider(models: Model[]): ProviderGroup[] {
  const map = new Map<string, Model[]>();
  for (const m of models) {
    const list = map.get(m.author);
    if (list) list.push(m);
    else map.set(m.author, [m]);
  }
  const featured: string[] = FEATURED_AUTHORS.filter((a) => map.has(a));
  const rest = [...map.keys()]
    .filter((a) => !featured.includes(a))
    .sort((a, b) => getProvider(a).name.localeCompare(getProvider(b).name));
  return [...featured, ...rest].map((author) => ({
    author,
    provider: getProvider(author),
    models: map.get(author) ?? [],
  }));
}

/** Preferred default for the playground. GPT-4o first: it has a verified exact tokenizer. */
const DEFAULT_PREFERENCE = [
  "openai/gpt-4o",
  "openai/gpt-4.1",
  "anthropic/claude-sonnet-4.5",
  "anthropic/claude-sonnet-4",
  "google/gemini-2.5-pro",
];

export function pickDefaultModel(models: Model[], savedId: string | null): Model | null {
  if (models.length === 0) return null;
  const byId = new Map(models.map((m) => [m.id, m]));
  if (savedId && byId.has(savedId)) return byId.get(savedId) ?? null;
  for (const id of DEFAULT_PREFERENCE) {
    const hit = byId.get(id);
    if (hit) return hit;
  }
  const featured = models.find((m) => isFeaturedAuthor(m.author));
  return featured ?? models[0] ?? null;
}

/** Popular models used to seed the comparison table. */
const COMPARISON_PREFERENCE = [
  "openai/gpt-4o",
  "openai/gpt-4o-mini",
  "openai/gpt-4.1",
  "openai/gpt-5",
  "anthropic/claude-sonnet-4.5",
  "anthropic/claude-haiku-4.5",
  "anthropic/claude-opus-4.1",
  "google/gemini-2.5-pro",
  "google/gemini-2.5-flash",
  "deepseek/deepseek-chat",
  "deepseek/deepseek-r1",
  "meta-llama/llama-3.3-70b-instruct",
  "meta-llama/llama-4-maverick",
  "x-ai/grok-4",
  "mistralai/mistral-large",
  "mistralai/mistral-small-3.2-24b-instruct",
];

const MAX_AUTO_COMPARISON = 12;

/**
 * Default comparison set: preferred ids that exist, topped up with the newest paid, non-variant
 * model of each featured provider so every provider is represented even when ids drift.
 */
export function defaultComparisonIds(models: Model[]): string[] {
  const ids: string[] = [];
  const byId = new Map(models.map((m) => [m.id, m]));
  for (const id of COMPARISON_PREFERENCE) if (byId.has(id)) ids.push(id);

  for (const author of FEATURED_AUTHORS) {
    if (ids.some((id) => byId.get(id)?.author === author)) continue;
    const newest = models
      .filter((m) => m.author === author && !m.id.includes(":") && m.isFree === false)
      .sort((a, b) => Date.parse(b.createdAt ?? "") - Date.parse(a.createdAt ?? ""))[0];
    if (newest) ids.push(newest.id);
  }
  return ids.slice(0, MAX_AUTO_COMPARISON);
}
