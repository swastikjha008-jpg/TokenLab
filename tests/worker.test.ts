import { afterEach, describe, expect, it, vi } from "vitest";
import type { TokenizerWorkerResponse } from "../types/token";

async function setup() {
  vi.resetModules();
  const posted: TokenizerWorkerResponse[] = [];
  const scope = { postMessage: (m: TokenizerWorkerResponse) => posted.push(m), onmessage: null as unknown as (e: { data: unknown }) => void };
  vi.stubGlobal("self", scope);
  await import("../lib/tokenizers/tokenizer.worker");
  const send = async (data: unknown) => {
    scope.onmessage({ data });
    await vi.waitFor(() => expect(posted.length).toBeGreaterThan(0));
    return posted[posted.length - 1]!;
  };
  return { send, posted };
}
afterEach(() => vi.unstubAllGlobals());

describe("tokenizer worker protocol", () => {
  const model = { id: "anthropic/claude-x", author: "anthropic", tokenizer: "Claude" };

  it("echoes the requestId and returns a result", async () => {
    const { send } = await setup();
    const res = await send({ requestId: 41, text: "hello world", model });
    expect(res).toMatchObject({ requestId: 41, ok: true });
    if (res.ok) expect(res.result.tokenCount).toBeGreaterThan(0);
  });

  it("reports oversize prompts with a typed code and no prompt content", async () => {
    const { send } = await setup();
    const secret = "TOP-SECRET-" + "x".repeat(200_001);
    const res = await send({ requestId: 7, text: secret, model });
    expect(res).toMatchObject({ requestId: 7, ok: false, code: "PROMPT_TOO_LARGE" });
    expect(JSON.stringify(res)).not.toContain("TOP-SECRET");
  });
});
