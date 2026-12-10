import { describe, expect, it } from "vitest";
import { isExactLaunchPrecision } from "../api/launches";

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
