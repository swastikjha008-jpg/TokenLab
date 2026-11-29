import { describe, expect, it } from "vitest";
import { analyzePrompt, normalizeWhitespaceVariant } from "../lib/engines/prompt-analysis-engine";
import { estimateTokens } from "../lib/tokenizers/fallback-estimator";
import { encodeBounded, getEncoder } from "../lib/tokenizers/openai-adapter";
import { tokenizeForModel } from "../lib/tokenizers/registry";

const gpt4o = { id: "openai/gpt-4o", author: "openai", tokenizer: "GPT" };
const gpt4 = { id: "openai/gpt-4", author: "openai", tokenizer: "GPT" };

/** Deterministic PRNG so fuzz failures are reproducible. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
const ALPHABET = ["a", "B", "z", "é", "日", "本", "😀", "🧑\u200d💻", "1", "23", "456", " ", "  ", "   ", "\n", "\r\n", "\t", ".", ",", "!", "'s", "'re", "-", "--", "=", "(", ")", "{", "}", "_", "/", "\u00a0"];
function randomText(r: () => number, parts: number): string {
  let out = "";
  for (let i = 0; i < parts; i++) out += ALPHABET[Math.floor(r() * ALPHABET.length)];
  return out;
}

const timed = async <T>(fn: () => T | Promise<T>) => {
  const t = performance.now();
  const value = await fn();
  return { value, ms: performance.now() - t };
};

describe("tokenizer grouping is equivalent to direct encoding (fuzz)", () => {
  it.each(["cl100k_base", "o200k_base"] as const)("%s: grouped path yields identical ids", async (encoding) => {
    const enc = await getEncoder(encoding);
    const r = rng(42);
    for (let i = 0; i < 300; i++) {
      const text = randomText(r, 1 + Math.floor(r() * 60));
      const direct = enc.encode(text, [], []);
      for (const flushEvery of [1, 2, 3, 7]) {
        const grouped = encodeBounded(enc, text, { flushEvery });
        expect(grouped.approximated).toBe(false);
        expect(grouped.ids, JSON.stringify({ text, flushEvery })).toEqual(direct);
      }
    }
  });
});

describe("pathological prompts stay fast and honest", () => {
  it("ordinary text with a normal separator line stays exact", async () => {
    const r = await tokenizeForModel(gpt4o, `Title\n${"=".repeat(100)}\nBody text here.`);
    expect(r.accuracy).toBe("exact");
  });

  it.each([
    ["letters", "a".repeat(60_000)],
    ["spaces", " ".repeat(60_000)],
    ["dashes", "-".repeat(60_000)],
    ["emoji", "😀".repeat(30_000)],
    ["newlines", "\n".repeat(60_000)],
  ])("tokenizes a long run of %s quickly, downgraded to estimated, bytes intact", async (_name, text) => {
    for (const m of [gpt4o, gpt4]) {
      const { value: r, ms } = await timed(() => tokenizeForModel(m, text));
      expect(ms).toBeLessThan(4000);
      expect(r.accuracy).toBe("estimated");
      expect(r.limitations.join(" ")).toMatch(/unusually long runs/);
      expect(r.tokenCount).toBeGreaterThan(0);
      const bytes = Uint8Array.from(r.segments.flatMap((s) => s.byteValues ?? []));
      expect(new TextDecoder().decode(bytes)).toBe(text);
    }
  });

  it("max-size prose is fast and still exact", async () => {
    const text = "The quick brown fox jumps over the lazy dog. ".repeat(4400); // ~198k chars
    const { value: r, ms } = await timed(() => tokenizeForModel(gpt4o, text));
    expect(r.accuracy).toBe("exact");
    expect(ms).toBeLessThan(6000);
  });

  it("worst case for the chunked path (many pieces just under the limit) is bounded", async () => {
    const text = `${"a".repeat(127)} `.repeat(1500); // ~192k chars, every piece 127 bytes (just under the chunk-free budget edge)
    const { ms } = await timed(() => tokenizeForModel(gpt4o, text));
    expect(ms).toBeLessThan(8000);
  });

  it("heuristic estimator is linear on whitespace and repeated characters", async () => {
    for (const text of [" ".repeat(400_000), "a".repeat(400_000), "\n".repeat(400_000), "😀".repeat(100_000)]) {
      const { value: r, ms } = await timed(() => estimateTokens(text, gpt4o));
      expect(ms).toBeLessThan(1500);
      expect(r.segments).toHaveLength(r.tokenCount);
    }
  });
});

describe("prompt analysis is linear on adversarial input (<= 200k chars)", () => {
  const N = 200_000;
  const r = rng(7);
  const cases: [string, string][] = [
    ["letter + spaces + letter", `a${" ".repeat(N)}b`],
    ["newlines", "\n".repeat(N)],
    ["spaces only", " ".repeat(N)],
    ["tabs and newlines", "\t\n".repeat(N / 2)],
    ["space-newline pairs", " \n".repeat(N / 2)],
    ["CRLF blank lines", "a\r\n\r\n\r\n".repeat(N / 8)],
    ["one huge word", "x".repeat(N)],
    ["repeated sentence", "Always answer in JSON please now. ".repeat(N / 34)],
    ["repeated short words", "ab ".repeat(N / 3)],
    ["backtick storm", "`".repeat(N)],
    ["unclosed fence", "```\n" + "code line\n".repeat(N / 10)],
    ["hash storm", "#".repeat(N)],
    ["colon headings", "Abc:\n".repeat(N / 5)],
    ["random mix", randomText(r, N / 3).slice(0, N)],
  ];
  it.each(cases)("%s", async (_name, text) => {
    const { value: a, ms } = await timed(() => analyzePrompt(text));
    expect(ms).toBeLessThan(2500);
    expect(a.characterCount).toBeGreaterThan(0);
    const { ms: ms2 } = await timed(() => normalizeWhitespaceVariant(text));
    expect(ms2).toBeLessThan(2500);
  });

  it("whitespace variant semantics are unchanged by the linear rewrite", () => {
    expect(normalizeWhitespaceVariant("a   \nb\t \n\n\n\nc  d")).toBe("a\nb\n\nc d");
    expect(normalizeWhitespaceVariant("x    ")).toBe("x");
  });
});
