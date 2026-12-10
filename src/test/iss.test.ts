import { describe, expect, it } from "vitest";
import { predictIssPasses } from "../astro/iss";
import { isInEarthShadow, sunDirectionEquatorOfDate } from "../astro/shadow";
import type { LocationInfo } from "../types";
import { issFixture } from "./fixtures";

const adana: LocationInfo = {
  name: "Adana, Türkiye",
  latitude: 37,
  longitude: 35.32,
  elevationMeters: 25,
  timezone: "Europe/Istanbul",
  source: "default"
};

describe("ISS", () => {
  it("classifies a satellite on the Sun side as illuminated", () => {
    const time = Date.parse("2026-12-07T12:00:00Z");
    const sun = sunDirectionEquatorOfDate(time);
    const satellite = {
      x: sun.x * 7000,
      y: sun.y * 7000,
      z: sun.z * 7000
    };

    expect(isInEarthShadow(time, satellite)).toBe(false);
  });

  it("classifies a satellite directly behind Earth as shadowed", () => {
    const time = Date.parse("2026-12-07T12:00:00Z");
    const sun = sunDirectionEquatorOfDate(time);
    const satellite = {
      x: -sun.x * 7000,
      y: -sun.y * 7000,
      z: -sun.z * 7000
    };

    expect(isInEarthShadow(time, satellite)).toBe(true);
  });

  it("does not shadow a satellite behind Earth but far outside the cylinder", () => {
    const time = Date.parse("2026-12-07T12:00:00Z");
    const sun = sunDirectionEquatorOfDate(time);
    const perpendicular = Math.abs(sun.x) < 0.8 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
    const dot = sun.x * perpendicular.x + sun.y * perpendicular.y + sun.z * perpendicular.z;
    const side = {
      x: perpendicular.x - dot * sun.x,
      y: perpendicular.y - dot * sun.y,
      z: perpendicular.z - dot * sun.z
    };
    const sideLength = Math.hypot(side.x, side.y, side.z);
    const satellite = {
      x: -sun.x * 7000 + (side.x / sideLength) * 8000,
      y: -sun.y * 7000 + (side.y / sideLength) * 8000,
      z: -sun.z * 7000 + (side.z / sideLength) * 8000
    };

    expect(isInEarthShadow(time, satellite)).toBe(false);
  });

  it("predicts passes without network", () => {
    const passes = predictIssPasses(issFixture, adana, null, Date.parse("2026-12-07T00:00:00Z"));

    expect(Array.isArray(passes)).toBe(true);
    expect(passes.every(item => item.maxElevation >= 10)).toBe(true);
  });

  it("keeps pass times ordered", () => {
    const passes = predictIssPasses(issFixture, adana, null, Date.parse("2026-12-07T00:00:00Z"));

    for (const pass of passes) {
      expect(pass.start).toBeLessThan(pass.peak);
      expect(pass.peak).toBeLessThan(pass.end);
      expect(pass.path.length).toBeGreaterThan(2);
    }
  });

  it("reports visible bounds inside the pass window", () => {
    const passes = predictIssPasses(issFixture, adana, null, Date.parse("2026-12-07T00:00:00Z"));

    for (const pass of passes) {
      if (pass.visibleStart !== null && pass.visibleEnd !== null) {
        expect(pass.visibleStart).toBeGreaterThanOrEqual(pass.start);
        expect(pass.visibleEnd).toBeLessThanOrEqual(pass.end);
        expect(pass.visibleEnd).toBeGreaterThanOrEqual(pass.visibleStart);
        expect(pass.hasVisibleSegment).toBe(true);
      } else {
        expect(pass.hasVisibleSegment).toBe(false);
        expect(pass.visibleDurationSeconds).toBe(0);
      }
    }
  });

  it("produces unique pass identifiers", () => {
    const passes = predictIssPasses(issFixture, adana, null, Date.parse("2026-12-07T00:00:00Z"));
    const ids = new Set(passes.map(pass => pass.id));

    expect(ids.size).toBe(passes.length);
  });
});
