import { describe, expect, it } from "vitest";
import { cloudChartPoints } from "../utils/cloudChart";

describe("cloudChartPoints", () => {
  it("returns visible hour labels, cloud percentages and normalized positions", () => {
    const start = Date.parse("2026-12-17T18:00:00Z");
    const points = cloudChartPoints([
      { time: start, cloudCover: 10, low: null, mid: null, high: null },
      { time: start + 3_600_000, cloudCover: 67, low: null, mid: null, high: null },
      { time: start + 7_200_000, cloudCover: null, low: null, mid: null, high: null }
    ], start, start + 7_200_000, "UTC");

    expect(points).toEqual([
      { time: start, label: "18:00", cloudLabel: "10%", cloudCover: 10 },
      { time: start + 3_600_000, label: "19:00", cloudLabel: "67%", cloudCover: 67 },
      { time: start + 7_200_000, label: "20:00", cloudLabel: "tahmin yok", cloudCover: null }
    ]);
  });

  it("keeps the hour label for a single-hour chart", () => {
    const start = Date.parse("2026-12-17T18:00:00Z");
    expect(cloudChartPoints([
      { time: start, cloudCover: 33, low: null, mid: null, high: null }
    ], start, start, "UTC")[0]?.label).toBe("18:00");
  });
});
