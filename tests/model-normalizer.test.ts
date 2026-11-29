import { describe, expect, it } from "vitest";
import { CatalogueError } from "../lib/server/errors";
import { filterTextModels, normalizeCatalogue, normalizeModel } from "../lib/server/model-normalizer";
import { parseUpstreamCatalogue } from "../lib/server/upstream-validation";
import { upstreamModel } from "./fixtures";

const norm = (o: Record<string, unknown> = {}) => normalizeModel(parseUpstreamCatalogue({ data: [upstreamModel(o)] }).models[0]!);

describe("model normalizer", () => {
  it("converts per-token prices to per-million without precision loss", () => {
    const m = norm();
    expect(m.inputPricePerToken).toBe("0.000003");
    expect(m.inputPricePerMillion).toBe("3.00");
    expect(m.outputPricePerMillion).toBe("15.00");
    expect(m.cacheReadPrice).toBe("0.0000003");
    expect(norm({ pricing: { prompt: "0.0000025", completion: "0.00000015" } }).inputPricePerMillion).toBe("2.50");
    expect(norm({ pricing: { prompt: "0.0000025", completion: "0.00000015" } }).outputPricePerMillion).toBe("0.15");
    expect(norm({ pricing: { prompt: "0.00000000012", completion: "1" } }).inputPricePerMillion).toBe("0.00012");
  });

  it("treats missing, negative and malformed prices as unavailable (null), not zero", () => {
    for (const pricing of [undefined, null, {}, { prompt: "-1", completion: "-1" }, { prompt: "abc", completion: "" }, { prompt: "NaN" }]) {
      const m = norm({ pricing });
      expect(m.inputPricePerToken).toBeNull();
      expect(m.outputPricePerMillion).toBeNull();
      expect(m.isFree).toBeNull();
    }
  });

  it("classifies free models only when both prices are known and zero", () => {
    expect(norm({ pricing: { prompt: "0", completion: "0" } }).isFree).toBe(true);
    expect(norm({ pricing: { prompt: "0", completion: "0.000001" } }).isFree).toBe(false);
    expect(norm({ pricing: { prompt: "0", completion: "0", request: "0.01" } }).isFree).toBe(false);
    expect(norm({ pricing: { prompt: "0" } }).isFree).toBeNull(); // one zero field is not enough
    expect(norm({ pricing: { prompt: "0", completion: "-1" } }).isFree).toBeNull();
  });

  it("derives author from the id prefix and handles unknown authors / variants", () => {
    expect(norm().author).toBe("anthropic");
    expect(norm({ id: "brand-new-lab/model-1:free" }).author).toBe("brand-new-lab");
    expect(norm({ id: "noslash" }).author).toBe("unknown");
  });

  it("converts created seconds to ISO, tolerates bad values, passes unknown fields", () => {
    expect(norm().createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(norm({ created: null }).createdAt).toBeNull();
    expect(norm({ created: -5 }).createdAt).toBeNull();
  });

  it("falls back to top_provider context and keeps maxCompletionTokens separate", () => {
    const m = norm({ context_length: null });
    expect(m.contextLength).toBe(200000);
    expect(m.maxCompletionTokens).toBe(64000);
    expect(norm({ context_length: 0, top_provider: null }).contextLength).toBeNull();
  });

  it("de-duplicates by id but keeps priced variants as separate models", () => {
    const { models } = parseUpstreamCatalogue({
      data: [upstreamModel(), upstreamModel(), upstreamModel({ id: "anthropic/claude-sonnet-x:free", pricing: { prompt: "0", completion: "0" } })],
    });
    const out = normalizeCatalogue(models);
    expect(out.map((m) => m.id)).toEqual(["anthropic/claude-sonnet-x", "anthropic/claude-sonnet-x:free"]);
    expect(out[1]!.isFree).toBe(true);
  });

  it("filters to text-in/text-out models and keeps multimodal text models", () => {
    const { models } = parseUpstreamCatalogue({
      data: [
        upstreamModel({ id: "a/text" }),
        upstreamModel({ id: "a/image-gen", architecture: { input_modalities: ["text"], output_modalities: ["image"] } }),
        upstreamModel({ id: "a/legacy", architecture: { modality: "text->text" } }),
        upstreamModel({ id: "a/audio-in-only", architecture: { modality: "audio->text" } }),
      ],
    });
    const ids = filterTextModels(normalizeCatalogue(models)).map((m) => m.id);
    expect(ids).toEqual(["a/text", "a/legacy"]);
  });

  it("strips control characters from descriptions", () => {
    expect(norm({ description: "ok\u0000\u0007 text" }).description).toBe("ok text");
  });
});

describe("upstream validation", () => {
  it("skips malformed entries but keeps valid ones", () => {
    const r = parseUpstreamCatalogue({ data: [upstreamModel(), { nope: true }, { id: 5 }, null] });
    expect(r.models).toHaveLength(1);
    expect(r.skipped).toBe(3);
  });

  it.each([[null], [{}], [{ data: "x" }], [{ data: [] }], [{ data: [{ nope: 1 }] }]])("rejects invalid envelope %j", (body) => {
    expect(() => parseUpstreamCatalogue(body)).toThrow(CatalogueError);
  });
});
