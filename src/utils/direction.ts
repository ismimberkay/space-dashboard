import { normalizeDegrees } from "./math";

const compass = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"] as const;

export function compassDirection(azimuth: number): string {
  const normalized = normalizeDegrees(azimuth);
  const index = Math.round(normalized / 22.5) % 16;
  return compass[index] ?? "N";
}
