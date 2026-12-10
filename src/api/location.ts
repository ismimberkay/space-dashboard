import { fetchJson, type FetchJsonOptions } from "./fetchJson";
import type { LocationInfo } from "../types";
import { arrayValue, isRecord, numberValue, stringValue } from "../utils/guards";
import { safeTimezone } from "../utils/time";

type LocationFetchOptions = Pick<FetchJsonOptions, "signal" | "timeoutMs">;

export async function searchCities(query: string, options: LocationFetchOptions = {}): Promise<LocationInfo[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=tr&format=json`;
  const raw = await fetchJson(url, options);
  if (!isRecord(raw)) {
    return [];
  }
  const results = arrayValue(raw.results) ?? [];
  return results.map(cityFromResult).filter((item): item is LocationInfo => item !== null);
}

export async function resolveTimezone(
  latitude: number,
  longitude: number,
  elevationMeters: number,
  name: string,
  source: "geolocation" | "manual",
  options: LocationFetchOptions = {}
): Promise<LocationInfo> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=cloud_cover&timezone=auto&timeformat=unixtime&forecast_days=1`;
  const raw = await fetchJson(url, options);
  if (!isRecord(raw)) {
    throw new Error("Open-Meteo timezone yanıtı beklenen biçimde değil.");
  }
  const timezone = safeTimezone(stringValue(raw.timezone) ?? "UTC");
  const elevation = numberValue(raw.elevation) ?? elevationMeters;
  return {
    name,
    latitude,
    longitude,
    elevationMeters: elevation,
    timezone,
    source
  };
}

function cityFromResult(value: unknown): LocationInfo | null {
  if (!isRecord(value)) {
    return null;
  }
  const name = stringValue(value.name);
  const latitude = numberValue(value.latitude);
  const longitude = numberValue(value.longitude);
  const timezone = stringValue(value.timezone);
  if (!name || latitude === null || longitude === null || !timezone) {
    return null;
  }
  const country = stringValue(value.country) ?? stringValue(value.country_code) ?? "";
  const admin = stringValue(value.admin1);
  const label = [name, admin, country].filter(Boolean).join(", ");
  return {
    name: label,
    latitude,
    longitude,
    elevationMeters: numberValue(value.elevation) ?? 0,
    timezone: safeTimezone(timezone),
    source: "city"
  };
}
