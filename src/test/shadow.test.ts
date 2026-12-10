import { describe, expect, it } from "vitest";
import { penumbraRadiusKm, shadowStateFor, umbraRadiusKm, type SunGeometry } from "../astro/shadow";

const sun: SunGeometry = { direction: { x: 1, y: 0, z: 0 }, distanceKm: 149597870.7 };
const earthRadiusKm = 6378.137;

describe("conical Earth shadow", () => {
  it("umbra shrinks and penumbra grows behind Earth", () => {
    expect(umbraRadiusKm(0, sun.distanceKm)).toBeCloseTo(earthRadiusKm, 6);
    expect(penumbraRadiusKm(0, sun.distanceKm)).toBeCloseTo(earthRadiusKm, 6);
    expect(umbraRadiusKm(7000, sun.distanceKm)).toBeLessThan(earthRadiusKm);
    expect(penumbraRadiusKm(7000, sun.distanceKm)).toBeGreaterThan(earthRadiusKm);
  });

  it("classifies the Sun side as sunlit", () => {
    expect(shadowStateFor({ x: 6800, y: 0, z: 0 }, sun)).toBe("sunlit");
  });

  it("classifies the point directly behind Earth as umbra", () => {
    expect(shadowStateFor({ x: -6800, y: 0, z: 0 }, sun)).toBe("umbra");
  });

  it("classifies the thin ring between umbra and penumbra as penumbra", () => {
    const behind = 6800;
    const umbra = umbraRadiusKm(behind, sun.distanceKm);
    const penumbra = penumbraRadiusKm(behind, sun.distanceKm);
    const between = (umbra + penumbra) / 2;
    expect(penumbra - umbra).toBeGreaterThan(0);
    expect(shadowStateFor({ x: -behind, y: between, z: 0 }, sun)).toBe("penumbra");
  });

  it("classifies points behind Earth but outside the penumbra as sunlit", () => {
    expect(shadowStateFor({ x: -6800, y: 8000, z: 0 }, sun)).toBe("sunlit");
  });
});
