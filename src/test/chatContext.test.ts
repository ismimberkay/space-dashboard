import { describe, expect, it } from "vitest";
import { serializeContext } from "../api/deepseekChat";
import { emptyPlanetReport } from "../astro/planets";
import type { DashboardContextData, IssPass, LookPoint } from "../types";

function fakePath(size: number): LookPoint[] {
  const path: LookPoint[] = [];
  for (let i = 0; i < size; i += 1) {
    path.push({ time: i * 1000, azimuth: i % 360, elevation: (i % 90), illuminated: true, visible: i % 2 === 0 });
  }
  return path;
}

function fakePass(id: string): IssPass {
  return {
    id,
    start: 1,
    peak: 10,
    end: 20,
    startAzimuth: 10,
    peakAzimuth: 90,
    endAzimuth: 170,
    maxElevation: 60,
    visibleDurationSeconds: 300,
    visibleStart: 2,
    visibleEnd: 15,
    quality: "Good",
    cloudCover: 30,
    path: fakePath(400),
    hasVisibleSegment: true
  };
}

describe("chat context serialization", () => {
  const baseContext: DashboardContextData = {
    location: {
      name: "Adana, Türkiye",
      latitude: 37,
      longitude: 35.32,
      elevationMeters: 25,
      timezone: "Europe/Istanbul",
      source: "default"
    },
    timezone: "Europe/Istanbul",
    upcomingLaunches: [],
    issPasses: Array.from({ length: 20 }, (_, index) => fakePass(`pass-${index}`)),
    visibleIssPasses: Array.from({ length: 20 }, (_, index) => fakePass(`visible-${index}`)),
    planetReport: emptyPlanetReport(Date.now()),
    weather: null,
    generatedAt: Date.now()
  };

  it("excludes pass.path arrays from the serialized payload", () => {
    const text = serializeContext(baseContext);
    expect(text).not.toContain('"path"');
    expect(text).not.toContain('"illuminated"');
  });

  it("excludes planet samples from the serialized payload", () => {
    const text = serializeContext(baseContext);
    expect(text).not.toContain('"samples"');
  });

  it("caps visible passes to at most five", () => {
    const text = serializeContext(baseContext);
    const parsed = JSON.parse(text) as { visibleIssPasses: unknown[] };
    expect(parsed.visibleIssPasses.length).toBeLessThanOrEqual(5);
  });

  it("stays small even with heavy source data", () => {
    const text = serializeContext(baseContext);
    expect(text.length).toBeLessThan(8000);
  });
});
