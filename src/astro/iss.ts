import * as satellite from "satellite.js";
import type { EciVec3, Kilometer, KilometerPerSecond } from "satellite.js";
import type { IssPass, IssStateVector, LocationInfo, LookPoint, OmmRecord, WeatherData } from "../types";
import { isAstronomicallyDarkEnough } from "./sun";
import { isInEarthShadow } from "./shadow";
import { compassDirection } from "../utils/direction";

const stepMs = 30000;
export const issCoarseStepMs = 45000;
const minElevation = 10;

interface LookResult {
  point: LookPoint;
  position: EciVec3<Kilometer>;
  velocity: EciVec3<KilometerPerSecond>;
}

export function upcomingPasses(passes: IssPass[], now: number): IssPass[] {
  return passes.filter(pass => pass.end > now);
}

export function predictIssPasses(omm: OmmRecord, location: LocationInfo, weather: WeatherData | null, now: number): IssPass[] {
  const satrec = satrecFor(omm);
  const end = now + 7 * 86400000;
  const passes: IssPass[] = [];
  let current: number[] = [];
  let ongoingAtStart = false;

  // Kaba tarama: yalnızca yükseklik hesaplanır. Güneş ve gölge kontrolleri
  // sadece ufkun üstündeki aday geçişlerde yapılır. Bu, eski 20.160 tam
  // hesaplamayı yaklaşık 10.080 hafif hesaplamaya indirir.
  for (let time = now; time <= end; time += issCoarseStepMs) {
    const elevation = elevationAt(satrec, location, time);
    if (elevation === null) {
      continue;
    }
    if (elevation > 0) {
      if (current.length === 0 && time === now) {
        ongoingAtStart = true;
      }
      current.push(time);
    } else if (current.length > 0) {
      const pass = buildPass(satrec, location, current, weather, ongoingAtStart);
      if (pass && pass.maxElevation >= minElevation) {
        passes.push(pass);
      }
      current = [];
      ongoingAtStart = false;
    }
  }
  if (current.length > 0) {
    const pass = buildPass(satrec, location, current, weather, ongoingAtStart);
    if (pass && pass.maxElevation >= minElevation) {
      passes.push(pass);
    }
  }
  return passes;
}

// Aynı OMM kaydı için satrec her çağrıda yeniden kurulmaz.
const satrecCache = new WeakMap<OmmRecord, satellite.SatRec>();

function satrecFor(omm: OmmRecord): satellite.SatRec {
  let satrec = satrecCache.get(omm);
  if (!satrec) {
    satrec = satellite.json2satrec(omm as satellite.OMMJsonObjectV3);
    satrecCache.set(omm, satrec);
  }
  return satrec;
}

export function currentIssState(omm: OmmRecord, time: number): IssStateVector | null {
  const satrec = satrecFor(omm);
  const propagated = satellite.propagate(satrec, new Date(time), { communityDecayCheckEnabled: true });
  if (!propagated?.position || !propagated.velocity) {
    return null;
  }
  const gmst = satellite.gstime(new Date(time));
  const geo = satellite.eciToGeodetic(propagated.position, gmst);
  const speed = Math.hypot(propagated.velocity.x, propagated.velocity.y, propagated.velocity.z);
  return {
    latitude: satellite.degreesLat(geo.latitude),
    longitude: satellite.degreesLong(geo.longitude),
    altitudeKm: geo.height,
    speedKmS: speed
  };
}

function buildPass(
  satrec: satellite.SatRec,
  location: LocationInfo,
  roughTimes: number[],
  weather: WeatherData | null,
  ongoingAtStart: boolean
): IssPass | null {
  const first = roughTimes[0];
  const last = roughTimes[roughTimes.length - 1];
  if (first === undefined || last === undefined) {
    return null;
  }
  // Uygulama geçiş sırasında açıldıysa öncesinde negatif örnek yoktur;
  // başlangıç olarak "şimdi" kullanılır, sahte refine yapılmaz.
  const start = ongoingAtStart ? first : refineHorizon(satrec, location, first - issCoarseStepMs, first);
  const end = refineHorizon(satrec, location, last, last + issCoarseStepMs);
  const peak = refinePeak(satrec, location, roughTimes, start, end);
  if (!(start < peak && peak < end)) {
    return null;
  }
  const startLook = computeLook(satrec, location, start);
  const peakLook = computeLook(satrec, location, peak);
  const endLook = computeLook(satrec, location, end);
  if (!startLook || !peakLook || !endLook) {
    return null;
  }
  const path = samplePath(satrec, location, start, end);
  const visibleDurationSeconds = computeVisibleDuration(path);
  const bounds = visibleBounds(path);
  return {
    id: `${Math.round(start)}-${Math.round(end)}`,
    start,
    peak,
    end,
    startAzimuth: startLook.point.azimuth,
    peakAzimuth: peakLook.point.azimuth,
    endAzimuth: endLook.point.azimuth,
    maxElevation: peakLook.point.elevation,
    visibleDurationSeconds,
    visibleStart: bounds.visibleStart,
    visibleEnd: bounds.visibleEnd,
    quality: quality(peakLook.point.elevation),
    cloudCover: cloudAt(weather, peak),
    path,
    hasVisibleSegment: bounds.visibleStart !== null
  };
}

function visibleBounds(path: LookPoint[]): { visibleStart: number | null; visibleEnd: number | null } {
  const visiblePoints = path.filter(point => point.visible);
  const first = visiblePoints[0];
  const last = visiblePoints[visiblePoints.length - 1];

  return {
    visibleStart: first ? first.time : null,
    visibleEnd: last ? last.time : null
  };
}

