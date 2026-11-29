import { describe, expect, it } from "vitest";
import { buildComparisonRows, filterModels, sortRows } from "../lib/engines/comparison-engine";
import { modelFixture } from "./fixtures";

const cheap = modelFixture({ id: "a/cheap", name: "Cheap", author: "a", inputPricePerToken: "0.000001", outputPricePerToken: "0.000002", contextLength: 32000 });
const pricey = modelFixture({ id: "b/pricey", name: "Pricey", author: "b", inputPricePerToken: "0.00001", outputPricePerToken: "0.00003", contextLength: 1000000 });
const free = modelFixture({ id: "c/free:free", name: "Free", author: "c", inputPricePerToken: "0", outputPricePerToken: "0", isFree: true, contextLength: 8000 });
const noPrice = modelFixture({ id: "d/np", name: "NoPrice", author: "d", inputPricePerToken: null, outputPricePerToken: null, inputPricePerMillion: null, outputPricePerMillion: null, isFree: null, contextLength: null });
const all = [cheap, pricey, free, noPrice];

describe("comparison engine", () => {
  it("filters by query, author, free/paid and minimum context", () => {
    expect(filterModels(all, { query: "pric" }).map((m) => m.id)).toEqual(["b/pricey", "d/np"]);
    expect(filterModels(all, { authors: ["A", "b"] }).map((m) => m.id)).toEqual(["a/cheap", "b/pricey"]);
    expect(filterModels(all, { pricing: "free" }).map((m) => m.id)).toEqual(["c/free:free"]);
    expect(filterModels(all, { pricing: "paid" }).map((m) => m.id)).toEqual(["a/cheap", "b/pricey"]); // unknown price is neither
    expect(filterModels(all, { minContextLength: 30000 }).map((m) => m.id)).toEqual(["a/cheap", "b/pricey"]);
  });

  it("uses each model's own token count and marks the cheapest comparable row", () => {
    const rows = buildComparisonRows(
      all,
      {
        "a/cheap": { count: 2000, accuracy: "estimated" },
        "b/pricey": { count: 1000, accuracy: "exact" },
        "c/free:free": { count: 1000, accuracy: "estimated" },
        "d/np": { count: 1000, accuracy: "estimated" },
      },
      { expectedOutputTokens: 100 },
    );
    expect(rows.find((r) => r.model.id === "a/cheap")!.inputTokens).toBe(2000);
    expect(rows.filter((r) => r.isCheapest).map((r) => r.model.id)).toEqual(["c/free:free"]);
    expect(rows.find((r) => r.model.id === "d/np")!.cost.totalCost).toBeNull(); // excluded from ranking
  });

  it("does not highlight a winner when fewer than two rows are comparable", () => {
    const rows = buildComparisonRows([cheap, noPrice], { "a/cheap": { count: 10, accuracy: "exact" }, "d/np": { count: 10, accuracy: "exact" } }, { expectedOutputTokens: 10 });
    expect(rows.some((r) => r.isCheapest)).toBe(false);
  });

  it("returns unavailable cost when no token count exists for a model", () => {
    const rows = buildComparisonRows([cheap], {}, { expectedOutputTokens: 10 });
    expect(rows[0]!.cost.totalCost).toBeNull();
    expect(rows[0]!.inputTokens).toBeNull();
  });

  it("sorts with unavailable values last in both directions", () => {
    const rows = buildComparisonRows(all, Object.fromEntries(all.map((m) => [m.id, { count: 100, accuracy: "estimated" as const }])), { expectedOutputTokens: 10 });
    expect(sortRows(rows, "inputPrice", "asc").map((r) => r.model.id)).toEqual(["c/free:free", "a/cheap", "b/pricey", "d/np"]);
    expect(sortRows(rows, "inputPrice", "desc").map((r) => r.model.id)).toEqual(["b/pricey", "a/cheap", "c/free:free", "d/np"]);
    expect(sortRows(rows, "contextLength", "desc").map((r) => r.model.id)).toEqual(["b/pricey", "a/cheap", "c/free:free", "d/np"]);
    expect(sortRows(rows, "estimatedCost", "asc")[3]!.model.id).toBe("d/np");
    expect(sortRows(rows, "name", "asc")[0]!.model.name).toBe("Cheap");
  });
});
