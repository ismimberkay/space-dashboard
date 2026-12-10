import type { BodyObservation, PlanetReport, WeatherData } from "../types";

const maxCloudDistanceMs = 90 * 60 * 1000;

export function cloudCoverNear(weather: WeatherData | null, now: number): number | null {
  const first = weather?.hours[0];
  if (!weather || !first) {
    return null;
  }
  const closest = weather.hours.reduce((best, hour) => (
    Math.abs(hour.time - now) < Math.abs(best.time - now) ? hour : best
  ), first);
  if (Math.abs(closest.time - now) > maxCloudDistanceMs) {
    return null;
  }
  return closest.cloudCover;
}

export function findMoon(report: PlanetReport): BodyObservation | undefined {
  return report.bodies.find(body => body.body === "Moon");
}
