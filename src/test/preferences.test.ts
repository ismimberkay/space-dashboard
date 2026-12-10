import { describe, expect, it } from "vitest";
import { cycleThemePreference, isBooleanPreference, isStringPreference, isThemePreference, purgeLegacyApiKey } from "../context/preferences";

class MemoryStorage {
  private data = new Map<string, string>();
  getItem(key: string): string | null { return this.data.get(key) ?? null; }
  setItem(key: string, value: string): void { this.data.set(key, value); }
  removeItem(key: string): void { this.data.delete(key); }
}

describe("legacy API key cleanup", () => {
  it("removes a persisted API key from long-lived storage", () => {
    const storage = new MemoryStorage();
    storage.setItem("space-dashboard.deepseekApiKey", JSON.stringify("sk-old"));
    storage.setItem("space-dashboard.theme", JSON.stringify("dark"));

    purgeLegacyApiKey(storage);

    expect(storage.getItem("space-dashboard.deepseekApiKey")).toBeNull();
    expect(storage.getItem("space-dashboard.theme")).toBe(JSON.stringify("dark"));
  });

  it("does not throw when storage is unavailable", () => {
    const broken = { removeItem: () => { throw new Error("blocked"); } };
    expect(() => purgeLegacyApiKey(broken)).not.toThrow();
  });
});

describe("preference validation", () => {
  it("accepts only supported theme preferences", () => {
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("auto")).toBe(false);
  });

  it("validates boolean and string preferences without coercion", () => {
    expect(isBooleanPreference(false)).toBe(true);
    expect(isBooleanPreference("false")).toBe(false);
    expect(isStringPreference("sk-test")).toBe(true);
    expect(isStringPreference(null)).toBe(false);
  });
});

describe("theme preference cycle", () => {
  it("cycles system to dark to light to system", () => {
    expect(cycleThemePreference("system")).toBe("dark");
    expect(cycleThemePreference("dark")).toBe("light");
    expect(cycleThemePreference("light")).toBe("system");
  });
});