function samplePath(satrec: satellite.SatRec, location: LocationInfo, start: number, end: number): LookPoint[] {
  const duration = Math.max(1, end - start);
  const count = Math.max(12, Math.ceil(duration / stepMs));
  const points: LookPoint[] = [];
  for (let index = 0; index <= count; index += 1) {
    const time = start + (duration * index) / count;
    const look = computeLook(satrec, location, time);
    if (look) {
      points.push(look.point);
    }
  }
  return points;
}

function computeVisibleDuration(path: LookPoint[]): number {
  if (path.length < 2) {
    return 0;
  }
  let total = 0;
  for (let index = 1; index < path.length; index += 1) {
    const previous = path[index - 1];
    const current = path[index];
    if (previous && current && previous.visible && current.visible) {
      total += (current.time - previous.time) / 1000;
    }
  }
  return total;
}

function refineHorizon(satrec: satellite.SatRec, location: LocationInfo, start: number, end: number): number {
  let low = start;
  let high = end;
  let lowElevation = elevationAt(satrec, location, low);
  if (lowElevation === null) {
    return Math.round((low + high) / 2);
  }
  for (let index = 0; index < 32 && high - low > 1000; index += 1) {
    const mid = Math.round((low + high) / 2);
    const midElevation = elevationAt(satrec, location, mid);
    if (midElevation === null) {
      break;
    }
    if (Math.sign(lowElevation) === Math.sign(midElevation)) {
      low = mid;
      lowElevation = midElevation;
    } else {
      high = mid;
    }
  }
  return Math.round((low + high) / 2);
}

function refinePeak(satrec: satellite.SatRec, location: LocationInfo, roughTimes: number[], start: number, end: number): number {
  let center = roughTimes[0] ?? start;
  let best = -Infinity;
  for (const time of roughTimes) {
    const elevation = elevationAt(satrec, location, time);
    if (elevation !== null && elevation > best) {
      best = elevation;
      center = time;
    }
  }
  let span = issCoarseStepMs;
  for (let index = 0; index < 14; index += 1) {
    const left = Math.max(start + 1, center - span / 2);
    const right = Math.min(end - 1, center + span / 2);
    const leftElevation = elevationAt(satrec, location, left);
    const centerElevation = elevationAt(satrec, location, center);
    const rightElevation = elevationAt(satrec, location, right);
    if (leftElevation === null || centerElevation === null || rightElevation === null) {
      break;
    }
    if (leftElevation > centerElevation) {
      center = left;
    } else if (rightElevation > centerElevation) {
      center = right;
    }
    span /= 2;
  }
  return Math.round(center);
}

function elevationAt(satrec: satellite.SatRec, location: LocationInfo, time: number): number | null {
  try {
    const date = new Date(time);
    const propagated = satellite.propagate(satrec, date, { communityDecayCheckEnabled: true });
    if (!propagated?.position) {
      return null;
    }
    const ecf = satellite.eciToEcf(propagated.position, satellite.gstime(date));
    const look = satellite.ecfToLookAngles(observerFor(location), ecf);
    return satellite.radiansToDegrees(look.elevation);
  } catch {
    return null;
  }
}

function observerFor(location: LocationInfo): { latitude: number; longitude: number; height: number } {
  return {
    latitude: satellite.degreesToRadians(location.latitude),
    longitude: satellite.degreesToRadians(location.longitude),
    height: location.elevationMeters / 1000
  };
}

function computeLook(satrec: satellite.SatRec, location: LocationInfo, time: number): LookResult | null {
  try {
    const propagated = satellite.propagate(satrec, new Date(time), { communityDecayCheckEnabled: true });
    if (!propagated?.position || !propagated.velocity) {
      return null;
    }
    const gmst = satellite.gstime(new Date(time));
    const ecf = satellite.eciToEcf(propagated.position, gmst);
    const look = satellite.ecfToLookAngles(observerFor(location), ecf);
    const elevation = satellite.radiansToDegrees(look.elevation);
    const azimuth = satellite.radiansToDegrees(look.azimuth);
    const illuminated = !isInEarthShadow(time, propagated.position);
    // Pahalı Güneş yüksekliği hesabı yalnızca gerekli olduğunda yapılır.
    const visible = elevation >= minElevation && illuminated && isAstronomicallyDarkEnough(time, location);
    return {
      position: propagated.position,
      velocity: propagated.velocity,
      point: {
        time,
        azimuth,
        elevation,
        illuminated,
        visible
      }
    };
  } catch {
    return null;
  }
}

export function qualityLabel(quality: IssPass["quality"]): string {
  switch (quality) {
    case "Excellent":
      return "Mükemmel";
    case "Good":
      return "İyi";
    case "Low":
      return "Düşük";
  }
}

function quality(elevation: number): "Excellent" | "Good" | "Low" {
  if (elevation >= 60) {
    return "Excellent";
  }
  if (elevation >= 30) {
    return "Good";
  }
  return "Low";
}

function cloudAt(weather: WeatherData | null, time: number): number | null {
  const first = weather?.hours[0];
  if (!weather || !first) {
    return null;
  }
  const closest = weather.hours.reduce((best, hour) => (Math.abs(hour.time - time) < Math.abs(best.time - time) ? hour : best), first);
  if (!closest || Math.abs(closest.time - time) > 90 * 60 * 1000) {
    return null;
  }
  return closest.cloudCover;
}

export function passDescription(pass: IssPass): string {
  return `${Math.round(pass.maxElevation)} derece tepe, ${compassDirection(pass.startAzimuth)} yönünden ${compassDirection(pass.endAzimuth)} yönüne`;
}
