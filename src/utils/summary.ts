import type { BodyObservation, PlanetReport, TonightWindow, WeatherData } from "../types";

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

export interface ObservationCondition {
  tone: "good" | "mid" | "low";
  label: string;
  detail: string;
}

export function observationCondition({
  tonightStatus,
  cloudCover,
  observablePlanets,
  visibleIssCount
}: {
  tonightStatus: TonightWindow["status"];
  cloudCover: number | null;
  observablePlanets: number;
  visibleIssCount: number;
}): ObservationCondition {
  if (tonightStatus === "polar-day") {
    return {
      tone: "low",
      label: "Gece penceresi yok",
      detail: "Güneş ufkun altına yeterince inmiyor."
    };
  }
  if (cloudCover !== null && cloudCover >= 75) {
    return {
      tone: "low",
      label: "Yoğun bulutlu",
      detail: `%${Math.round(cloudCover)} bulut örtüsü gözlemi zorlaştırıyor.`
    };
  }
  if (cloudCover !== null && cloudCover >= 40) {
    return {
      tone: "mid",
      label: "Parçalı bulutlu",
      detail: `%${Math.round(cloudCover)} bulut; açık aralıklarda ${observablePlanets} gezegen gözlenebilir.`
    };
  }
  if (observablePlanets > 0 || visibleIssCount > 0) {
    return {
      tone: "good",
      label: "Gözleme uygun",
      detail: cloudCover === null
        ? `${observablePlanets} gezegen ve ${visibleIssCount} görünür ISS geçişi hesaplandı.`
        : `%${Math.round(cloudCover)} bulut ile ${observablePlanets} gezegen ve ${visibleIssCount} görünür ISS geçişi.`
    };
  }
  return {
    tone: "mid",
    label: "Sınırlı hedef",
    detail: "Bu pencere için görünür ISS geçişi veya parlak gezegen yok."
  };
}
