// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { modelFixture } from "./fixtures";

const okBody = (isStale = false) => ({
  success: true,
  data: [modelFixture()],
  meta: { source: "OpenRouter", currency: "USD", totalModels: 1, lastUpdated: new Date().toISOString(), cacheTTL: 3600, isStale, skippedModels: 0 },
});
const jsonRes = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const errBody = { success: false, error: { code: "CATALOGUE_UNAVAILABLE", message: "The model catalogue is temporarily unavailable." } };

let fetchMock: ReturnType<typeof vi.fn>;
async function load() {
  vi.resetModules(); // module-level store: fresh per test
  return import("../hooks/use-models");
}
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("useModels", () => {
  it("shares one catalogue and dedupes concurrent requests across components", async () => {
    fetchMock.mockImplementation(async () => jsonRes(okBody()));
    const { useModels } = await load();
    const a = renderHook(() => useModels());
    const b = renderHook(() => useModels());
    expect(a.result.current.status).toBe("loading");
    await waitFor(() => expect(a.result.current.status).toBe("ready"));
    expect(b.result.current.models).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("shows unavailable (never demo data) when there is no cache, then recovers on retry", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline")).mockImplementation(async () => jsonRes(okBody()));
    const { useModels } = await load();
    const { result } = renderHook(() => useModels());
    await waitFor(() => expect(result.current.status).toBe("unavailable"));
    expect(result.current.models).toEqual([]);
    expect(result.current.error).toBeTruthy();
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.status).toBe("ready");
    expect(result.current.error).toBeNull();
  });

  it("keeps the last good catalogue and marks it stale when a refresh fails", async () => {
    fetchMock.mockImplementationOnce(async () => jsonRes(okBody())).mockImplementation(async () => jsonRes(errBody, 503));
    const { useModels } = await load();
    const { result } = renderHook(() => useModels());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.status).toBe("stale");
    expect(result.current.models).toHaveLength(1);
    expect(result.current.error).toBe("The model catalogue is temporarily unavailable.");
  });

  it("reflects server-side isStale", async () => {
    fetchMock.mockImplementation(async () => jsonRes(okBody(true)));
    const { useModels } = await load();
    const { result } = renderHook(() => useModels());
    await waitFor(() => expect(result.current.status).toBe("stale"));
  });

  it("refreshes on window focus only when the data is stale", async () => {
    fetchMock.mockImplementation(async () => jsonRes(okBody(false)));
    const { useModels } = await load();
    const { result } = renderHook(() => useModels());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    window.dispatchEvent(new Event("focus"));
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchMock).toHaveBeenCalledTimes(1); // fresh: no refetch

    fetchMock.mockImplementation(async () => jsonRes(okBody(true)));
    await act(async () => {
      await result.current.refresh();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    window.dispatchEvent(new Event("focus")); // server said stale: refetch
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
  });

  it("does not refetch when only unrelated state changes (no per-keystroke calls)", async () => {
    fetchMock.mockImplementation(async () => jsonRes(okBody()));
    const { useModels } = await load();
    const { result, rerender } = renderHook(() => useModels());
    await waitFor(() => expect(result.current.status).toBe("ready"));
    for (let i = 0; i < 20; i++) rerender();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
