import type { PromptAnalysis, PromptSuggestion, RepeatedPhrase } from "../../types/prompt";
import { countCharacters, countWords } from "../utils";

const ANALYSIS_CHAR_LIMIT = 200_000;
const PHRASE_WORDS = 6;
const LONG_PARAGRAPH_WORDS = 250;
const LONG_PARAGRAPH_CHARS = 1500;
const MIN_DUPLICATE_WORDS = 4;

/** Fenced code blocks are excluded: their whitespace and repetition are usually meaningful. */
function splitCode(text: string): { prose: string; codeBlocks: number } {
  let blocks = 0;
  const prose = text.replace(/```[\s\S]*?(```|$)/g, () => {
    blocks++;
    return "\n";
  });
  return { prose, codeBlocks: blocks };
}

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, " ").replace(/\s+/gu, " ").trim();
const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];

function topRepeats(map: Map<string, { display: string; n: number }>, limit = 5): RepeatedPhrase[] {
  return [...map.values()]
    .filter((v) => v.n >= 2)
    .sort((a, b) => b.n - a.n || b.display.length - a.display.length)
    .slice(0, limit)
    .map((v) => ({ phrase: v.display, occurrences: v.n }));
}

function repeatedPhrases(prose: string): RepeatedPhrase[] {
  const w = words(prose);
  if (w.length < PHRASE_WORDS * 2) return [];
  const counts = new Map<string, number>();
  const grams: string[] = [];
  for (let i = 0; i + PHRASE_WORDS <= w.length; i++) {
    const g = w.slice(i, i + PHRASE_WORDS).join(" ");
    grams.push(g);
    counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  // Merge consecutive repeated n-grams into maximal phrases.
  const phrases = new Map<string, { display: string; n: number }>();
  let i = 0;
  while (i < grams.length) {
    const first = counts.get(grams[i]!) ?? 0;
    if (first < 2) {
      i++;
      continue;
    }
    let j = i;
    let n = first;
    while (j + 1 < grams.length && (counts.get(grams[j + 1]!) ?? 0) >= 2) {
      j++;
      n = Math.min(n, counts.get(grams[j]!) ?? n);
    }
    const phrase = w.slice(i, j + PHRASE_WORDS).join(" ");
    const prev = phrases.get(phrase);
    phrases.set(phrase, { display: phrase, n: Math.max(prev?.n ?? 0, n) });
    i = j + 1;
  }
  return topRepeats(phrases);
}

function repeatedSentences(prose: string): RepeatedPhrase[] {
  const map = new Map<string, { display: string; n: number }>();
  for (const raw of prose.split(/(?<=[.!?])\s+|\n+/u)) {
    const key = norm(raw);
    if (key.split(" ").length < MIN_DUPLICATE_WORDS) continue;
    const e = map.get(key);
    if (e) e.n++;
    else map.set(key, { display: raw.trim(), n: 1 });
  }
  return topRepeats(map);
}

function paragraphsOf(text: string): string[] {
  return text.split(/\n\s*\n/u).map((p) => p.trim()).filter(Boolean);
}

function duplicatedParagraphs(paragraphs: string[]): RepeatedPhrase[] {
  const map = new Map<string, { display: string; n: number }>();
  for (const p of paragraphs) {
    const key = norm(p);
    if (key.split(" ").length < MIN_DUPLICATE_WORDS) continue;
    const e = map.get(key);
    if (e) e.n++;
    else map.set(key, { display: p.length > 120 ? `${p.slice(0, 117)}...` : p, n: 1 });
  }
  return topRepeats(map);
}

/**
 * Returns a whitespace-normalised VARIANT of the text (never applied automatically).
 * Compare token counts of original vs variant to get real, calculated savings.
 * Fenced code blocks are preserved byte-for-byte.
 */
export function normalizeWhitespaceVariant(text: string): string {
  const parts = text.split(/(```[\s\S]*?(?:```|$))/g);
  return parts
    .map((part, i) =>
      i % 2 === 1
        ? part
        : part
            // lookbehind keeps this linear on long space runs (a bare /[ \t]+$/ is quadratic)
            .replace(/(?<![ \t])[ \t]+$/gm, "")
            .replace(/(\S)[ \t]{2,}(?=\S)/g, "$1 ")
            .replace(/\n{3,}/g, "\n\n"),
    )
    .join("");
}

