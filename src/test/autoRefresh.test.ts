import { describe, expect, it } from "vitest";
import { canAutoRefresh, minAutoRefreshDelayMs, nextAutoRefreshDelay } from "../utils/autoRefresh";

const now = Date.parse("2026-12-17T12:00:00Z");

describe("nextAutoRefreshDelay", () => {
  it("waits the full interval after the last run", () => {
    expect(nextAutoRefreshDelay({ now, lastRunAt: now, intervalMs: 1_800_000 })).toBe(1_800_000);
  });

  it("returns only the remaining interval after time has passed", () => {
    expect(nextAutoRefreshDelay({ now, lastRunAt: now - 600_000, intervalMs: 1_800_000 })).toBe(1_200_000);
  });

  it("waits until a future retryAt even when the interval elapsed", () => {
    const retryAt = now + 3_600_000;
    expect(nextAutoRefreshDelay({ now, lastRunAt: now - 1_800_000, intervalMs: 1_800_000, retryAt })).toBe(3_600_000);
  });

  it("ignores a retryAt that already passed", () => {
    expect(nextAutoRefreshDelay({ now, lastRunAt: now - 1_800_000, intervalMs: 1_800_000, retryAt: now - 5_000 })).toBe(minAutoRefreshDelayMs);
  });

  it("never returns a delay shorter than the minimum", () => {
    expect(nextAutoRefreshDelay({ now, lastRunAt: now, intervalMs: 500, retryAt: now - 1 })).toBe(minAutoRefreshDelayMs);
  });
});

describe("canAutoRefresh", () => {
  it("allows refreshes only while the tab is visible", () => {
    expect(canAutoRefresh({ visibility: "visible", now })).toBe(true);
    expect(canAutoRefresh({ visibility: "hidden", now })).toBe(false);
  });

  it("blocks refreshes until retryAt has passed", () => {
    expect(canAutoRefresh({ visibility: "visible", now, retryAt: now + 1_000 })).toBe(false);
    expect(canAutoRefresh({ visibility: "visible", now, retryAt: now })).toBe(true);
  });
});
