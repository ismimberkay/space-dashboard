import { describe, expect, it } from "vitest";
import { readInitialValue } from "../hooks/useLocalStorage";

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
  clear(): void { this.values.clear(); }
}

describe("local storage value loading", () => {
  it("loads valid values", () => {
    const storage = new MemoryStorage();
    storage.setItem("test", JSON.stringify(true));
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    expect(readInitialValue("test", false, (value): value is boolean => typeof value === "boolean")).toBe(true);
  });

  it("falls back and removes invalid values", () => {
    const storage = new MemoryStorage();
    storage.setItem("test", JSON.stringify("not-a-boolean"));
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    expect(readInitialValue("test", false, (value): value is boolean => typeof value === "boolean")).toBe(false);
    expect(storage.getItem("test")).toBeNull();
  });

  it("loads each dynamic key independently", () => {
    const storage = new MemoryStorage();
    storage.setItem("first", JSON.stringify("one"));
    storage.setItem("second", JSON.stringify("two"));
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    expect(readInitialValue("first", "", (value): value is string => typeof value === "string")).toBe("one");
    expect(readInitialValue("second", "", (value): value is string => typeof value === "string")).toBe("two");
  });
});
