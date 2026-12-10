import type { CachedResult } from "../types";

export interface StoredCache<T> {
  savedAt: number;
  data: T;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const maxFutureSkewMs = 5 * 60 * 1000;

export function readCache<T>(storage: StorageLike, key: string, guard: (value: unknown) => value is T): StoredCache<T> | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      safeRemove(storage, key);
      return null;
    }
    const savedAt = parsed.savedAt;
    const data = parsed.data;
    if (!isValidTimestamp(savedAt) || !guard(data)) {
      safeRemove(storage, key);
      return null;
    }
    return { savedAt, data };
  } catch {
    safeRemove(storage, key);
    return null;
  }
}

export function writeCache<T>(storage: StorageLike, key: string, data: T): boolean {
  const value: StoredCache<T> = { savedAt: Date.now(), data };
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function cacheAge(savedAt: number | null, now = Date.now()): number | null {
  if (savedAt === null || !Number.isFinite(savedAt)) {
    return null;
  }
  return Math.max(0, now - savedAt);
}

export function isFresh(savedAt: number, ttlMs: number, now = Date.now()): boolean {
  if (!Number.isFinite(savedAt) || savedAt > now + maxFutureSkewMs) {
    return false;
  }
  const age = now - savedAt;
  return age >= 0 && age < ttlMs;
}

export function resultFromCache<T>(cache: StoredCache<T>, ttlMs: number): CachedResult<T> {
  return {
    data: cache.data,
    fetchedAt: cache.savedAt,
    fromCache: true,
    stale: !isFresh(cache.savedAt, ttlMs),
    error: null
  };
}

function isValidTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= Date.now() + maxFutureSkewMs;
}

function safeRemove(storage: StorageLike, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Cache cleanup must never break the application.
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
