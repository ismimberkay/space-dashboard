import * as Astronomy from "astronomy-engine";
import type {
  BodyObservation,
  BodySample,
  BodySampleWithBody,
  LocationInfo,
  ObservationInterval,
  PlanetBody,
  PlanetReport,
  TonightWindow
} from "../types";
import { isAstronomicallyDarkEnough, makeObserver, searchSunrise, searchSunset, sunAltitude } from "./sun";

const bodies: PlanetBody[] = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Moon"];
const sampleStepMs = 10 * 60 * 1000;

export function altitudeThreshold(body: PlanetBody): number {
  return body === "Mercury" || body === "Venus" ? 5 : 10;
}

export function emptyPlanetReport(now: number, message = "Gezegen raporu hesaplanıyor."): PlanetReport {
  return {
    tonight: { start: now, end: now, status: "normal", message },
    bodies: bodies.map(body => emptyObservation(body, message)),
    current: []
  };
}

export function buildPlanetReport(location: LocationInfo, now: number): PlanetReport {
  const observer = makeObserver(location);
  const tonight = tonightWindow(location, now);
  const current = currentSky(observer, now);

  if (tonight.status === "polar-day") {
    return {
      tonight,
      bodies: bodies.map(body => emptyObservation(body, tonight.message ?? "Gece penceresi hesaplanamadı.")),
      current
    };
  }

  // All bodies use the same ten-minute timestamps. Calculate sky darkness once
  // per timestamp instead of repeating the same Sun calculation eight times.
  const darknessByTime = buildDarknessTimeline(location, tonight.start, tonight.end);

  return {
    tonight,
    bodies: bodies.map(body => observeBody(body, observer, tonight.start, tonight.end, darknessByTime)),
    current
  };
}

export function tonightWindow(location: LocationInfo, now: number): TonightWindow {
  const currentAltitude = sunAltitude(now, location);
  const isNightNow = currentAltitude <= -0.833;

  if (isNightNow) {
    const sunrise = searchSunrise(location, now, 2);
    const previousSunset = searchSunset(location, now - 24 * 3600000, 2);

    if (sunrise === null) {
      return {
        start: previousSunset ?? now,
        end: now + 12 * 3600000,
        status: "polar-night",
        message: "Bu konumda ve bu tarihte Güneş doğmuyor. Pencere 12 saatle sınırlandı."
      };
    }

    return {
      start: previousSunset !== null && previousSunset < now ? previousSunset : now,
      end: sunrise,
      status: "normal",
      message: null
    };
  }

  const sunset = searchSunset(location, now, 2);

  if (sunset === null) {
    return {
      start: now,
      end: now + 12 * 3600000,
      status: "polar-day",
      message: "Bu konumda ve bu tarihte Güneş batmıyor. Gece gözlemi mümkün değil."
    };
  }

  const sunrise = searchSunrise(location, sunset, 2);

  if (sunrise === null) {
    return {
      start: sunset,
      end: sunset + 12 * 3600000,
      status: "polar-night",
      message: "Gün batımından sonra gün doğumu bulunamadı. Pencere 12 saatle sınırlandı."
    };
  }

  return { start: sunset, end: sunrise, status: "normal", message: null };
}

function observeBody(
  body: PlanetBody,
  observer: Astronomy.Observer,
  start: number,
  end: number,
  darknessByTime: ReadonlyMap<number, boolean>
): BodyObservation {
  const samples = sampleBody(body, observer, start, end, darknessByTime);
  const intervals = buildIntervals(samples);
  const best = samples.reduce<BodySample | null>((currentBest, sample) => {
    if (!sample.observable) {
      return currentBest;
    }

    if (currentBest === null || sample.altitude > currentBest.altitude) {
      return sample;
    }

    return currentBest;
  }, null);

  const riseSet = riseSetTimes(body, observer, start, end);
  const magnitude = apparentMagnitude(body, best?.time ?? (start + end) / 2);
  const moon = body === "Moon" ? moonDetails(best?.time ?? (start + end) / 2) : null;
  const threshold = altitudeThreshold(body);
  const firstInterval = intervals[0];
  const lastInterval = intervals[intervals.length - 1];

  const observation: BodyObservation = {
    body,
    observable: intervals.length > 0,
    reason: intervals.length > 0 ? null : noObservationReason(samples, threshold),
    intervals,
    windowStart: firstInterval ? firstInterval.start : null,
    windowEnd: lastInterval ? lastInterval.end : null,
    bestTime: best ? best.time : null,
    bestAltitude: best ? best.altitude : null,
    bestAzimuth: best ? best.azimuth : null,
    rise: riseSet.rise,
    set: riseSet.set,
    magnitude,
    equipment: equipment(body),
    lowOnHorizon: threshold === 5 && best !== null && best.altitude < 10,
    samples
  };

  if (moon !== null) {
    observation.phaseName = moon.name;
    observation.illuminatedPercent = moon.percent;
  }

  return observation;
}

function buildDarknessTimeline(location: LocationInfo, start: number, end: number): Map<number, boolean> {
  const result = new Map<number, boolean>();
  for (let time = start; time <= end; time += sampleStepMs) {
    result.set(time, isAstronomicallyDarkEnough(time, location));
  }
  return result;
}

