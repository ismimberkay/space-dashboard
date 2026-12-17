import type { IssPass } from "../types";

export const defaultLeadMs = 10 * 60 * 1000;

export interface PlannedAlert {
  passId: string;
  visibleStart: number;
  fireAt: number;
  title: string;
  body: string;
}

/**
 * Bildirim gönderilecek bir sonraki görünür geçişi seçer.
 * Geçmiş geçişler, görünür bölümü olmayan geçişler ve bildirim zamanı
 * geçmiş olan geçişler atlanır.
 */
export function nextAlert(
  passes: IssPass[],
  now: number,
  leadMs: number = defaultLeadMs,
  formatClock: (time: number) => string = time => new Date(time).toISOString().slice(11, 16)
): PlannedAlert | null {
  const candidates = passes
    .filter(pass => pass.hasVisibleSegment && pass.visibleStart !== null)
    .map(pass => ({ pass, visibleStart: pass.visibleStart as number }))
    .filter(entry => entry.visibleStart - leadMs > now)
    .sort((left, right) => left.visibleStart - right.visibleStart);

  const first = candidates[0];
  if (!first) {
    return null;
  }

  const minutes = Math.round(leadMs / 60000);
  return {
    passId: first.pass.id,
    visibleStart: first.visibleStart,
    fireAt: first.visibleStart - leadMs,
    title: `ISS ${minutes} dakika sonra görünür olacak`,
    body: `${formatClock(first.visibleStart)} · tepe ${Math.round(first.pass.maxElevation)}°`
  };
}

/** setTimeout 32 bitlik sınırı aşarsa hemen tetiklenir; uzun beklemeler parçalanır. */
export const maxTimeoutMs = 2_147_483_000;

export function timeoutStepMs(fireAt: number, now: number): number {
  return Math.min(Math.max(0, fireAt - now), maxTimeoutMs);
}
