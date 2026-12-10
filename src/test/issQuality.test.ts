import { describe, expect, it } from "vitest";
import { qualityLabel } from "../astro/iss";

describe("qualityLabel", () => {
  it("translates every quality value to Turkish", () => {
    expect(qualityLabel("Excellent")).toBe("Mükemmel");
    expect(qualityLabel("Good")).toBe("İyi");
    expect(qualityLabel("Low")).toBe("Düşük");
  });
});