function sampleBody(
  body: PlanetBody,
  observer: Astronomy.Observer,
  start: number,
  end: number,
  darknessByTime: ReadonlyMap<number, boolean>
): BodySample[] {
  const threshold = altitudeThreshold(body);
  const result: BodySample[] = [];

  for (let time = start; time <= end; time += sampleStepMs) {
    const position = horizonPosition(body, observer, time);
    result.push({
      time,
      altitude: position.altitude,
      azimuth: position.azimuth,
      observable: position.altitude >= threshold && darknessByTime.get(time) === true
    });
  }

  return result;
}

function buildIntervals(samples: BodySample[]): ObservationInterval[] {
  const intervals: ObservationInterval[] = [];
  let openStart: number | null = null;
  let previousTime: number | null = null;

  for (const sample of samples) {
    if (sample.observable && openStart === null) {
      openStart = sample.time;
    }

    if (!sample.observable && openStart !== null && previousTime !== null) {
      intervals.push({ start: openStart, end: previousTime });
      openStart = null;
    }

    previousTime = sample.time;
  }

  if (openStart !== null && previousTime !== null) {
    intervals.push({ start: openStart, end: previousTime });
  }

  return intervals.filter(interval => interval.end > interval.start);
}

function horizonPosition(body: PlanetBody, observer: Astronomy.Observer, time: number): { altitude: number; azimuth: number } {
  const date = new Date(time);
  const equator = Astronomy.Equator(toAstronomyBody(body), date, observer, true, true);
  const horizon = Astronomy.Horizon(date, observer, equator.ra, equator.dec, "normal");
  return { altitude: horizon.altitude, azimuth: horizon.azimuth };
}

function currentSky(observer: Astronomy.Observer, now: number): BodySampleWithBody[] {
  return bodies
    .map(body => {
      const position = horizonPosition(body, observer, now);
      return {
        body,
        time: now,
        altitude: position.altitude,
        azimuth: position.azimuth,
        observable: position.altitude > 0
      };
    })
    .filter(item => item.altitude > 0);
}

function riseSetTimes(body: PlanetBody, observer: Astronomy.Observer, start: number, end: number): { rise: number | null; set: number | null } {
  const limitDays = Math.max(1, (end - start) / 86400000 + 1);
  const riseResult = Astronomy.SearchRiseSet(toAstronomyBody(body), observer, 1, new Date(start - 6 * 3600000), limitDays + 1);
  const setResult = Astronomy.SearchRiseSet(toAstronomyBody(body), observer, -1, new Date(start - 6 * 3600000), limitDays + 1);

  return {
    rise: riseResult === null ? null : riseResult.date.getTime(),
    set: setResult === null ? null : setResult.date.getTime()
  };
}

function noObservationReason(samples: BodySample[], threshold: number): string {
  const everHighEnough = samples.some(sample => sample.altitude >= threshold);

  if (!everHighEnough) {
    return `Bu gece ${threshold} derece üzerine çıkmıyor.`;
  }

  return "Gökyüzü yeterince karanlıkken uygun yükseklikte değil.";
}

function toAstronomyBody(body: PlanetBody): Astronomy.Body {
  switch (body) {
    case "Mercury":
      return Astronomy.Body.Mercury;
    case "Venus":
      return Astronomy.Body.Venus;
    case "Mars":
      return Astronomy.Body.Mars;
    case "Jupiter":
      return Astronomy.Body.Jupiter;
    case "Saturn":
      return Astronomy.Body.Saturn;
    case "Uranus":
      return Astronomy.Body.Uranus;
    case "Neptune":
      return Astronomy.Body.Neptune;
    case "Moon":
      return Astronomy.Body.Moon;
  }
}

function equipment(body: PlanetBody): string {
  if (body === "Uranus") {
    return "Dürbün gerekir";
  }

  if (body === "Neptune") {
    return "Teleskop gerekir";
  }

  return "Çıplak göz";
}

function apparentMagnitude(body: PlanetBody, time: number): number | null {
  try {
    const illumination = Astronomy.Illumination(toAstronomyBody(body), new Date(time));
    return Math.round(illumination.mag * 10) / 10;
  } catch {
    return null;
  }
}

function moonDetails(time: number): { percent: number; name: string } {
  const illumination = Astronomy.Illumination(Astronomy.Body.Moon, new Date(time));
  const phaseAngle = Astronomy.MoonPhase(new Date(time));
  return { percent: Math.round(illumination.phase_fraction * 100), name: moonPhaseName(phaseAngle) };
}

export function moonPhaseName(angle: number): string {
  if (angle < 22.5 || angle >= 337.5) {
    return "Yeni Ay";
  }

  if (angle < 67.5) {
    return "Büyüyen hilal";
  }

  if (angle < 112.5) {
    return "İlk dördün";
  }

  if (angle < 157.5) {
    return "Büyüyen şişkin";
  }

  if (angle < 202.5) {
    return "Dolunay";
  }

  if (angle < 247.5) {
    return "Küçülen şişkin";
  }

  if (angle < 292.5) {
    return "Son dördün";
  }

  return "Küçülen hilal";
}

function emptyObservation(body: PlanetBody, reason: string): BodyObservation {
  return {
    body,
    observable: false,
    reason,
    intervals: [],
    windowStart: null,
    windowEnd: null,
    bestTime: null,
    bestAltitude: null,
    bestAzimuth: null,
    rise: null,
    set: null,
    magnitude: null,
    equipment: equipment(body),
    lowOnHorizon: false,
    samples: []
  };
}
