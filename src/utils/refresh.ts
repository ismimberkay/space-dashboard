export type SourceFreshnessStatus = "missing" | "stale" | "fresh";

export interface SourceRefreshInput {
  fetchedAt: number | null;
  ttlMs: number;
  stale: boolean;
  retryAt?: number | undefined;
  now?: number;
}

export interface SourceRefreshState {
  status: SourceFreshnessStatus;
  retryActive: boolean;
  freshWindowRemainingMs: number;
  minutesUntilRecommended: number;
}

export function sourceRefreshState({
  fetchedAt,
  ttlMs,
  stale,
  retryAt,
  now = Date.now()
}: SourceRefreshInput): SourceRefreshState {
  const retryActive = typeof retryAt === "number" && retryAt > now;
  if (fetchedAt === null) {
    return {
      status: "missing",
      retryActive,
      freshWindowRemainingMs: 0,
      minutesUntilRecommended: 0
    };
  }
  const expiresAt = fetchedAt + ttlMs;
  const freshWindowRemainingMs = Math.max(0, expiresAt - now);
  const status: SourceFreshnessStatus = stale || freshWindowRemainingMs === 0 ? "stale" : "fresh";
  const minutesUntilRecommended = status === "fresh" ? Math.max(1, Math.ceil(freshWindowRemainingMs / 60000)) : 0;
  return {
    status,
    retryActive,
    freshWindowRemainingMs,
    minutesUntilRecommended
  };
}

export interface RefreshAllSource {
  loading: boolean;
  retryAt?: number | undefined;
}

export function isSourceRefreshable(source: RefreshAllSource, now = Date.now()): boolean {
  const retryActive = typeof source.retryAt === "number" && source.retryAt > now;
  return !source.loading && !retryActive;
}

export function canRefreshAll({
  sources,
  now = Date.now()
}: {
  sources: RefreshAllSource[];
  now?: number;
}): boolean {
  return sources.some(source => isSourceRefreshable(source, now));
}
