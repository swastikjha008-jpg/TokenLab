import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/utils", async (orig) => ({ ...(await orig<typeof import("../lib/utils")>()), sleep: async () => {} }));

import { GET } from "../app/api/models/route";
import { __resetCatalogueStateForTests } from "../lib/server/model-service";
import { catalogueBody, upstreamModel } from "./fixtures";

const url = (qs = "") => new Request(`http://localhost/api/models${qs}`);
const ok = (body = catalogueBody(), date?: string) =>
  new Response(body, { status: 200, headers: { "content-type": "application/json", ...(date ? { date } : {}) } });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  __resetCatalogueStateForTests();
  delete process.env.OPENROUTER_API_KEY;
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.unstubAllGlobals());

describe("GET /api/models", () => {
  it("returns the normalized catalogue with real retrieval time and cache metadata", async () => {
    const date = new Date().toUTCString();
    fetchMock.mockResolvedValue(ok(catalogueBody(), date));
    const res = await GET(url());
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data[0]).toMatchObject({ id: "anthropic/claude-sonnet-x", inputPricePerMillion: "3.00", outputPricePerMillion: "15.00", author: "anthropic", dataSource: "openrouter" });
    expect(body.meta).toMatchObject({ source: "OpenRouter", currency: "USD", totalModels: 1, cacheTTL: 3600, isStale: false });
    expect(body.meta.lastUpdated).toBe(new Date(date).toISOString());
    expect(res.headers.get("cache-control")).toContain("s-maxage");
  });

  it("calls the fixed upstream URL with Next Data Cache settings and without auth by default", async () => {
    fetchMock.mockResolvedValue(ok());
    await GET(url());
    const [calledUrl, init] = fetchMock.mock.calls[0]!;
    expect(calledUrl).toBe("https://openrouter.ai/api/v1/models");
    expect(init.next).toEqual({ revalidate: 3600, tags: ["openrouter-models"] });
    expect(init.headers.Authorization).toBeUndefined();
  });

  it("sends the optional server-side API key only when configured", async () => {
    process.env.OPENROUTER_API_KEY = "sk-test";
    fetchMock.mockResolvedValue(ok());
    const res = await GET(url());
    expect(fetchMock.mock.calls[0]![1].headers.Authorization).toBe("Bearer sk-test");
    expect(JSON.stringify(await res.json())).not.toContain("sk-test");
  });

  it("filters to text models by default and supports textOnly=false", async () => {
    const body = catalogueBody([upstreamModel({ id: "a/text" }), upstreamModel({ id: "a/img", architecture: { input_modalities: ["text"], output_modalities: ["image"] } })]);
    fetchMock.mockImplementation(async () => ok(body));
    expect((await (await GET(url())).json()).data.map((m: { id: string }) => m.id)).toEqual(["a/text"]);
    __resetCatalogueStateForTests();
    expect((await (await GET(url("?textOnly=false"))).json()).data).toHaveLength(2);
  });

  it("rejects unsupported query parameters with 400 and never calls upstream", async () => {
    for (const qs of ["?foo=bar", "?textOnly=maybe", "?url=https://evil.example"]) {
      const res = await GET(url(qs));
      expect(res.status).toBe(400);
      expect((await res.json()).error.code).toBe("INVALID_QUERY");
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 502 for an invalid upstream response without leaking details", async () => {
    fetchMock.mockResolvedValue(ok(JSON.stringify({ unexpected: "SECRET-UPSTREAM-BODY" })));
    const res = await GET(url());
    const text = await res.text();
    expect(res.status).toBe(502);
    expect(JSON.parse(text).error.code).toBe("UPSTREAM_INVALID_RESPONSE");
    expect(text).not.toContain("SECRET");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("returns 502 for non-JSON upstream bodies", async () => {
    fetchMock.mockResolvedValue(new Response("<html>maintenance</html>", { status: 200 }));
    expect((await GET(url())).status).toBe(502);
  });

  it("retries with backoff on 5xx then returns 503 (no stack/body leaked)", async () => {
    fetchMock.mockImplementation(async () => new Response("internal stack trace SECRET", { status: 500 }));
    const res = await GET(url());
    const text = await res.text();
    expect(res.status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(text).not.toContain("SECRET");
    expect(JSON.parse(text).error.code).toBe("CATALOGUE_UNAVAILABLE");
  });

  it("recovers when a retry succeeds", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 503 })).mockResolvedValueOnce(ok());
    expect((await GET(url())).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("handles network errors/timeouts as 503", async () => {
    fetchMock.mockRejectedValue(new DOMException("timeout", "TimeoutError"));
    expect((await GET(url())).status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("respects upstream rate limiting: 429 + Retry-After, no hammering", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 429, headers: { "retry-after": "120" } }));
    const res = await GET(url());
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("120");
    expect((await res.json()).error.code).toBe("UPSTREAM_RATE_LIMITED");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("waits out a short Retry-After once, then succeeds", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "1" } })).mockResolvedValueOnce(ok());
    expect((await GET(url())).status).toBe(200);
  });

  it("treats upstream auth changes (401/403) as a generic outage without retrying", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 401 }));
    const res = await GET(url());
    expect(res.status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("serves the last good catalogue, flagged stale, with the ORIGINAL timestamp when upstream fails", async () => {
    const date = new Date(Date.now() - 10 * 60 * 1000).toUTCString();
    fetchMock.mockResolvedValueOnce(ok(catalogueBody(), date));
    const first = await (await GET(url())).json();
    fetchMock.mockResolvedValue(new Response("", { status: 500 }));
    const res = await GET(url());
    const second = await res.json();
    expect(res.status).toBe(200);
    expect(second.meta.isStale).toBe(true);
    expect(second.meta.lastUpdated).toBe(first.meta.lastUpdated);
    expect(second.data).toEqual(first.data);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("flags data older than TTL + grace as stale even without an upstream error", async () => {
    fetchMock.mockResolvedValue(ok(catalogueBody(), new Date(Date.now() - 2 * 3600 * 1000).toUTCString()));
    expect((await (await GET(url())).json()).meta.isStale).toBe(true);
  });

  it("skips malformed entries and reports how many", async () => {
    fetchMock.mockResolvedValue(ok(JSON.stringify({ data: [upstreamModel(), { broken: true }] })));
    const body = await (await GET(url())).json();
    expect(body.data).toHaveLength(1);
    expect(body.meta.skippedModels).toBe(1);
  });

  it("deduplicates concurrent requests into one upstream call", async () => {
    fetchMock.mockImplementation(() => new Promise((r) => setTimeout(() => r(ok()), 20)));
    await Promise.all([GET(url()), GET(url()), GET(url())]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
