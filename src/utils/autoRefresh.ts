export const minAutoRefreshDelayMs = 1000;

export interface AutoRefreshDelayInput {
  now: number;
  lastRunAt: number;
  intervalMs: number;
  retryAt?: number | undefined;
}

export function nextAutoRefreshDelay({ now, lastRunAt, intervalMs, retryAt }: AutoRefreshDelayInput): number {
  const intervalDelay = Math.max(0, lastRunAt + intervalMs - now);
  const retryDelay = typeof retryAt === "number" && retryAt > now ? retryAt - now : 0;
  return Math.max(minAutoRefreshDelayMs, intervalDelay, retryDelay);
}

export interface AutoRefreshGateInput {
  visibility: DocumentVisibilityState;
  now: number;
  retryAt?: number | undefined;
}

export function canAutoRefresh({ visibility, now, retryAt }: AutoRefreshGateInput): boolean {
  if (visibility !== "visible") {
    return false;
  }
  return !(typeof retryAt === "number" && retryAt > now);
}
