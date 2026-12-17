import { memo } from "react";
import { findNextLaunch, isExactLaunchPrecision } from "@/api/launches";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { glossary } from "@/content/glossary";
import type { CachedResult, IssPass, LaunchData, OmmRecord, PlanetReport, WeatherData } from "@/types";
import { canRefreshAll } from "@/utils/refresh";
import { cloudCoverNear, findMoon, observationCondition } from "@/utils/summary";
import { formatCloud, formatCountdown } from "@/utils/format";
import { formatDateTime, formatTime } from "@/utils/time";
import { InfoTooltip } from "./InfoTooltip";
import { InstrumentPanel } from "./InstrumentPanel";
import { RelativeAge } from "./RelativeAge";

interface Props {
  launches: CachedResult<LaunchData>;
  weather: CachedResult<WeatherData>;
  timezone: string;
  omm: CachedResult<OmmRecord>;
  planets: PlanetReport;
  visibleIssPasses: IssPass[];
  issLoading: boolean;
  launchLoading: boolean;
  ommLoading: boolean;
  weatherLoading: boolean;
  refreshAll: () => void;
  now: number;
  simpleMode: boolean;
}

export const SummaryPanel = memo(function SummaryPanel({
  launches,
  weather,
  timezone,
  omm,
  planets,
  visibleIssPasses,
  issLoading,
  launchLoading,
  ommLoading,
  weatherLoading,
  refreshAll,
  now,
  simpleMode
}: Props) {
  const launchList = launches.data?.launches ?? [];
  const nextLaunch = findNextLaunch(launchList, now);
  const nextLaunchTime = nextLaunch?.net ? Date.parse(nextLaunch.net) : null;
  const nextLaunchExact = nextLaunch ? isExactLaunchPrecision(nextLaunch.netPrecision) : false;
  const observable = planets.bodies.filter(item => item.observable).map(item => item.body);
  const cloud = cloudCoverNear(weather.data, now);
  const nextIss = visibleIssPasses.find(pass => pass.end > now) ?? null;
  const moon = findMoon(planets);

  const condition = observationCondition({
    tonightStatus: planets.tonight.status,
    cloudCover: cloud,
    observablePlanets: observable.length,
    visibleIssCount: visibleIssPasses.length
  });

  const anyLoading = launchLoading || ommLoading || weatherLoading;
  const refreshEnabled = canRefreshAll({
    now,
    sources: [
      { loading: launchLoading, retryAt: launches.retryAt },
      { loading: ommLoading, retryAt: omm.retryAt },
      { loading: weatherLoading, retryAt: weather.retryAt }
    ]
  });

  return (
    <InstrumentPanel className={simpleMode ? "summary summary-simple" : "summary"} aria-labelledby="summary-title">
      <div className="summary-header">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow m-0">{simpleMode ? "Basit görünüm" : "Bu gece"}</p>
            <span className={`status-pill ${condition.tone}`}>{condition.label}</span>
          </div>
          <h2 id="summary-title" className="mt-1 mb-0">Şu an ne gözlemleyebilirim?</h2>
          <p className="muted mt-1 mb-0 text-sm">{condition.detail}</p>
        </div>

        <div className="summary-actions">
          <div className="summary-freshness" aria-label="Kaynak güncellik özeti">
            <FreshnessChip label="Fırlatma" fetchedAt={launches.fetchedAt} stale={launches.stale} loading={launchLoading} />
            <FreshnessChip label="ISS" fetchedAt={omm.fetchedAt} stale={omm.stale} loading={ommLoading} />
            <FreshnessChip label="Hava" fetchedAt={weather.fetchedAt} stale={weather.stale} loading={weatherLoading} />
          </div>
          <GlassButton
            size="sm"
            onClick={refreshAll}
            disabled={!refreshEnabled}
            title="Hız sınırında olmayan tüm veri kaynaklarını şimdi yeniler."
          >
            {anyLoading ? "Yenileniyor…" : "Tümünü yenile"}
          </GlassButton>
        </div>
      </div>

      <div className="summary-grid mt-4">
        <div className="summary-tile summary-tile-primary">
          <span className="summary-label">
            Sonraki ISS geçişi
            <InfoTooltip content={glossary.issPass} />
          </span>
          <strong className="summary-value summary-value-hero">
            {ommLoading && !omm.data
              ? "Yükleniyor…"
              : !omm.data
                ? "Yörünge yok"
                : issLoading
                  ? "Hesaplanıyor…"
                  : nextIss
                    ? `${formatDateTime(nextIss.start, timezone)}`
                    : "Görünür geçiş yok"}
          </strong>
          <small className="summary-meta">
            {nextIss
              ? `Tepe ${Math.round(nextIss.maxElevation)}°${nextIss.visibleStart !== null && nextIss.visibleEnd !== null ? ` · görünür ${formatTime(nextIss.visibleStart, timezone)}-${formatTime(nextIss.visibleEnd, timezone)}` : ""}`
              : omm.data && !issLoading
                ? "7 gün içinde görünür geçiş bulunamadı"
                : omm.data
                  ? "7 günlük tahmin hazırlanıyor"
                  : omm.error ?? "CelesTrak verisi bekleniyor"}
          </small>
        </div>

        <div className="summary-tile summary-tile-primary">
          <span className="summary-label">
            Sonraki fırlatma
            <InfoTooltip content={glossary.netPrecision} />
          </span>
          <strong className="summary-value summary-value-hero">
            {launchLoading && launchList.length === 0 ? "Yükleniyor…" : nextLaunch ? nextLaunch.name : "Veri yok"}
          </strong>
          <small className="summary-meta">
            {nextLaunchTime !== null && nextLaunchExact
              ? `${formatDateTime(nextLaunchTime, timezone)} · ${formatCountdown(nextLaunchTime, now)}`
              : nextLaunch?.net
                ? `${nextLaunch.netPrecision} · kesin saat yok`
                : launches.error ?? "Bekleniyor"}
          </small>
        </div>

        <div className="summary-tile">
          <span className="summary-label">Görülebilecek gezegenler</span>
          <strong className="summary-value">{observable.length}</strong>
          <small className="summary-meta">{observable.length ? observable.join(", ") : "Bu gece uygun değil"}</small>
        </div>

        <div className="summary-tile">
          <span className="summary-label">
            Bulut oranı
            <InfoTooltip content={glossary.cloudCover} />
          </span>
          <strong className="summary-value">
            {weatherLoading && !weather.data ? "Yükleniyor…" : formatCloud(cloud)}
          </strong>
          <small className="summary-meta">
            {weather.error && !weather.data ? weather.error : "Weather data by Open-Meteo.com"}
          </small>
        </div>

        {simpleMode && moon && moon.illuminatedPercent !== undefined && (
          <div className="summary-tile">
            <span className="summary-label">
              Ay evresi
              <InfoTooltip content={glossary.moonPhase} />
            </span>
            <strong className="summary-value">{moon.phaseName ?? "Bilinmiyor"}</strong>
            <small className="summary-meta">%{moon.illuminatedPercent} aydınlık</small>
          </div>
        )}
      </div>

      {simpleMode && (
        <p className="muted mt-3 mb-0 text-sm">
          Teknik tablolar, gökyüzü haritaları ve geçiş listeleri gizli. Detaylı görünüm için “Basit mod” anahtarını kapatın.
        </p>
      )}
    </InstrumentPanel>
  );
});

function FreshnessChip({
  label,
  fetchedAt,
  stale,
  loading
}: {
  label: string;
  fetchedAt: number | null;
  stale: boolean;
  loading: boolean;
}) {
  const dotClass = loading
    ? "freshness-dot loading"
    : fetchedAt === null || stale
      ? "freshness-dot warn"
      : "freshness-dot ok";

  return (
    <span className="freshness-chip">
      <span className={dotClass} aria-hidden="true" />
      <span>{label}:</span>
      <span className="mono">
        {loading ? "…" : fetchedAt === null ? "yok" : <RelativeAge timestamp={fetchedAt} />}
      </span>
    </span>
  );
}
