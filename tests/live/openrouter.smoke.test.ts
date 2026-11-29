import { describe, expect, it } from "vitest";
import { D } from "../../lib/decimal";
import { getCatalogue } from "../../lib/server/model-service";

// Real network smoke test. Run with:  LIVE=1 pnpm vitest run tests/live
describe.skipIf(!process.env.LIVE)("OpenRouter live catalogue smoke test", () => {
  it("fetches, validates and normalises the real catalogue", async () => {
    const { models, meta } = await getCatalogue({ textOnly: false });
    expect(models.length).toBeGreaterThan(50);
    expect(meta.skippedModels / (models.length + meta.skippedModels)).toBeLessThan(0.05);
    const priced = models.filter((m) => m.inputPricePerToken !== null);
    expect(priced.length).toBeGreaterThan(0);
    for (const m of priced) {
      expect(new D(m.inputPricePerToken!).mul(1_000_000).eq(new D(m.inputPricePerMillion!))).toBe(true);
    }
    console.log(`live: ${models.length} models, skipped ${meta.skippedModels}, updated ${meta.lastUpdated}`);
    console.log("authors:", [...new Set(models.map((m) => m.author))].length, "tokenizer labels:", [...new Set(models.map((m) => m.tokenizer))]);
  });
});
