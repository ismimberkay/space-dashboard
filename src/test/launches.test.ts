import { describe, expect, it } from "vitest";
import { findNextLaunch, isExactLaunchPrecision, launchNeedingWebcast, mergeKnownWebcasts, parseLaunchResponse, shouldAttemptWebcastLookup } from "../api/launches";
import { getLaunchListFocus } from "../utils/launchPresentation";
import type { LaunchItem } from "../types";

describe("launch precision", () => {
  it("allows countdown for precise times", () => {
    expect(isExactLaunchPrecision("Minute")).toBe(true);
    expect(isExactLaunchPrecision("Hour")).toBe(true);
  });

  it("blocks countdown for imprecise dates", () => {
    expect(isExactLaunchPrecision("Day")).toBe(false);
    expect(isExactLaunchPrecision("Month")).toBe(false);
    expect(isExactLaunchPrecision("Quarter")).toBe(false);
  });
});

describe("parseLaunchResponse", () => {
  it("rejects payloads without a results array", () => {
    expect(() => parseLaunchResponse(null)).toThrow();
    expect(() => parseLaunchResponse({ results: "nope" })).toThrow();
  });

  it("accepts an empty results list", () => {
    expect(parseLaunchResponse({ results: [] })).toEqual([]);
  });

  it("rejects a non-empty list where no item is valid", () => {
    expect(() => parseLaunchResponse({ results: [{ foo: 1 }] })).toThrow();
  });

  it("reads webcast url from snake_case vid_urls", () => {
    const items = parseLaunchResponse({
      results: [{ id: "1", name: "Test", vid_urls: [{ url: "https://example.com/live" }] }]
    });
    expect(items[0]?.webcastUrl).toBe("https://example.com/live");
  });
});

describe("findNextLaunch", () => {
  const launch = (id: string, net: string | null, webcastUrl: string | null = null): LaunchItem => ({
    id,
    name: id,
    provider: "p",
    rocket: "r",
    pad: "pad",
    country: "c",
    net,
    netPrecision: "Minute",
    status: { id: 0, name: "Go", abbrev: "Go", description: "" },
    orbit: null,
    missionDescription: null,
    imageUrl: null,
    webcastUrl
  });

  it("skips launches whose time has already passed", () => {
    const now = Date.parse("2026-12-17T12:00:00Z");
    const items = [
      launch("past", "2026-12-17T10:00:00Z"),
      launch("undated", null),
      launch("next", "2026-12-17T14:00:00Z")
    ];
    expect(findNextLaunch(items, now)?.id).toBe("next");
  });

  it("returns undefined when nothing is in the future", () => {
    const now = Date.parse("2026-12-17T12:00:00Z");
    expect(findNextLaunch([launch("past", "2026-12-17T10:00:00Z")], now)).toBeUndefined();
  });

  it("targets the actual next launch, not an earlier past launch without a webcast", () => {
    const now = Date.parse("2026-12-17T12:00:00Z");
    const items = [
      launch("past", "2026-12-17T10:00:00Z"),
      launch("next", "2026-12-17T14:00:00Z"),
      launch("later", "2026-12-17T16:00:00Z")
    ];
    expect(launchNeedingWebcast(items, now)?.id).toBe("next");
  });

  it("does not request a detail webcast when the next launch already has one", () => {
    const now = Date.parse("2026-12-17T12:00:00Z");
    const items = [
      launch("next", "2026-12-17T14:00:00Z", "https://example.com/live"),
      launch("later", "2026-12-17T16:00:00Z")
    ];
    expect(launchNeedingWebcast(items, now)).toBeUndefined();
  });
});

describe("getLaunchListFocus", () => {
  const launch = (id: string, net: string | null): LaunchItem => ({
    id,
    name: id,
    provider: "p",
    rocket: "r",
    pad: "pad",
    country: "c",
    net,
    netPrecision: "Minute",
    status: { id: 0, name: "Go", abbrev: "Go", description: "" },
    orbit: null,
    missionDescription: null,
    imageUrl: null,
    webcastUrl: null
  });

  it("keeps the overall next launch separate from the filtered next result", () => {
    const now = Date.parse("2026-12-17T12:00:00Z");
    const all = [
      launch("overall-next", "2026-12-17T13:00:00Z"),
      launch("filtered-next", "2026-12-17T14:00:00Z")
    ];
    const filtered = [all[1]!];
    const focus = getLaunchListFocus(all, filtered, now, true);

    expect(focus.overallNext?.id).toBe("overall-next");
    expect(focus.filteredNext?.id).toBe("filtered-next");
    expect(focus.overallLabel).toBe("Genel sıradaki");
  });

  it("does not present a filtered result as the overall next launch", () => {
    const now = Date.parse("2026-12-17T12:00:00Z");
    const all = [
      launch("overall-next", "2026-12-17T13:00:00Z"),
      launch("filtered-next", "2026-12-17T14:00:00Z")
    ];
    const focus = getLaunchListFocus(all, [all[1]!], now, true);

    expect(focus.filteredLabel).toBe("Filtrede sıradaki");
  });
});

describe("mergeKnownWebcasts", () => {
  const launch = (id: string, webcastUrl: string | null): LaunchItem => ({
    id,
    name: id,
    provider: "p",
    rocket: "r",
    pad: "pad",
    country: "c",
    net: null,
    netPrecision: "Minute",
    status: { id: 0, name: "Go", abbrev: "Go", description: "" },
    orbit: null,
    missionDescription: null,
    imageUrl: null,
    webcastUrl
  });

  it("copies cached webcast urls onto fresh items with the same id", () => {
    const fresh = [launch("a", null), launch("b", null)];
    const cached = [launch("a", "https://example.com/a"), launch("b", null)];
    expect(mergeKnownWebcasts(fresh, cached).map(item => item.webcastUrl)).toEqual(["https://example.com/a", null]);
  });

  it("keeps a fresh webcast url over a cached one", () => {
    const fresh = [launch("a", "https://example.com/new")];
    const cached = [launch("a", "https://example.com/old")];
    expect(mergeKnownWebcasts(fresh, cached)[0]?.webcastUrl).toBe("https://example.com/new");
  });
});

describe("shouldAttemptWebcastLookup", () => {
  const now = Date.parse("2026-12-17T12:00:00Z");

  it("allows a first attempt", () => {
    expect(shouldAttemptWebcastLookup(undefined, now)).toBe(true);
  });

  it("blocks repeated attempts within the cooldown", () => {
    expect(shouldAttemptWebcastLookup(now - 60_000, now)).toBe(false);
  });

  it("allows another attempt after the cooldown", () => {
    expect(shouldAttemptWebcastLookup(now - 6 * 60 * 60 * 1000, now)).toBe(true);
  });
});
