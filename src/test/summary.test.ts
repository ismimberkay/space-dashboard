import { describe, expect, it } from "vitest";
import { cloudCoverNear, findMoon, observationCondition } from "../utils/summary";
import type { PlanetReport, WeatherData } from "../types";
import { emptyPlanetReport } from "../astro/planets";

function makeWeather(hours: Array<{ offsetMs: number; cloudCover: number | null }>): WeatherData {
  const base = Date.parse("2026-12-08T20:00:00Z");
  return {
    timezone: "UTC",
    elevationMeters: 0,
    fetchedAt: Date.now(),
    hours: hours.map(h => ({
      time: base + h.offsetMs,
      cloudCover: h.cloudCover,
      low: null,
      mid: null,
      high: null
    }))
  };
}

describe("cloudCoverNear", () => {
  it("returns null when weather is null", () => {
    expect(cloudCoverNear(null, Date.now())).toBeNull();
  });

  it("picks the nearest hour, not the next one", () => {
    const base = Date.parse("2026-12-08T20:00:00Z");
    const weather = makeWeather([
      { offsetMs: -45 * 60 * 1000, cloudCover: 90 },
      { offsetMs:  15 * 60 * 1000, cloudCover: 20 },
    ]);
    const result = cloudCoverNear(weather, base);
    expect(result).toBe(20);
  });

  it("picks the earlier hour when equidistant", () => {
    const base = Date.parse("2026-12-08T20:00:00Z");
    const weather = makeWeather([
      { offsetMs: -30 * 60 * 1000, cloudCover: 10 },
      { offsetMs:  30 * 60 * 1000, cloudCover: 80 },
    ]);
    const result = cloudCoverNear(weather, base);
    expect(result).toBe(10);
  });

  it("returns null when closest hour is more than 90 minutes away", () => {
    const base = Date.parse("2026-12-08T20:00:00Z");
    const weather = makeWeather([
      { offsetMs: -120 * 60 * 1000, cloudCover: 50 }
    ]);
    expect(cloudCoverNear(weather, base)).toBeNull();
  });

  it("returns null for empty hours array", () => {
    const weather: WeatherData = { timezone: "UTC", elevationMeters: 0, fetchedAt: Date.now(), hours: [] };
    expect(cloudCoverNear(weather, Date.now())).toBeNull();
  });
});

describe("findMoon", () => {
  it("returns the Moon body observation", () => {
    const report = emptyPlanetReport(Date.now());
    const moon = findMoon(report);
    expect(moon).toBeDefined();
    expect(moon?.body).toBe("Moon");
  });

  it("returns undefined when Moon is missing from report", () => {
    const report = emptyPlanetReport(Date.now());
    const noMoon: PlanetReport = { ...report, bodies: report.bodies.filter(b => b.body !== "Moon") };
    expect(findMoon(noMoon)).toBeUndefined();
  });
});

describe("observationCondition", () => {
  it("reports polar-day as closed for night observation", () => {
    expect(
      observationCondition({
        tonightStatus: "polar-day",
        cloudCover: 10,
        observablePlanets: 3,
        visibleIssCount: 1
      })
    ).toEqual({
      tone: "low",
      label: "Gece penceresi yok",
      detail: "Güneş ufkun altına yeterince inmiyor."
    });
  });

  it("warns when cloud cover is heavy", () => {
    const result = observationCondition({
      tonightStatus: "normal",
      cloudCover: 85,
      observablePlanets: 4,
      visibleIssCount: 2
    });
    expect(result.tone).toBe("low");
    expect(result.label).toBe("Yoğun bulutlu");
  });

  it("reports good conditions when sky is clear and targets exist", () => {
    const result = observationCondition({
      tonightStatus: "normal",
      cloudCover: 15,
      observablePlanets: 3,
      visibleIssCount: 1
    });
    expect(result.tone).toBe("good");
    expect(result.label).toBe("Gözleme uygun");
  });

  it("reports partly cloudy when cloud cover is moderate", () => {
    const result = observationCondition({
      tonightStatus: "normal",
      cloudCover: 55,
      observablePlanets: 2,
      visibleIssCount: 0
    });
    expect(result.tone).toBe("mid");
    expect(result.label).toBe("Parçalı bulutlu");
  });
});
