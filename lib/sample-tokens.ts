/**
 * Illustrative text segmentation for the *static marketing sections* of the landing page only.
 * The playground uses the real tokenizer layer (lib/tokenizers) instead. Nothing here is a model
 * tokenizer, and the landing page labels its sample visuals accordingly.
 */
export interface SampleSegment {
  index: number;
  text: string;
}

const WORD = "[\\p{L}\\p{M}\\p{N}_]";
const PIECE = new RegExp(` ?${WORD}+| ?[^\\s\\p{L}\\p{M}\\p{N}_]{1,3}|\\n+|[ \\t]+`, "gu");
const WORD_ONLY = new RegExp(`^${WORD}+$`, "u");

function chunkWord(core: string): string[] {
  const chars = Array.from(core);
  if (chars.length <= 7) return [core];
  const count = Math.ceil(chars.length / 5);
  const per = Math.ceil(chars.length / count);
  const out: string[] = [];
  for (let i = 0; i < chars.length; i += per) out.push(chars.slice(i, i + per).join(""));
  return out;
}

export function sampleSegments(text: string): SampleSegment[] {
  const segments: SampleSegment[] = [];
  for (const match of text.matchAll(PIECE)) {
    const piece = match[0];
    const lead = piece.startsWith(" ") && piece.trim().length > 0 ? " " : "";
    const core = lead ? piece.slice(1) : piece;
    const parts = WORD_ONLY.test(core) ? chunkWord(core) : [core];
    parts.forEach((part, i) => {
      segments.push({ index: segments.length, text: i === 0 ? lead + part : part });
    });
  }
  return segments;
}
