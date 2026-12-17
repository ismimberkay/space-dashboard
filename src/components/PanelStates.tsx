import { memo, useState } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { useInterval } from "@/hooks/useInterval";
import { sourceRefreshState } from "@/utils/refresh";
import { formatTime } from "@/utils/time";
import { RelativeAge } from "./RelativeAge";

export function PanelSkeleton({ label = "Veriler yükleniyor", rows = 3 }: { label?: string; rows?: number }) {
  return (
    <div className="panel-skeleton mt-3" role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={index === 0 ? "skeleton-line wide" : "skeleton-line"} />
      ))}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="notice empty-state mt-3" role="status">
      <strong className="empty-state-title">{title}</strong>
      <p className="mb-0 mt-1 text-sm">{description}</p>
    </div>
  );
}

export const SourceMetaBar = memo(function SourceMetaBar({
  label,
  fetchedAt,
  ttlMs,
  stale,
  loading,
  retryAt,
  timezone,
  extra
}: {
  label: string;
  fetchedAt: number | null;
  ttlMs: number;
  stale: boolean;
  loading: boolean;
  retryAt?: number | undefined;
  timezone: string;
  extra?: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), 30000);
  const state = sourceRefreshState({ fetchedAt, ttlMs, stale, retryAt, now });

  const badge = loading
    ? { className: "status-pill loading", text: "Güncelleniyor" }
    : state.retryActive
      ? { className: "status-pill warn", text: "Hız sınırı" }
      : state.status === "missing"
        ? { className: "status-pill low", text: "Veri yok" }
        : state.status === "stale"
          ? { className: "status-pill warn", text: "Bayat · önbellek" }
          : { className: "status-pill good", text: "Taze" };

  return (
    <div className="source-meta-bar">
      <span className="muted text-sm">
        {label}:{" "}
        {fetchedAt !== null ? (
          <>
            <RelativeAge timestamp={fetchedAt} /> önce{" "}
            <span className="mono">({formatTime(fetchedAt, timezone)})</span>
          </>
        ) : (
          "henüz yok"
        )}
        {extra ? ` · ${extra}` : ""}
      </span>
      <span className={badge.className}>{badge.text}</span>
    </div>
  );
});

export const RefreshButton = memo(function RefreshButton({
  idleLabel = "Yenile",
  forceLabel = "Zorla yenile",
  loading,
  retryAt,
  fetchedAt,
  ttlMs,
  stale,
  onRefresh,
  size = "sm"
}: {
  idleLabel?: string;
  forceLabel?: string;
  loading: boolean;
  retryAt: number | undefined;
  fetchedAt: number | null;
  ttlMs: number;
  stale: boolean;
  onRefresh: () => void;
  size?: "sm" | "md";
}) {
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), 30000);
  const state = sourceRefreshState({ fetchedAt, ttlMs, stale, retryAt, now });

  const isFresh = state.status === "fresh";
  const label = loading
    ? "Yenileniyor…"
    : isFresh
      ? forceLabel
      : idleLabel;

  const title = state.retryActive
    ? "Servis geçici olarak sınırlandı; bekleme süresi dolunca tekrar deneyin."
    : isFresh
      ? `Önbellek taze (önerilen bekleme ${state.minutesUntilRecommended} dk). Tıklarsanız yeni API isteği gönderilir.`
      : "Veriyi şimdi yeniden çek";

  return (
    <GlassButton
      size={size}
      onClick={onRefresh}
      disabled={loading || state.retryActive}
      title={title}
    >
      {label}
    </GlassButton>
  );
});
