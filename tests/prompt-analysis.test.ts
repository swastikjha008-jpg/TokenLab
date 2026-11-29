import { describe, expect, it } from "vitest";
import { analyzePrompt, normalizeWhitespaceVariant } from "../lib/engines/prompt-analysis-engine";

describe("prompt analysis", () => {
  it("handles empty input", () => {
    const a = analyzePrompt("");
    expect(a).toMatchObject({ characterCount: 0, wordCount: 0, lineCount: 0, paragraphCount: 0 });
    expect(a.suggestions).toEqual([]);
  });

  it("counts characters (code points), words, lines and paragraphs", () => {
    const a = analyzePrompt("Hello 😀 world\nsecond line\n\nNew paragraph here");
    expect(a.characterCount).toBe(["Hello 😀 world\nsecond line\n\nNew paragraph here"].join("").length - 1); // emoji = 1 code point
    expect(a.wordCount).toBe(8);
    expect(a.lineCount).toBe(4);
    expect(a.paragraphCount).toBe(2);
  });

  it("detects repeated instructions and phrases", () => {
    const text = "Always answer in JSON with no extra commentary. Summarise the document below. Always answer in JSON with no extra commentary.";
    const a = analyzePrompt(text);
    expect(a.repeatedInstructions[0]).toMatchObject({ occurrences: 2 });
    expect(a.repeatedInstructions[0]!.phrase.toLowerCase()).toContain("always answer in json");
    expect(a.repeatedPhrases[0]!.phrase).toContain("always answer in json with no extra commentary");
    expect(a.suggestions.map((s) => s.code)).toContain("REPEATED_INSTRUCTIONS");
  });

  it("detects duplicated paragraphs", () => {
    const p = "You are a careful assistant who double checks every answer.";
    const a = analyzePrompt(`${p}\n\nSomething different in the middle of the prompt.\n\n${p}`);
    expect(a.duplicatedParagraphs[0]).toMatchObject({ occurrences: 2 });
    expect(a.suggestions.map((s) => s.code)).toContain("DUPLICATED_PARAGRAPHS");
  });

  it("reports exact removable whitespace and skips fenced code", () => {
    const code = "```py\nx  =  1   \n\n\n\ny = 2\n```";
    const text = `Intro line   \n\n\n\nBody    text here\n${code}`;
    const a = analyzePrompt(text);
    expect(a.whitespace.trailingSpaceLines).toBe(1);
    expect(a.whitespace.runsOfBlankLines).toBe(1);
    expect(a.codeBlocksSkipped).toBe(1);
    const variant = normalizeWhitespaceVariant(text);
    expect(variant).toContain(code); // code preserved byte-for-byte
    expect(variant).toBe(`Intro line\n\nBody text here\n${code}`);
    expect(a.whitespace.removableCharacters).toBe([...text].length - [...variant].length);
  });

  it("does not flag repetition inside code blocks", () => {
    const line = "return the same value again and again here please";
    const a = analyzePrompt("```\n" + `${line}\n${line}\n` + "```\nShort prose.");
    expect(a.repeatedInstructions).toEqual([]);
    expect(a.repeatedPhrases).toEqual([]);
  });

  it("flags unusually long paragraphs", () => {
    const a = analyzePrompt("word ".repeat(300));
    expect(a.longParagraphs).toHaveLength(1);
    expect(a.suggestions.map((s) => s.code)).toContain("LONG_SECTIONS");
  });

  it("is deterministic and never reports token savings", () => {
    const t = "Repeat this exact sentence please now. Repeat this exact sentence please now.";
    expect(analyzePrompt(t)).toEqual(analyzePrompt(t));
    expect(JSON.stringify(analyzePrompt(t))).not.toMatch(/saving|%/i);
  });
});
