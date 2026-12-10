import { describe, expect, it } from "vitest";
import { compassDirection } from "../utils/direction";

describe("compassDirection", () => {
  it("handles north boundary", () => {
    expect(compassDirection(0)).toBe("N");
    expect(compassDirection(359.9)).toBe("N");
    expect(compassDirection(360)).toBe("N");
  });

  it("handles cardinal and intercardinal directions", () => {
    expect(compassDirection(90)).toBe("E");
    expect(compassDirection(180)).toBe("S");
    expect(compassDirection(270)).toBe("W");
    expect(compassDirection(22.5)).toBe("NNE");
  });
});
