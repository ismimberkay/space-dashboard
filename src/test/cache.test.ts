import { describe, expect, it } from "vitest";
import { isFresh, readCache, writeCache, type StorageLike } from "../api/cache";

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe("cache", () => {
  it("reads valid cache", () => {
    const storage = new MemoryStorage();
    writeCache(storage, "x", { a: 1 });
    const value = readCache(storage, "x", (item): item is { a: number } => typeof item === "object" && item !== null && "a" in item);
    expect(value?.data.a).toBe(1);
  });

  it("removes bad cache", () => {
    const storage = new MemoryStorage();
    storage.setItem("x", "{bad");
    expect(readCache(storage, "x", (_item): _item is { a: number } => true)).toBeNull();
    expect(storage.getItem("x")).toBeNull();
  });

  it("checks freshness", () => {
    expect(isFresh(1000, 1000, 1500)).toBe(true);
    expect(isFresh(1000, 1000, 2500)).toBe(false);
  });
});