export function analyzePrompt(text: string): PromptAnalysis {
  const truncated = text.length > ANALYSIS_CHAR_LIMIT;
  const t = truncated ? text.slice(0, ANALYSIS_CHAR_LIMIT) : text;
  const { prose, codeBlocks } = splitCode(t);

  const paragraphs = paragraphsOf(t);
  const lineCount = t === "" ? 0 : t.split(/\r\n|\r|\n/).length;

  const lines = prose.split(/\r\n|\r|\n/);
  const trailingSpaceLines = lines.filter((l) => l.endsWith(" ") || l.endsWith("\t")).length;
  const runsOfBlankLines = (prose.match(/\n[ \t]*\n[ \t]*\n+/g) ?? []).length;
  const runsOfSpaces = (prose.match(/\S[ ]{3,}\S/g) ?? []).length;
  const variant = normalizeWhitespaceVariant(t);
  const removable = countCharacters(t) - countCharacters(variant);

  const longParagraphs = paragraphs
    .map((p, paragraphIndex) => ({ paragraphIndex, characters: countCharacters(p), words: countWords(p) }))
    .filter((p) => p.words > LONG_PARAGRAPH_WORDS || p.characters > LONG_PARAGRAPH_CHARS);

  const phrases = repeatedPhrases(prose);
  const instructions = repeatedSentences(prose);
  const dupParas = duplicatedParagraphs(paragraphsOf(prose));

  const sentences = prose.split(/(?<=[.!?])\s+/u).filter((s) => s.trim() !== "");
  const wordTotal = countWords(prose);
  const hasHeadings = /^[ \t]{0,3}(#{1,6}[ \t]|[A-Z][A-Za-z ]{2,40}:[ \t]*$)/m.test(prose) || /^[ \t]*<[a-z_]+>/m.test(prose);
  const listLines = lines.filter((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l)).length;

  const observations: string[] = [];
  if (sentences.length > 0 && wordTotal > 0) {
    observations.push(`Average sentence length: ${(wordTotal / sentences.length).toFixed(1)} words.`);
  }
  if (listLines > 0) observations.push(`${listLines} list item line${listLines === 1 ? "" : "s"} detected.`);
  if (codeBlocks > 0) observations.push(`${codeBlocks} fenced code block${codeBlocks === 1 ? "" : "s"} excluded from repetition and whitespace checks.`);
  if (hasHeadings) observations.push("Section headings or tags detected.");

  const suggestions: PromptSuggestion[] = [];
  if (instructions.length > 0 || phrases.length > 0) {
    suggestions.push({
      code: "REPEATED_INSTRUCTIONS",
      message: `Repeated text found (${instructions.length} repeated sentence${instructions.length === 1 ? "" : "s"}, ${phrases.length} repeated phrase${phrases.length === 1 ? "" : "s"}). Consider removing unnecessary repetition.`,
    });
  }
  if (dupParas.length > 0) {
    suggestions.push({ code: "DUPLICATED_PARAGRAPHS", message: `${dupParas.length} duplicated paragraph${dupParas.length === 1 ? "" : "s"} found. Review whether both are needed.` });
  }
  if (removable > 0) {
    suggestions.push({
      code: "EXCESS_WHITESPACE",
      message: `${removable} character${removable === 1 ? "" : "s"} of excess whitespace could be removed (code blocks excluded). Only do this if the formatting is not meaningful.`,
    });
  }
  if (!hasHeadings && paragraphs.length >= 5) {
    suggestions.push({ code: "ADD_SECTION_HEADINGS", message: "Long prompt without section headings; clearer sections may help readability." });
  }
  if (longParagraphs.length > 0) {
    suggestions.push({ code: "LONG_SECTIONS", message: `${longParagraphs.length} unusually long paragraph${longParagraphs.length === 1 ? "" : "s"}; review whether they can be tightened.` });
  }

  return {
    characterCount: countCharacters(text),
    wordCount: countWords(text),
    lineCount,
    paragraphCount: paragraphs.length,
    repeatedPhrases: phrases,
    repeatedInstructions: instructions,
    duplicatedParagraphs: dupParas,
    whitespace: { trailingSpaceLines, runsOfBlankLines, runsOfSpaces, removableCharacters: removable },
    longParagraphs,
    observations,
    suggestions,
    codeBlocksSkipped: codeBlocks,
    truncated,
  };
}
