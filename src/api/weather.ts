import { readCache, resultFromCache, writeCache } from "./cache";
import { fetchJson, HttpError, retryAtFromError } from "./fetchJson";
import type { CachedResult, LocationInfo, WeatherData, WeatherHour } from "../types";
import { arrayValue, isRecord, numberValue, stringValue } from "../utils/guards";
import { isValidTimezone, safeTimezone } from "../utils/time";

export const weatherCacheTtlMs = 60 * 60 * 1000;

export interface FetchWeatherOptions {
  signal?: AbortSignal;
  force?: boolean;
}

export async function fetchWeather(location: LocationInfo, options: FetchWeatherOptions = {}): Promise<CachedResult<WeatherData>> {
  const key = cacheKey(location);
  const cached = readCache(localStorage, key, isWeatherData);
  if (!options.force && cached && Date.now() - cached.savedAt < weatherCacheTtlMs) {
    return resultFromCache(cached, weatherCacheTtlMs);
  }
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high&timezone=auto&timeformat=unixtime&forecast_days=7`;
    const raw = await fetchJson(url, { signal: options.signal });
    const data = parseWeather(raw);
    writeCache(localStorage, key, data);
    pruneWeatherCaches(key);
    return { data, fetchedAt: Date.now(), fromCache: false, stale: false, error: null };
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    if (cached) {
      return {
        data: cached.data,
        fetchedAt: cached.savedAt,
        fromCache: true,
        stale: true,
        error: describeWeatherError(error),
        retryAt: retryAtFromError(error)
      };
    }
    return {
      data: null,
      fetchedAt: null,
      fromCache: false,
      stale: false,
      error: describeWeatherError(error),
      retryAt: retryAtFromError(error)
    };
  }
}

function describeWeatherError(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.status === 429) {
      const suffix = error.retryAfterSeconds ? ` Retry-After: ${error.retryAfterSeconds} saniye.` : "";
      return `Open-Meteo hız sınırı döndürdü.${suffix}`;
    }
    return `Open-Meteo isteği HTTP ${error.status} ile başarısız oldu.`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Hava durumu alınamadı.";
}

function pruneWeatherCaches(currentKey: string): void {
  try {
    const staleKeys: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const itemKey = localStorage.key(index);
      if (itemKey && itemKey.startsWith("space-dashboard.weather.") && itemKey !== currentKey) {
        staleKeys.push(itemKey);
      }
    }
    staleKeys.forEach(itemKey => localStorage.removeItem(itemKey));
  } catch {
    // Storage may be unavailable.
  }
}

function cacheKey(location: LocationInfo): string {
  return `space-dashboard.weather.${location.latitude.toFixed(2)}.${location.longitude.toFixed(2)}.v1`;
}

export function parseWeather(value: unknown): WeatherData {
  if (!isRecord(value) || !isRecord(value.hourly)) {
    throw new Error("Open-Meteo yanıtı beklenen biçimde değil.");
  }
  const time = arrayValue(value.hourly.time) ?? [];
  const cloud = arrayValue(value.hourly.cloud_cover) ?? [];
  const low = arrayValue(value.hourly.cloud_cover_low) ?? [];
  const mid = arrayValue(value.hourly.cloud_cover_mid) ?? [];
  const high = arrayValue(value.hourly.cloud_cover_high) ?? [];
  const hours: WeatherHour[] = time
    .map((entry, index) => {
      const seconds = numberValue(entry);
      if (seconds === null) {
        return null;
      }
      return {
        time: seconds * 1000,
        cloudCover: normalizeCloud(cloud[index]),
        low: normalizeCloud(low[index]),
        mid: normalizeCloud(mid[index]),
        high: normalizeCloud(high[index])
      };
    })
    .filter((item): item is WeatherHour => item !== null);
  return {
    timezone: safeTimezone(stringValue(value.timezone) ?? "UTC"),
    elevationMeters: numberValue(value.elevation) ?? 0,
    hours,
    fetchedAt: Date.now()
  };
}

function normalizeCloud(value: unknown): number | null {
  const number = numberValue(value);
  if (number === null) {
    return null;
  }
  return Math.min(100, Math.max(0, number));
}

export function isWeatherData(value: unknown): value is WeatherData {
  if (!isRecord(value)) {
    return false;
  }
  return (
    isValidTimezone(value.timezone) &&
    numberValue(value.elevationMeters) !== null &&
    numberValue(value.fetchedAt) !== null &&
    Array.isArray(value.hours) &&
    value.hours.every(isWeatherHour)
  );
}

function isWeatherHour(value: unknown): value is WeatherHour {
  if (!isRecord(value) || numberValue(value.time) === null) {
    return false;
  }
  return [value.cloudCover, value.low, value.mid, value.high].every(item => item === null || normalizeCloud(item) !== null);
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
