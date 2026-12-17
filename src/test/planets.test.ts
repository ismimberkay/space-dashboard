import { describe, expect, it } from "vitest";
import { altitudeThreshold, buildPlanetReport, moonPhaseName, tonightWindow } from "../astro/planets";
import type { LocationInfo } from "../types";

const adana: LocationInfo = {
  name: "Adana, Türkiye",
  latitude: 37,
  longitude: 35.32,
  elevationMeters: 25,
  timezone: "Europe/Istanbul",
  source: "default"
};

const polarNorth: LocationInfo = {
  name: "Longyearbyen",
  latitude: 78.22,
  longitude: 15.65,
  elevationMeters: 0,
  timezone: "Arctic/Longyearbyen",
  source: "manual"
};

describe("tonightWindow", () => {
  it("returns the coming night when it is still daytime", () => {
    const now = Date.parse("2026-12-08T10:00:00Z");
    const window = tonightWindow(adana, now);

    expect(window.status).toBe("normal");
    expect(window.start).toBeGreaterThan(now);
    expect(window.end).toBeGreaterThan(window.start);
  });

  it("returns the current night after midnight", () => {
    const now = Date.parse("2026-12-08T01:00:00Z");
    const window = tonightWindow(adana, now);

    expect(window.status).toBe("normal");
    expect(window.start).toBeLessThanOrEqual(now);
    expect(window.end).toBeGreaterThan(now);
  });

  it("uses the most recent sunset in the evening instead of the previous day", () => {
    const now = Date.parse("2026-12-17T20:00:00Z");
    const window = tonightWindow(adana, now);

    expect(window.status).toBe("normal");
    expect(window.start).toBeLessThanOrEqual(now);
    expect(window.start).toBeGreaterThan(now - 24 * 3600000);
    expect(window.end).toBeGreaterThan(now);
    expect(window.end - window.start).toBeLessThan(24 * 3600000);
  });

  it("reports polar day in northern summer", () => {
    const window = tonightWindow(polarNorth, Date.parse("2026-06-21T12:00:00Z"));

    expect(window.status).toBe("polar-day");
    expect(window.message).not.toBeNull();
  });
});

describe("planet report", () => {
  it("uses a lower threshold for Mercury and Venus", () => {
    expect(altitudeThreshold("Mercury")).toBe(5);
    expect(altitudeThreshold("Venus")).toBe(5);
    expect(altitudeThreshold("Saturn")).toBe(10);
  });

  it("builds a report with every body and ordered intervals", () => {
    const report = buildPlanetReport(adana, Date.parse("2026-12-08T18:00:00Z"));

    expect(report.bodies).toHaveLength(8);

    for (const body of report.bodies) {
      for (const interval of body.intervals) {
        expect(interval.end).toBeGreaterThan(interval.start);
        expect(interval.start).toBeGreaterThanOrEqual(report.tonight.start);
        expect(interval.end).toBeLessThanOrEqual(report.tonight.end);
      }

      if (body.observable) {
        expect(body.intervals.length).toBeGreaterThan(0);
        expect(body.reason).toBeNull();
      } else {
        expect(body.reason).not.toBeNull();
      }
    }
  });

  it("still evaluates bodies during polar night", () => {
    const now = Date.parse("2026-12-21T12:00:00Z");
    const window = tonightWindow(polarNorth, now);
    const report = buildPlanetReport(polarNorth, now);

    expect(window.status).toBe("polar-night");
    expect(report.bodies.some(body => body.observable)).toBe(true);
  });

  it("reports the Moon phase with a percentage", () => {
    const report = buildPlanetReport(adana, Date.parse("2026-12-08T18:00:00Z"));
    const moon = report.bodies.find(item => item.body === "Moon");

    expect(moon).toBeDefined();

    if (moon && moon.illuminatedPercent !== undefined) {
      expect(moon.illuminatedPercent).toBeGreaterThanOrEqual(0);
      expect(moon.illuminatedPercent).toBeLessThanOrEqual(100);
      expect(typeof moon.phaseName).toBe("string");
    }
  });

  it("names moon phases at the boundaries", () => {
    expect(moonPhaseName(0)).toBe("Yeni Ay");
    expect(moonPhaseName(90)).toBe("İlk dördün");
    expect(moonPhaseName(180)).toBe("Dolunay");
    expect(moonPhaseName(270)).toBe("Son dördün");
    expect(moonPhaseName(359)).toBe("Yeni Ay");
  });
});
