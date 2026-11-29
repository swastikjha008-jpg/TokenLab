import type { Tiktoken } from "js-tiktoken/lite";
import type { TokenSegment, TokenizationResult, TokenizerModelRef } from "../../types/token";
import { TOKEN_COLOR_COUNT } from "../constants";
import { countCharacters, countWords } from "../utils";
import { REQUEST_OVERHEAD_NOTE, type TokenizerAdapter } from "./types";

export type TiktokenEncoding = "o200k_base" | "cl100k_base";

const encoders = new Map<TiktokenEncoding, Promise<Tiktoken>>();

/** Lazily loads ranks and caches the initialised encoder (never loaded at app start). */
export function getEncoder(encoding: TiktokenEncoding): Promise<Tiktoken> {
  let p = encoders.get(encoding);
  if (!p) {
    p = (async () => {
      const { Tiktoken: Ctor } = await import("js-tiktoken/lite");
      const ranks =
        encoding === "o200k_base"
          ? (await import("js-tiktoken/ranks/o200k_base")).default
          : (await import("js-tiktoken/ranks/cl100k_base")).default;
      return new Ctor(ranks);
    })();
    // Do not cache a failed load: allow a retry later.
    p.catch(() => encoders.delete(encoding));
    encoders.set(encoding, p);
  }
  return p;
}

const decoder = new TextDecoder("utf-8", { fatal: false });

/** Raw bytes of one token. Falls back to a lossy re-encode if internals are unavailable. */
function tokenBytes(enc: Tiktoken, id: number): Uint8Array {
  const map = (enc as unknown as { textMap?: Map<number, Uint8Array> }).textMap;
  const hit = map?.get(id);
  return hit ?? new TextEncoder().encode(enc.decode([id]));
}

/**
 * js-tiktoken's BPE cost is quadratic in the UTF-8 byte length of a single regex "piece"
 * (measured: 5,000 identical letters ~ 3.7 s, 20,000 ~ 37 s). Real text has tiny pieces, so we
 * estimate total cost as the sum of squared byte lengths of the longer pieces. Within budget
 * (~3 s worst case) we call the library directly and the result stays exact. Over budget, pieces
 * larger than CHUNK_BYTES are encoded in code-point-aligned chunks (no merges across chunk edges),
 * which bounds the worst case, and the result is downgraded to "estimated".
 */
export const MAX_EXACT_COST = 20_000_000;
export const CHUNK_BYTES = 32;
/** UTF-16 length up to which a piece cannot exceed CHUNK_BYTES bytes (10 x 3-byte chars = 30). */
const SMALL_PIECE_UNITS = 10;

const utf8 = new TextEncoder();

function* chunkByBytes(s: string, maxBytes: number): Generator<string> {
  let buf: string[] = [];
  let bytes = 0;
  for (const ch of s) {
    const n = ch.codePointAt(0)! < 0x80 ? 1 : ch.codePointAt(0)! < 0x800 ? 2 : ch.codePointAt(0)! < 0x10000 ? 3 : 4;
    if (bytes + n > maxBytes && buf.length > 0) {
      yield buf.join("");
      buf = [];
      bytes = 0;
    }
    buf.push(ch);
    bytes += n;
  }
  if (buf.length > 0) yield buf.join("");
}

/** `\s+(?!\S)` is the only lookahead in the cl100k/o200k patterns, so only this boundary is context dependent. */
function isSafeBoundary(prev: string, next: string): boolean {
  const prevEndsWs = /\s$/u.test(prev);
  const nextStartsWs = /^\s/u.test(next);
  return !prevEndsWs || nextStartsWs;
}

/**
 * Same ids as `enc.encode(text)` while within budget. `flushEvery` forces the grouped code path
 * at lookahead-safe boundaries only (tests use it to prove grouped == direct encoding).
 */
