import { describe, expect, it } from "vitest";
import { isWeatherData, parseWeather } from "../api/weather";

describe("parseWeather", () => {
  it("rejects non-object responses", () => {
    expect(() => parseWeather(null)).toThrow();
    expect(() => parseWeather("error")).toThrow();
  });

  it("rejects responses without an hourly block", () => {
    expect(() => parseWeather({ timezone: "UTC" })).toThrow();
  });

  it("parses unix seconds and clamps cloud values to 0-100", () => {
    const data = parseWeather({
      timezone: "Europe/Istanbul",
      elevation: 25,
      hourly: {
        time: [1765224000, 1765227600],
        cloud_cover: [130, -5],
        cloud_cover_low: [10, null],
        cloud_cover_mid: [20, 30],
        cloud_cover_high: [null, 40]
      }
    });
    expect(data.timezone).toBe("Europe/Istanbul");
    expect(data.elevationMeters).toBe(25);
    expect(data.hours).toHaveLength(2);
    expect(data.hours[0]?.time).toBe(1765224000 * 1000);
    expect(data.hours[0]?.cloudCover).toBe(100);
    expect(data.hours[1]?.cloudCover).toBe(0);
    expect(data.hours[1]?.low).toBeNull();
  });

  it("skips rows whose timestamp is not a number", () => {
    const data = parseWeather({
      timezone: "UTC",
      hourly: { time: ["bad", 1765224000], cloud_cover: [50, 60] }
    });
    expect(data.hours).toHaveLength(1);
    expect(data.hours[0]?.cloudCover).toBe(60);
  });

  it("falls back to UTC and zero elevation when metadata is missing", () => {
    const data = parseWeather({ hourly: { time: [] } });
    expect(data.timezone).toBe("UTC");
    expect(data.elevationMeters).toBe(0);
    expect(data.hours).toEqual([]);
  });

  it("produces data accepted by the cache guard", () => {
    const data = parseWeather({
      timezone: "UTC",
      elevation: 0,
      hourly: { time: [1765224000], cloud_cover: [40] }
    });
    expect(isWeatherData(data)).toBe(true);
  });
});
