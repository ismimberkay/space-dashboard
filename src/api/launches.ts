import { readCache, resultFromCache, writeCache } from "./cache";
import { fetchJson, HttpError } from "./fetchJson";
import type { CachedResult, LaunchData, LaunchItem, LaunchStatus } from "../types";
import { arrayValue, isRecord, numberValue, stringValue } from "../utils/guards";

const ttlMs = 30 * 60 * 1000;
const key = "space-dashboard.launches.v1";
let inFlight: Promise<CachedResult<LaunchData>> | null = null;

export function fetchLaunches(force: boolean): Promise<CachedResult<LaunchData>> {
  if (inFlight) {
    return inFlight;
  }
  inFlight = fetchLaunchesInner(force).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function fetchLaunchesInner(force: boolean): Promise<CachedResult<LaunchData>> {
  const cached = readCache(localStorage, key, isLaunchData);
  if (!force && cached && Date.now() - cached.savedAt < ttlMs) {
    return resultFromCache(cached, ttlMs);
  }
  try {
    const host = import.meta.env.VITE_USE_LL_DEV === "true" ? "https://lldev.thespacedevs.com" : "https://ll.thespacedevs.com";
    const raw = await fetchJson(`${host}/2.3.0/launches/upcoming/?limit=20&mode=normal&format=json`);
    const parsed = parseLaunchResponse(raw);
    const data: LaunchData = { launches: parsed, fetchedAt: Date.now() };
    writeCache(localStorage, key, data);
    return { data, fetchedAt: Date.now(), fromCache: false, stale: false, error: null };
  } catch (error) {
    if (cached) {
      return {
        data: cached.data,
        fetchedAt: cached.savedAt,
        fromCache: true,
        stale: true,
        error: describeLaunchError(error),
        retryAt: retryAtFromError(error)
      };
    }
    return {
      data: null,
      fetchedAt: null,
      fromCache: false,
      stale: false,
      error: describeLaunchError(error),
      retryAt: retryAtFromError(error)
    };
  }
}

function retryAtFromError(error: unknown): number | undefined {
  if (!(error instanceof HttpError) || error.retryAfterSeconds === null) {
    return undefined;
  }
  return Date.now() + error.retryAfterSeconds * 1000;
}

function describeLaunchError(error: unknown): string {
  if (error instanceof HttpError && error.status === 429) {
    const suffix = error.retryAfterSeconds ? ` Retry-After: ${error.retryAfterSeconds} saniye.` : "";
    return `Launch Library 2 hız sınırı döndürdü.${suffix}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Fırlatma verisi alınamadı.";
}

function parseLaunchResponse(value: unknown): LaunchItem[] {
  if (!isRecord(value)) {
    return [];
  }
  const results = arrayValue(value.results) ?? [];
  return results.map(parseLaunch).filter((item): item is LaunchItem => item !== null);
}

function parseLaunch(value: unknown): LaunchItem | null {
  if (!isRecord(value)) {
    return null;
  }
  const id = stringValue(value.id);
  const name = stringValue(value.name);
  if (!id || !name) {
    return null;
  }
  const status = parseStatus(value.status);
  const mission = isRecord(value.mission) ? value.mission : null;
  const pad = isRecord(value.pad) ? value.pad : null;
  const location = pad && isRecord(pad.location) ? pad.location : null;
  const rocket = isRecord(value.rocket) ? value.rocket : null;
  const rocketConfig = rocket && isRecord(rocket.configuration) ? rocket.configuration : null;
  const lsp = isRecord(value.launch_service_provider) ? value.launch_service_provider : null;
  const orbit = mission && isRecord(mission.orbit) ? mission.orbit : null;
  const image = isRecord(value.image) ? value.image : null;
  const webcast = isRecord(value.webcast_live) ? value.webcast_live : null;
  const vidUrls = arrayValue(value.vidURLs) ?? [];
  const firstVideo = vidUrls.find(isRecord);
  const videoUrl = firstVideo ? stringValue(firstVideo.url) : null;

  return {
    id,
    name,
    provider: stringValue(lsp?.name) ?? "Bilinmiyor",
    rocket: stringValue(rocketConfig?.full_name) ?? stringValue(rocketConfig?.name) ?? "Bilinmiyor",
    pad: stringValue(pad?.name) ?? "Bilinmiyor",
    country: stringValue(location?.country_code) ?? stringValue(location?.name) ?? "Bilinmiyor",
    net: stringValue(value.net),
    netPrecision: parsePrecision(value.net_precision),
    status,
    orbit: stringValue(orbit?.name),
    missionDescription: stringValue(mission?.description),
    imageUrl: stringValue(image?.image_url),
    webcastUrl: stringValue(webcast?.url) ?? videoUrl
  };
}

function parseStatus(value: unknown): LaunchStatus {
  if (!isRecord(value)) {
    return { id: 0, name: "Bilinmiyor", abbrev: "N/A", description: "Durum alanı eksik." };
  }
  return {
    id: numberValue(value.id) ?? 0,
    name: stringValue(value.name) ?? "Bilinmiyor",
    abbrev: stringValue(value.abbrev) ?? "N/A",
    description: stringValue(value.description) ?? "Durum açıklaması yok."
  };
}

function parsePrecision(value: unknown): string {
  if (!isRecord(value)) {
    return "Unknown";
  }
  return stringValue(value.name) ?? stringValue(value.abbrev) ?? "Unknown";
}

export function isLaunchData(value: unknown): value is LaunchData {
  if (!isRecord(value) || numberValue(value.fetchedAt) === null || !Array.isArray(value.launches)) {
    return false;
  }
  return value.launches.every(isLaunchItem);
}

function isLaunchItem(value: unknown): value is LaunchItem {
  if (!isRecord(value) || !isRecord(value.status)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.provider === "string" &&
    typeof value.rocket === "string" &&
    typeof value.pad === "string" &&
    typeof value.country === "string" &&
    (value.net === null || typeof value.net === "string") &&
    typeof value.netPrecision === "string" &&
    typeof value.status.id === "number" &&
    typeof value.status.name === "string" &&
    typeof value.status.abbrev === "string" &&
    typeof value.status.description === "string" &&
    (value.orbit === null || typeof value.orbit === "string") &&
    (value.missionDescription === null || typeof value.missionDescription === "string") &&
    (value.imageUrl === null || typeof value.imageUrl === "string") &&
    (value.webcastUrl === null || typeof value.webcastUrl === "string")
  );
}

export function isExactLaunchPrecision(precision: string): boolean {
  const normalized = precision.toLowerCase();
  return normalized.includes("second") || normalized.includes("minute") || normalized.includes("hour");
}