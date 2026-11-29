import { describe, expect, it } from "vitest";
import { MAX_PROMPT_CHARS } from "../lib/constants";
import { resolveAdapter, tokenizeForModel } from "../lib/tokenizers/registry";
import { PromptTooLargeError } from "../lib/tokenizers/types";
import type { TokenizerModelRef } from "../types/token";

const ref = (id: string, tokenizer: string | null = null): TokenizerModelRef => ({ id, author: id.split("/")[0]!, tokenizer });
const gpt4 = ref("openai/gpt-4", "GPT");
const gpt4o = ref("openai/gpt-4o-mini:free", "GPT");
const gpt5 = ref("openai/gpt-5", "GPT");
const claude = ref("anthropic/claude-sonnet-x", "Claude");
const unknown = ref("newlab/model-1", null);

const bytesOf = (segments: { byteValues: number[] | null }[]) => Uint8Array.from(segments.flatMap((s) => s.byteValues ?? []));

describe("tokenizer registry / mappings", () => {
  it("maps verified OpenAI ids to exact adapters and others to estimates", () => {
    expect(resolveAdapter(gpt4).id).toBe("openai-tiktoken");
    expect(resolveAdapter(gpt4o).id).toBe("openai-tiktoken");
    expect(resolveAdapter(ref("openai/o3-mini")).id).toBe("openai-tiktoken");
    expect(resolveAdapter(ref("openai/gpt-4.1")).id).toBe("openai-tiktoken");
    expect(resolveAdapter(gpt5).id).toBe("compatible-bpe"); // not verified -> never "exact"
    expect(resolveAdapter(ref("openai/gpt-4o-audio-preview")).id).toBe("openai-tiktoken");
    expect(resolveAdapter(ref("someone/gpt-4o-clone", "GPT")).id).toBe("compatible-bpe"); // non-openai author
    expect(resolveAdapter(claude).id).toBe("fallback-estimator");
    expect(resolveAdapter(unknown).id).toBe("fallback-estimator");
  });

  it("uses the right encoding per model (never one encoding labelled exact for all)", async () => {
    expect((await tokenizeForModel(gpt4, "x")).encoding).toBe("cl100k_base");
    expect((await tokenizeForModel(gpt4o, "x")).encoding).toBe("o200k_base");
  });
});

describe("exact tokenizer (js-tiktoken)", () => {
  it("returns zero tokens for empty input", async () => {
    for (const m of [gpt4, gpt5, claude, unknown]) {
      const r = await tokenizeForModel(m, "");
      expect(r.tokenCount).toBe(0);
      expect(r.segments).toEqual([]);
      expect(r.characterCount).toBe(0);
      expect(r.wordCount).toBe(0);
    }
  });

  it("matches known cl100k_base counts and is labelled exact with real token ids", async () => {
    const r = await tokenizeForModel(gpt4, "tiktoken is great!");
    expect(r.tokenCount).toBe(6);
    expect(r.accuracy).toBe("exact");
    expect(r.segments.map((s) => s.tokenId)).toEqual([83, 1609, 5963, 374, 2294, 0]);
    expect(r.segments.map((s) => s.text).join("")).toBe("tiktoken is great!");
    expect(r.limitations.join(" ")).toMatch(/overhead/i);
  });

  it("preserves whitespace, punctuation and line breaks byte-for-byte", async () => {
    const text = "  line1\r\n\tline2\n\n   trailing   \n";
    const r = await tokenizeForModel(gpt4o, text);
    expect(new TextDecoder().decode(bytesOf(r.segments))).toBe(text);
  });

  it.each(["héllo wörld", "日本語のテキスト", "Привет, мир", "😀👍🏽 emoji 🧑‍💻", "مرحبا بالعالم", "a\u0301 combining"])(
    "reconstructs unicode text exactly from token bytes: %s",
    async (text) => {
      for (const m of [gpt4, gpt4o]) {
        const r = await tokenizeForModel(m, text);
        expect(new TextDecoder().decode(bytesOf(r.segments))).toBe(text);
        expect(r.characterCount).toBe([...text].length);
      }
    },
  );

  it("exposes partial UTF-8 tokens via byteValues (lossy text, exact bytes)", async () => {
    const r = await tokenizeForModel(gpt4, "🧑‍💻👍🏽🙂");
    const partial = r.segments.filter((s) => s.text.includes("\uFFFD"));
    expect(partial.length).toBeGreaterThan(0);
    for (const s of partial) expect(s.byteValues!.length).toBeGreaterThan(0);
  });

  it("treats special-token look-alikes as plain text instead of throwing", async () => {
    const r = await tokenizeForModel(gpt4o, "<|endoftext|>");
    expect(r.tokenCount).toBeGreaterThan(1);
  });

  it("assigns cycling colour indexes", async () => {
    const r = await tokenizeForModel(gpt4o, "one two three four five six seven eight nine");
    expect(r.segments.every((s) => s.colorIndex >= 0 && s.colorIndex < 6)).toBe(true);
  });
});

describe("estimated tokenizers", () => {
  it("compatible BPE is labelled estimated and withholds token ids", async () => {
    const r = await tokenizeForModel(gpt5, "Hello there, world!");
    expect(r.accuracy).toBe("estimated");
    expect(r.encoding).toBe("o200k_base");
    expect(r.segments.every((s) => s.tokenId === null)).toBe(true);
  });

  it("heuristic fallback is labelled estimated, never fabricates ids, and is internally consistent", async () => {
    const text = "The quick brown fox jumps over the lazy dog.\n\nSecond paragraph with numbers 12345 and 日本語 😀.";
    for (const m of [claude, unknown]) {
      const r = await tokenizeForModel(m, text);
      expect(r.accuracy).toBe("estimated");
      expect(r.encoding).toBeNull();
      expect(r.tokenCount).toBeGreaterThan(10);
      expect(r.segments).toHaveLength(r.tokenCount);
      expect(r.segments.every((s) => s.tokenId === null && s.byteValues === null)).toBe(true);
      expect(r.segments.map((s) => s.text).join("")).toBe(text);
      expect(r.limitations.join(" ")).toMatch(/estimate/i);
    }
  });

  it("heuristic is deterministic and roughly in range for English prose", async () => {
    const text = "Tokenization splits text into smaller pieces that language models read. ".repeat(20);
    const est = await tokenizeForModel(claude, text);
    const exact = await tokenizeForModel(gpt4o, text);
    expect((await tokenizeForModel(claude, text)).tokenCount).toBe(est.tokenCount);
    const ratio = est.tokenCount / exact.tokenCount;
    expect(ratio).toBeGreaterThan(0.6);
    expect(ratio).toBeLessThan(1.6);
  });
});

describe("limits", () => {
  it("rejects prompts above the size limit with a typed error", async () => {
    await expect(tokenizeForModel(gpt4, "a".repeat(MAX_PROMPT_CHARS + 1))).rejects.toBeInstanceOf(PromptTooLargeError);
  });
});
