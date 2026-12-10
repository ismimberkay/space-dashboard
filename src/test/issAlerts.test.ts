import { describe, expect, it } from "vitest";
import { defaultLeadMs, maxTimeoutMs, nextAlert, timeoutStepMs } from "../utils/issAlerts";
import type { IssPass } from "../types";

function pass(id: string, visibleStart: number | null, maxElevation = 55): IssPass {
  return {
    id,
    start: visibleStart ?? 0,
    peak: (visibleStart ?? 0) + 60_000,
    end: (visibleStart ?? 0) + 120_000,
    startAzimuth: 10,
    peakAzimuth: 90,
    endAzimuth: 170,
    maxElevation,
    visibleDurationSeconds: 120,
    visibleStart,
    visibleEnd: visibleStart === null ? null : visibleStart + 120_000,
    quality: "Good",
    cloudCover: null,
    path: [],
    hasVisibleSegment: visibleStart !== null
  };
}

const now = Date.parse("2026-12-10T18:00:00Z");
const clock = (time: number) => new Date(time).toISOString().slice(11, 16);

describe("nextAlert", () => {
  it("returns null when there are no passes", () => {
    expect(nextAlert([], now)).toBeNull();
  });

  it("ignores passes without a visible segment", () => {
    expect(nextAlert([pass("a", null)], now)).toBeNull();
  });

  it("ignores passes whose lead time has already elapsed", () => {
    const soon = now + 5 * 60 * 1000;
    expect(nextAlert([pass("a", soon)], now, defaultLeadMs)).toBeNull();
  });

  it("picks the earliest upcoming pass, not the first in the array", () => {
    const later = now + 90 * 60 * 1000;
    const earlier = now + 40 * 60 * 1000;
    const alert = nextAlert([pass("later", later), pass("earlier", earlier)], now, defaultLeadMs, clock);
    expect(alert?.passId).toBe("earlier");
    expect(alert?.fireAt).toBe(earlier - defaultLeadMs);
  });

  it("describes the pass with its visible time and peak elevation", () => {
    const visibleStart = Date.parse("2026-12-10T19:30:00Z");
    const alert = nextAlert([pass("a", visibleStart, 61.4)], now, defaultLeadMs, clock);
    expect(alert?.title).toBe("ISS 10 dakika sonra görünür olacak");
    expect(alert?.body).toBe("19:30 · tepe 61°");
  });

  it("honours a custom lead time", () => {
    const visibleStart = now + 20 * 60 * 1000;
    const alert = nextAlert([pass("a", visibleStart)], now, 30 * 60 * 1000, clock);
    expect(alert).toBeNull();
    expect(nextAlert([pass("a", visibleStart)], now, 5 * 60 * 1000, clock)?.passId).toBe("a");
  });
});

describe("timeoutStepMs", () => {
  it("never returns a negative delay", () => {
    expect(timeoutStepMs(now - 1000, now)).toBe(0);
  });

  it("clamps delays longer than the 32 bit timer limit", () => {
    expect(timeoutStepMs(now + 40 * 86_400_000, now)).toBe(maxTimeoutMs);
  });

  it("returns the exact delay for normal waits", () => {
    expect(timeoutStepMs(now + 90_000, now)).toBe(90_000);
  });
});
