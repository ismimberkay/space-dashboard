import { describe, expect, it } from "vitest";
import { ageLabel, formatAngle, formatCloud, formatCountdown, formatDuration } from "../utils/format";

describe("format helpers", () => {
  it("formats countdown before and after liftoff", () => {
    const now = Date.parse("2026-12-08T00:00:00Z");
    const future = now + 90061000;
    const past = now - 3600000;

    expect(formatCountdown(future, now).startsWith("T-")).toBe(true);
    expect(formatCountdown(past, now).startsWith("T+")).toBe(true);
  });

  it("formats cloud cover and missing forecast", () => {
    expect(formatCloud(null)).toBe("tahmin yok");
    expect(formatCloud(42.4)).toBe("42%");
  });

  it("formats angles and durations", () => {
    expect(formatAngle(45.6)).toBe("46°");
    expect(formatDuration(125)).toBe("2 dk 5 sn");
    expect(formatDuration(-10)).toBe("0 dk 0 sn");
  });

  it("reports missing cache age", () => {
    expect(ageLabel(null)).toBe("yok");
  });
});