export function encodeBounded(
  enc: Tiktoken,
  text: string,
  opts: { maxCost?: number; chunkBytes?: number; flushEvery?: number } = {},
): { ids: number[]; approximated: boolean } {
  const maxCost = opts.maxCost ?? MAX_EXACT_COST;
  const chunkBytes = opts.chunkBytes ?? CHUNK_BYTES;
  const patStr = (enc as unknown as { patStr?: string }).patStr;
  if (typeof patStr !== "string") return { ids: enc.encode(text, [], []), approximated: false };

  const pieces: string[] = [];
  let cost = 0;
  for (const m of text.matchAll(new RegExp(patStr, "ug"))) {
    const piece = m[0];
    if (piece === "") continue;
    pieces.push(piece);
    if (piece.length > SMALL_PIECE_UNITS) {
      const b = utf8.encode(piece).length;
      cost += b * b;
    }
  }
  const overBudget = cost > maxCost;
  if (!overBudget && opts.flushEvery === undefined) return { ids: enc.encode(text, [], []), approximated: false };

  const ids: number[] = [];
  const push = (part: string) => {
    for (const id of enc.encode(part, [], [])) ids.push(id);
  };
  let buf = "";
  let inBuf = 0;
  const flush = () => {
    if (buf !== "") push(buf);
    buf = "";
    inBuf = 0;
  };
  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i]!;
    if (overBudget && piece.length > SMALL_PIECE_UNITS && utf8.encode(piece).length > chunkBytes) {
      flush();
      for (const chunk of chunkByBytes(piece, chunkBytes)) push(chunk);
      continue;
    }
    buf += piece;
    inBuf++;
    const next = pieces[i + 1];
    if (opts.flushEvery !== undefined && inBuf >= opts.flushEvery && next !== undefined && isSafeBoundary(piece, next)) {
      flush();
    }
  }
  flush();
  return { ids, approximated: overBudget };
}

export async function encodeToSegments(
  encoding: TiktokenEncoding,
  text: string,
  includeTokenIds: boolean,
): Promise<{ segments: TokenSegment[]; count: number; approximated: boolean }> {
  const enc = await getEncoder(encoding);
  // Plain text: special-token look-alikes such as "<|endoftext|>" are tokenised as ordinary text.
  const { ids, approximated } = encodeBounded(enc, text);
  const segments = ids.map<TokenSegment>((id, index) => {
    const bytes = tokenBytes(enc, id);
    return {
      index,
      tokenId: includeTokenIds ? id : null,
      text: decoder.decode(bytes),
      byteValues: Array.from(bytes),
      colorIndex: index % TOKEN_COLOR_COUNT,
    };
  });
  return { segments, count: ids.length, approximated };
}

export const LONG_RUN_NOTE =
  "The prompt contains unusually long runs of the same kind of character; those parts are tokenised in chunks, so the count is approximate.";

/**
 * Verified model-id -> encoding mappings (OpenAI published encodings).
 * Only ids listed here are labelled "exact". Newer ids (e.g. gpt-5.x, gpt-oss) are
 * intentionally NOT listed until their encoding is verified.
 */
const VERIFIED: { test: RegExp; encoding: TiktokenEncoding }[] = [
  { test: /^(gpt-4o|gpt-4\.1|o1|o3|o4)(-|$)/, encoding: "o200k_base" },
  { test: /^(gpt-4|gpt-3\.5-turbo)(-|$)/, encoding: "cl100k_base" },
];

/** "openai/gpt-4o-mini:free" -> "gpt-4o-mini" (variant suffix and dated snapshots handled by the regexes). */
function openAiLocalName(model: TokenizerModelRef): string | null {
  if (model.author !== "openai") return null;
  const local = model.id.slice("openai/".length);
  return local.split(":")[0]!.toLowerCase();
}

export function verifiedEncodingFor(model: TokenizerModelRef): TiktokenEncoding | null {
  const local = openAiLocalName(model);
  if (!local) return null;
  return VERIFIED.find((v) => v.test.test(local))?.encoding ?? null;
}

export const openAiAdapter: TokenizerAdapter = {
  id: "openai-tiktoken",
  supportedModels: ["openai/gpt-4o*", "openai/gpt-4.1*", "openai/o1*", "openai/o3*", "openai/o4*", "openai/gpt-4*", "openai/gpt-3.5-turbo*"],
  supports: (m) => verifiedEncodingFor(m) !== null,
  accuracy: "exact",
  encoding: null,
  async tokenize(text, model): Promise<TokenizationResult> {
    const encoding = verifiedEncodingFor(model);
    if (!encoding) throw new Error("No verified encoding for model");
    const { segments, count, approximated } = await encodeToSegments(encoding, text, true);
    return {
      modelId: model.id,
      tokenCount: count,
      characterCount: countCharacters(text),
      wordCount: countWords(text),
      segments,
      accuracy: approximated ? "estimated" : "exact",
      encoding,
      method: approximated ? "js-tiktoken (chunked)" : "js-tiktoken",
      limitations: approximated ? [LONG_RUN_NOTE, REQUEST_OVERHEAD_NOTE] : [REQUEST_OVERHEAD_NOTE],
    };
  },
};
