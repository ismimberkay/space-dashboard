import * as satellite from "satellite.js";
import { readCache, resultFromCache, writeCache } from "./cache";
import { fetchJson, HttpError, retryAtFromError } from "./fetchJson";
import type { CachedResult, OmmRecord } from "../types";
import { isRecord, numberValue, stringValue } from "../utils/guards";

export const ommCacheTtlMs = 2 * 60 * 60 * 1000;
const key = "space-dashboard.iss-omm.v1";
let inFlight: Promise<CachedResult<OmmRecord>> | null = null;

export function fetchIssOmm(force: boolean): Promise<CachedResult<OmmRecord>> {
  if (inFlight) {
    return inFlight;
  }
  inFlight = fetchIssOmmInner(force).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function fetchIssOmmInner(force: boolean): Promise<CachedResult<OmmRecord>> {
  const cached = readCache(localStorage, key, isOmmRecord);
  if (!force && cached && Date.now() - cached.savedAt < ommCacheTtlMs) {
    return resultFromCache(cached, ommCacheTtlMs);
  }
  try {
    const raw = await fetchJson(issOmmEndpoint());
    const omm = parseOmmResponse(raw);
    satellite.json2satrec(omm as satellite.OMMJsonObjectV3);
    writeCache(localStorage, key, omm);
    return { data: omm, fetchedAt: Date.now(), fromCache: false, stale: false, error: null };
  } catch (error) {
    if (cached) {
      return {
        data: cached.data,
        fetchedAt: cached.savedAt,
        fromCache: true,
        stale: true,
        error: describeOmmError(error),
        retryAt: retryAtFromError(error)
      };
    }
    return {
      data: null,
      fetchedAt: null,
      fromCache: false,
      stale: false,
      error: describeOmmError(error),
      retryAt: retryAtFromError(error)
    };
  }
}

function describeOmmError(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.status === 429) {
      const suffix = error.retryAfterSeconds ? ` Retry-After: ${error.retryAfterSeconds} saniye.` : "";
      return `CelesTrak hız sınırı döndürdü.${suffix}`;
    }
    return `CelesTrak isteği HTTP ${error.status} ile başarısız oldu.`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "ISS yörünge elemanları alınamadı.";
}

function issOmmEndpoint(): string {
  const configured = import.meta.env.VITE_CELESTRAK_URL;
  if (typeof configured === "string" && configured.length > 0) {
    return configured;
  }
  return import.meta.env.DEV
    ? "/celestrak/NORAD/elements/gp.php?CATNR=25544&FORMAT=JSON"
    : "https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=JSON";
}

function parseOmmResponse(value: unknown): OmmRecord {
  const first = Array.isArray(value) ? value[0] : value;
  if (!isOmmRecord(first)) {
    throw new Error("CelesTrak OMM JSON beklenen biçimde değil.");
  }
  return first;
}

export function isOmmRecord(value: unknown): value is OmmRecord {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.OBJECT_NAME === "string" &&
    typeof value.OBJECT_ID === "string" &&
    typeof value.EPOCH === "string" &&
    typeof value.CLASSIFICATION_TYPE === "string" &&
    allNumbers(value, [
      "MEAN_MOTION",
      "ECCENTRICITY",
      "INCLINATION",
      "RA_OF_ASC_NODE",
      "ARG_OF_PERICENTER",
      "MEAN_ANOMALY",
      "EPHEMERIS_TYPE",
      "NORAD_CAT_ID",
      "ELEMENT_SET_NO",
      "REV_AT_EPOCH",
      "BSTAR",
      "MEAN_MOTION_DOT",
      "MEAN_MOTION_DDOT"
    ])
  );
}

function allNumbers(value: Record<string, unknown>, keys: string[]): boolean {
  return keys.every(item => numberValue(value[item]) !== null);
}

export function ommEpochAgeDays(omm: OmmRecord, now = Date.now()): number {
  const epoch = Date.parse(omm.EPOCH);
  if (!Number.isFinite(epoch)) {
    return Number.POSITIVE_INFINITY;
  }
  return (now - epoch) / 86400000;
}

export function ommAccuracyMessage(omm: OmmRecord): string | null {
  const age = ommEpochAgeDays(omm);
  if (age > 14) {
    return "Yörünge elemanları 14 günden eski. ISS geçiş tahmini güvenli olmadığı için durduruldu.";
  }
  if (age > 3) {
    return "Yörünge elemanları 3 günden eski. Geçiş zamanlarında hata artabilir.";
  }
  return null;
}
