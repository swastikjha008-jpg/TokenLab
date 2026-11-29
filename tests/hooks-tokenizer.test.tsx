// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/constants", async (orig) => ({ ...(await orig<typeof import("../lib/constants")>()), TOKENIZE_DEBOUNCE_MS: 30, TOKENIZER_TIMEOUT_MS: 120 }));

const claude = { id: "anthropic/claude-x", author: "anthropic", tokenizer: "Claude" };
const gpt4o = { id: "openai/gpt-4o", author: "openai", tokenizer: "GPT" };

async function load() {
  vi.resetModules();
  return import("../hooks/use-tokenizer");
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useTokenizer (main-thread fallback, no Worker in jsdom)", () => {
  it("debounces, discards outdated results and ends on the latest prompt", async () => {
    const { useTokenizer } = await load();
    const { result, rerender } = renderHook(({ text }) => useTokenizer(text, claude), { initialProps: { text: "a" } });
    rerender({ text: "ab" });
    rerender({ text: "abc def" });
    await waitFor(() => expect(result.current.indicator).toBe("estimated"));
    expect(result.current.result?.characterCount).toBe(7);
    expect(result.current.error).toBeNull();
  });

  it("returns zero tokens for empty text", async () => {
    const { useTokenizer } = await load();
    const { result } = renderHook(() => useTokenizer("", claude));
    await waitFor(() => expect(result.current.result?.tokenCount).toBe(0));
  });

  it("labels verified vs estimated per model", async () => {
    const { useTokenizer } = await load();
    const { result, rerender } = renderHook(({ m }) => useTokenizer("hello world", m), { initialProps: { m: gpt4o } });
    await waitFor(() => expect(result.current.indicator).toBe("verified"), { timeout: 5000 });
    rerender({ m: claude });
    await waitFor(() => expect(result.current.indicator).toBe("estimated"));
  });

  it("is unavailable without a model and surfaces oversize prompts without losing the previous result", async () => {
    const { useTokenizer } = await load();
    const none = renderHook(() => useTokenizer("x", null));
    await waitFor(() => expect(none.result.current.indicator).toBe("unavailable"));

    const { result, rerender } = renderHook(({ text }) => useTokenizer(text, claude), { initialProps: { text: "small" } });
    await waitFor(() => expect(result.current.result).not.toBeNull());
    rerender({ text: "x".repeat(200_001) });
    await waitFor(() => expect(result.current.indicator).toBe("unavailable"));
    expect(result.current.error).toMatch(/limit/i);
    expect(result.current.result?.characterCount).toBe(5);
  });
});

describe("useTokenizer worker safety net", () => {
  it("kills a hung worker after the timeout and shows a labelled heuristic estimate", async () => {
    const instances: { terminated: boolean }[] = [];
    class HangingWorker {
      onmessage: unknown = null;
      onerror: unknown = null;
      terminated = false;
      constructor() {
        instances.push(this);
      }
      postMessage() {}
      terminate() {
        this.terminated = true;
      }
    }
    vi.stubGlobal("Worker", HangingWorker);
    const { useTokenizer } = await load();
    const { result } = renderHook(() => useTokenizer("some prompt text", gpt4o));
    await waitFor(() => expect(result.current.indicator).toBe("estimated"), { timeout: 3000 });
    expect(result.current.result?.method).toBe("heuristic-estimator");
    expect(result.current.result?.limitations.join(" ")).toMatch(/took too long/);
    expect(instances[0]!.terminated).toBe(true);
  });

  it("uses a real worker response when one arrives in time", async () => {
    class EchoWorker {
      onmessage: ((e: { data: unknown }) => void) | null = null;
      onerror: unknown = null;
      postMessage(req: { requestId: number; model: { id: string } }) {
        setTimeout(() => this.onmessage?.({ data: { requestId: req.requestId, ok: true, result: { modelId: req.model.id, tokenCount: 99, characterCount: 1, wordCount: 1, segments: [], accuracy: "exact", encoding: "o200k_base", method: "x", limitations: [] } } }), 5);
      }
      terminate() {}
    }
    vi.stubGlobal("Worker", EchoWorker);
    const { useTokenizer } = await load();
    const { result } = renderHook(() => useTokenizer("hi", gpt4o));
    await waitFor(() => expect(result.current.indicator).toBe("verified"));
    expect(result.current.result?.tokenCount).toBe(99);
  });
});
