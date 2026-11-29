import { describe, expect, it } from "vitest";
import { HISTORY_STORAGE_KEY, MAX_HISTORY_ENTRIES } from "../lib/constants";
import {
  addEntry,
  clearHistory,
  deleteEntry,
  findModelForHistory,
  loadHistory,
  renameEntry,
  saveHistory,
  searchHistory,
  type StorageLike,
} from "../lib/storage";
import { modelFixture } from "./fixtures";

function memoryStorage(initial: Record<string, string> = {}, failSet?: Error): StorageLike & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      if (failSet) throw failSet;
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

const entry = (over = {}) => ({
  id: "1", title: "T", prompt: "p", modelId: "a/b", expectedOutputTokens: 100,
  createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z", ...over,
});

describe("prompt history storage", () => {
  it("round-trips entries", () => {
    const s = memoryStorage();
    const entries = addEntry([], { prompt: "Hello\nworld", modelId: "a/b", expectedOutputTokens: 500 });
    expect(saveHistory(entries, s)).toEqual({ ok: true });
    const loaded = loadHistory(s);
    expect(loaded.status).toBe("ok");
    expect(loaded.entries).toEqual(entries);
    expect(entries[0]!.title).toBe("Hello");
  });

  it("reports empty storage", () => {
    expect(loadHistory(memoryStorage()).status).toBe("empty");
  });

  it("drops invalid entries individually and keeps valid ones", () => {
    const s = memoryStorage({
      [HISTORY_STORAGE_KEY]: JSON.stringify({ version: 1, entries: [entry(), { id: "x" }, entry({ expectedOutputTokens: -5 }), entry({ id: "2", createdAt: "nope" })] }),
    });
    const r = loadHistory(s);
    expect(r.entries.map((e) => e.id)).toEqual(["1"]);
    expect(r.droppedEntries).toBe(3);
  });

  it("handles corrupt JSON safely and keeps a backup instead of destroying data", () => {
    const s = memoryStorage({ [HISTORY_STORAGE_KEY]: "{not json" });
    const r = loadHistory(s);
    expect(r).toMatchObject({ entries: [], status: "corrupt" });
    expect(s.data[`${HISTORY_STORAGE_KEY}:corrupt`]).toBe("{not json");
    expect(s.data[HISTORY_STORAGE_KEY]).toBeUndefined();
    expect(loadHistory(memoryStorage({ [HISTORY_STORAGE_KEY]: JSON.stringify({ version: 2, entries: [] }) })).status).toBe("corrupt");
  });

  it("reports quota failures without throwing", () => {
    const quota = Object.assign(new Error("full"), { name: "QuotaExceededError" });
    expect(saveHistory([entry()], memoryStorage({}, quota))).toEqual({ ok: false, reason: "quota" });
    expect(saveHistory([entry()], memoryStorage({}, new Error("blocked")))).toEqual({ ok: false, reason: "unavailable" });
  });

  it("reports unavailable storage (no window / blocked)", () => {
    expect(loadHistory().status).toBe("unavailable"); // node: no window
    const blocked: StorageLike = { getItem: () => { throw new Error("denied"); }, setItem: () => {}, removeItem: () => {} };
    expect(loadHistory(blocked).status).toBe("unavailable");
  });

  it("clears all", () => {
    const s = memoryStorage();
    saveHistory([entry()], s);
    expect(clearHistory(s)).toEqual({ ok: true });
    expect(loadHistory(s).status).toBe("empty");
  });

  it("renames, deletes, searches and caps the list", () => {
    let list = addEntry([], { prompt: "alpha prompt", modelId: null, expectedOutputTokens: 1 });
    list = addEntry(list, { prompt: "beta prompt", modelId: null, expectedOutputTokens: 1, title: "Second" });
    const id = list[1]!.id;
    expect(renameEntry(list, id, "  Renamed ").find((e) => e.id === id)!.title).toBe("Renamed");
    expect(renameEntry(list, id, "   ")).toBe(list);
    expect(deleteEntry(list, id)).toHaveLength(1);
    expect(searchHistory(list, "BETA").map((e) => e.title)).toEqual(["Second"]);
    expect(searchHistory(list, "")).toHaveLength(2);
    let big = list;
    for (let i = 0; i < MAX_HISTORY_ENTRIES + 5; i++) big = addEntry(big, { prompt: `p${i}`, modelId: null, expectedOutputTokens: 1 });
    expect(big).toHaveLength(MAX_HISTORY_ENTRIES);
  });

  it("resolves saved model ids against the current catalogue and tolerates removed models", () => {
    const models = [modelFixture({ id: "a/b", canonicalSlug: "a/b-2026" })];
    expect(findModelForHistory({ modelId: "a/b" }, models)?.id).toBe("a/b");
    expect(findModelForHistory({ modelId: "a/b-2026" }, models)?.id).toBe("a/b");
    expect(findModelForHistory({ modelId: "gone/model" }, models)).toBeNull();
    expect(findModelForHistory({ modelId: null }, models)).toBeNull();
  });
});
