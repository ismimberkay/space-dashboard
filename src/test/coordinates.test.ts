import { describe, expect, it } from "vitest";
import { parseCoordinateInput } from "../utils/coordinates";

describe("parseCoordinateInput", () => {
  it("rejects empty and whitespace-only input", () => {
    expect(parseCoordinateInput("")).toBeNull();
    expect(parseCoordinateInput("   ")).toBeNull();
  });

  it("accepts dot and comma decimals", () => {
    expect(parseCoordinateInput("37.5")).toBe(37.5);
    expect(parseCoordinateInput("37,5")).toBe(37.5);
    expect(parseCoordinateInput(" -35,32 ")).toBe(-35.32);
    expect(parseCoordinateInput("0")).toBe(0);
  });

  it("rejects non-numeric input", () => {
    expect(parseCoordinateInput("abc")).toBeNull();
    expect(parseCoordinateInput("12abc")).toBeNull();
    expect(parseCoordinateInput("1,2,3")).toBeNull();
  });
});
