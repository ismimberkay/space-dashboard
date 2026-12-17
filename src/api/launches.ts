import { readCache, resultFromCache, writeCache } from "./cache";
import { fetchJson, HttpError, retryAtFromError } from "./fetchJson";
import type { CachedResult, LaunchData, LaunchItem, LaunchStatus } from "../types";
import { arrayValue, isRecord, numberValue, stringValue } from "../utils/guards";

export const launchCacheTtlMs = 30 * 60 * 1000;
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
  if (!force && cached && Date.now() - cached.savedAt < launchCacheTtlMs) {
    return resultFromCache(cached, launchCacheTtlMs);
  }
  try {
    const host = import.meta.env.VITE_USE_LL_DEV === "true" ? "https://lldev.thespacedevs.com" : "https://ll.thespacedevs.com";
    const raw = await fetchJson(`${host}/2.3.0/launches/upcoming/?limit=20&mode=normal&format=json`);
    const parsed = mergeKnownWebcasts(parseLaunchResponse(raw), cached?.data.launches ?? []);
    const withWebcast = await withNextWebcast(parsed, host);
    const data: LaunchData = { launches: withWebcast, fetchedAt: Date.now() };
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

export function parseLaunchResponse(value: unknown): LaunchItem[] {
  if (!isRecord(value) || !Array.isArray(value.results)) {
    throw new Error("Launch Library 2 yanıtı beklenen biçimde değil.");
  }
  const results = value.results as unknown[];
  const parsed = results.map(parseLaunch).filter((item): item is LaunchItem => item !== null);
  if (results.length > 0 && parsed.length === 0) {
    throw new Error("Launch Library 2 yanıtındaki kayıtlar tanınamadı.");
  }
  return parsed;
}

export function findNextLaunch(launches: LaunchItem[], now: number): LaunchItem | undefined {
  return launches.find(item => item.net !== null && Date.parse(item.net) > now);
}

export function launchNeedingWebcast(launches: LaunchItem[], now: number): LaunchItem | undefined {
  const next = findNextLaunch(launches, now);
  return next && next.webcastUrl === null ? next : undefined;
}

export const webcastLookupCooldownMs = 6 * 60 * 60 * 1000;
const webcastLookupAttempts = new Map<string, number>();

export function shouldAttemptWebcastLookup(
  lastAttemptAt: number | undefined,
  now: number,
  cooldownMs = webcastLookupCooldownMs
): boolean {
  return lastAttemptAt === undefined || now - lastAttemptAt >= cooldownMs;
}

export function mergeKnownWebcasts(launches: LaunchItem[], known: LaunchItem[]): LaunchItem[] {
  const webcastsById = new Map(
    known.filter(item => item.webcastUrl !== null).map(item => [item.id, item.webcastUrl] as const)
  );
  return launches.map(item => (
    item.webcastUrl === null
      ? { ...item, webcastUrl: webcastsById.get(item.id) ?? null }
      : item
  ));
}

async function withNextWebcast(launches: LaunchItem[], host: string): Promise<LaunchItem[]> {
  const now = Date.now();
  const target = launchNeedingWebcast(launches, now);
  if (!target) {
    return launches;
  }
  if (!shouldAttemptWebcastLookup(webcastLookupAttempts.get(target.id), now)) {
    return launches;
  }
  webcastLookupAttempts.set(target.id, now);
  try {
    const detail = await fetchJson(`${host}/2.3.0/launches/${encodeURIComponent(target.id)}/?format=json`);
    const webcastUrl = webcastUrlFromDetail(detail);
    if (!webcastUrl) {
      return launches;
    }
    return launches.map(item => (item.id === target.id ? { ...item, webcastUrl } : item));
  } catch {
    return launches;
  }
}

function webcastUrlFromDetail(value: unknown): string | null {
  if (!isRecord(value)) {
    return null;
  }
  const videos = arrayValue(value.vid_urls) ?? arrayValue(value.vidURLs) ?? [];
  const firstVideo = videos.find(isRecord);
  return firstVideo ? stringValue(firstVideo.url) : null;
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
  const vidUrls = arrayValue(value.vidURLs) ?? arrayValue(value.vid_urls) ?? [];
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
    webcastUrl: videoUrl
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