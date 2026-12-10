import * as Astronomy from "astronomy-engine";
import type { LocationInfo } from "../types";

export function makeObserver(location: LocationInfo): Astronomy.Observer {
  return new Astronomy.Observer(location.latitude, location.longitude, location.elevationMeters);
}

export function sunAltitude(time: number, location: LocationInfo): number {
  const observer = makeObserver(location);
  const date = new Date(time);
  const equator = Astronomy.Equator(Astronomy.Body.Sun, date, observer, true, true);
  const horizon = Astronomy.Horizon(date, observer, equator.ra, equator.dec, "normal");
  return horizon.altitude;
}

export function isAstronomicallyDarkEnough(time: number, location: LocationInfo): boolean {
  return sunAltitude(time, location) <= -6;
}

export function searchSunEvent(location: LocationInfo, startTime: number, direction: 1 | -1, altitude: number, limitDays: number): number | null {
  const observer = makeObserver(location);
  const result = Astronomy.SearchAltitude(Astronomy.Body.Sun, observer, direction, new Date(startTime), limitDays, altitude);

  if (result === null) {
    return null;
  }

  return result.date.getTime();
}

export function searchSunset(location: LocationInfo, startTime: number, limitDays: number): number | null {
  return searchSunEvent(location, startTime, -1, -0.833, limitDays);
}

export function searchSunrise(location: LocationInfo, startTime: number, limitDays: number): number | null {
  return searchSunEvent(location, startTime, 1, -0.833, limitDays);
}

export function searchDuskStart(location: LocationInfo, startTime: number, limitDays: number): number | null {
  return searchSunEvent(location, startTime, -1, -6, limitDays);
}

export function searchDawnEnd(location: LocationInfo, startTime: number, limitDays: number): number | null {
  return searchSunEvent(location, startTime, 1, -6, limitDays);
}
