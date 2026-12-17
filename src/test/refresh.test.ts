import { describe, expect, it } from "vitest";
import { canRefreshAll, sourceRefreshState } from "../utils/refresh";

const now = Date.parse("2026-12-17T20:00:00Z");

describe("sourceRefreshState", () => {
  it("reports missing when there is no fetchedAt", () => {
    expect(sourceRefreshState({ fetchedAt: null, ttlMs: 1_800_000, stale: false, now })).toEqual({
      status: "missing",
      retryActive: false,
      freshWindowRemainingMs: 0,
      minutesUntilRecommended: 0
    });
  });

  it("reports fresh with remaining minutes while inside ttl, without locking manual refresh", () => {
    const state = sourceRefreshState({ fetchedAt: now - 5 * 60_000, ttlMs: 30 * 60_000, stale: false, now });
    expect(state.status).toBe("fresh");
    expect(state.retryActive).toBe(false);
    expect(state.minutesUntilRecommended).toBe(25);
  });

  it("reports stale when stale flag is true or ttl expired", () => {
    expect(sourceRefreshState({ fetchedAt: now - 40 * 60_000, ttlMs: 30 * 60_000, stale: false, now }).status).toBe("stale");
    expect(sourceRefreshState({ fetchedAt: now - 60_000, ttlMs: 30 * 60_000, stale: true, now }).status).toBe("stale");
  });

  it("flags retryActive when retryAt is in the future", () => {
    const state = sourceRefreshState({ fetchedAt: now - 60_000, ttlMs: 30 * 60_000, stale: true, retryAt: now + 30_000, now });
    expect(state.retryActive).toBe(true);
  });
});

describe("canRefreshAll", () => {
  it("returns true when at least one source is idle and not rate-limited", () => {
    expect(
      canRefreshAll({
        now,
        sources: [
          { loading: true },
          { loading: false, retryAt: now + 10_000 },
          { loading: false }
        ]
      })
    ).toBe(true);
  });

  it("returns false when every source is loading or rate-limited", () => {
    expect(
      canRefreshAll({
        now,
        sources: [
          { loading: true },
          { loading: false, retryAt: now + 10_000 }
        ]
      })
    ).toBe(false);
  });
});
