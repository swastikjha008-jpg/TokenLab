import { describe, expect, it } from "vitest";
import { analyzeContext } from "../lib/engines/context-engine";

const run = (input: number, out: number, ctx: number | null = 1000, max: number | null = null) =>
  analyzeContext({ inputTokens: input, expectedOutputTokens: out, contextLength: ctx, maxCompletionTokens: max });

describe("context engine", () => {
  it("computes reserved, utilization and remaining", () => {
    const a = run(600, 100);
    expect(a.reservedContext).toBe(700);
    expect(a.utilizationPercent).toBe(70);
    expect(a.remainingContext).toBe(300);
  });

  it.each([
    [699, "normal"],
    [700, "warning"],
    [899, "warning"],
    [900, "critical"],
    [1000, "critical"], // exactly full still fits
    [1001, "exceeded"],
  ])("status at %i/1000 tokens is %s", (used, status) => {
    expect(run(used, 0).status).toBe(status);
  });

  it("clamps progress but lets utilization exceed 100, never negative remaining", () => {
    const a = run(1500, 500);
    expect(a.utilizationPercent).toBe(200);
    expect(a.progressPercent).toBe(100);
    expect(a.remainingContext).toBe(0);
    expect(a.warnings[0]!.code).toBe("EXCEEDS_CONTEXT");
  });

  it("handles missing / zero context without dividing by zero", () => {
    for (const ctx of [null, 0]) {
      const a = run(10, 10, ctx);
      expect(a.status).toBe("unknown");
      expect(a.utilizationPercent).toBeNull();
      expect(a.remainingContext).toBeNull();
      expect(a.progressPercent).toBe(0);
    }
  });

  it("warns separately when expected output exceeds max completion tokens", () => {
    const a = run(10, 5000, 1_000_000, 4096);
    expect(a.status).toBe("normal");
    expect(a.warnings.map((w) => w.code)).toContain("OUTPUT_EXCEEDS_MAX_COMPLETION");
  });

  it("rejects invalid token inputs", () => {
    expect(() => run(-1, 0)).toThrow(RangeError);
    expect(() => run(1, 1.5)).toThrow(RangeError);
  });
});
