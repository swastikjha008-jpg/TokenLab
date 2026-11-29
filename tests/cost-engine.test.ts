import { describe, expect, it } from "vitest";
import { estimateCost } from "../lib/engines/cost-engine";
import { formatUsd } from "../lib/formatters";

const pricing = { inputPricePerToken: "0.000003", outputPricePerToken: "0.000015", requestPrice: null };

describe("cost engine", () => {
  it("matches the spec calculation case exactly (10k in, 2k out, $3/$15 per M)", () => {
    const c = estimateCost({ inputTokens: 10000, expectedOutputTokens: 2000, pricing });
    expect(c.inputCost).toBe("0.03");
    expect(c.outputCost).toBe("0.03");
    expect(c.totalCost).toBe("0.06");
    expect(c.estimated).toBe(true);
    expect(c.currency).toBe("USD");
  });

  it("has no binary floating point error (0.1 + 0.2 style)", () => {
    const c = estimateCost({ inputTokens: 1, expectedOutputTokens: 2, pricing: { inputPricePerToken: "0.1", outputPricePerToken: "0.1", requestPrice: null } });
    expect(c.totalCost).toBe("0.3");
  });

  it("multiplies by request count and includes per-request fees", () => {
    const c = estimateCost({
      inputTokens: 10000,
      expectedOutputTokens: 2000,
      requestCount: 10,
      pricing: { ...pricing, requestPrice: "0.001" },
    });
    expect(c.requestFee).toBe("0.01");
    expect(c.totalCost).toBe("0.61");
    expect(c.requestCount).toBe(10);
  });

  it("represents very small costs without exponent notation or rounding", () => {
    const c = estimateCost({ inputTokens: 1, expectedOutputTokens: 0, pricing: { inputPricePerToken: "0.00000015", outputPricePerToken: "0.0000006", requestPrice: null } });
    expect(c.totalCost).toBe("0.00000015");
    expect(formatUsd(c.totalCost)).toBe("$0.00000015");
  });

  it("supports free models (zero total) distinct from unavailable pricing (null)", () => {
    const free = estimateCost({ inputTokens: 500, expectedOutputTokens: 500, pricing: { inputPricePerToken: "0", outputPricePerToken: "0", requestPrice: null } });
    expect(free.totalCost).toBe("0");
    const na = estimateCost({ inputTokens: 500, expectedOutputTokens: 500, pricing: { inputPricePerToken: null, outputPricePerToken: "0.000001", requestPrice: null } });
    expect(na.totalCost).toBeNull();
    expect(na.inputCost).toBeNull();
    expect(na.limitations[0]).toMatch(/unavailable/i);
    expect(formatUsd(na.totalCost)).toBe("N/A");
  });

  it("flags estimated input counts", () => {
    const c = estimateCost({ inputTokens: 10, expectedOutputTokens: 10, pricing, inputTokenAccuracy: "estimated" });
    expect(c.limitations[0]).toMatch(/estimate/i);
  });

  it("rejects invalid numeric inputs", () => {
    for (const bad of [-1, 1.5, NaN, Infinity]) {
      expect(() => estimateCost({ inputTokens: bad, expectedOutputTokens: 1, pricing })).toThrow(RangeError);
      expect(() => estimateCost({ inputTokens: 1, expectedOutputTokens: bad, pricing })).toThrow(RangeError);
    }
    for (const bad of [0, -2, 1.2, NaN]) {
      expect(() => estimateCost({ inputTokens: 1, expectedOutputTokens: 1, requestCount: bad, pricing })).toThrow(RangeError);
    }
  });

  it("treats malformed price strings as unavailable", () => {
    const c = estimateCost({ inputTokens: 1, expectedOutputTokens: 1, pricing: { inputPricePerToken: "-1", outputPricePerToken: "x", requestPrice: null } });
    expect(c.totalCost).toBeNull();
  });
});
