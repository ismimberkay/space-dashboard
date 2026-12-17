import { weatherCacheTtlMs } from "@/api/weather";
import type { CachedResult, WeatherData } from "../types";
import { cloudChartPoints } from "../utils/cloudChart";
import { ErrorState } from "./ErrorState";
import { EmptyState, PanelSkeleton, RefreshButton, SourceMetaBar } from "./PanelStates";
import { RetryNotice } from "./RetryNotice";

interface Props {
  weather: CachedResult<WeatherData>;
  start: number;
  end: number;
  loading: boolean;
  timezone: string;
  onRetry: () => void;
}

export function WeatherStrip({ weather, start, end, loading, timezone, onRetry }: Props) {
  const data = weather.data;
  const hours = data?.hours.filter(item => item.time >= start && item.time <= end) ?? [];
  const chartPoints = cloudChartPoints(hours, start, end, timezone);

  return (
    <div>
      <div className="panel-title mb-2">
        <div>
          <p className="eyebrow m-0">Hava durumu</p>
          <p className="muted m-0 text-xs">
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a>
          </p>
        </div>
        <RefreshButton
          idleLabel="Havayı yenile"
          forceLabel="Zorla yenile"
          loading={loading}
          retryAt={weather.retryAt}
          fetchedAt={weather.fetchedAt}
          ttlMs={weatherCacheTtlMs}
          stale={weather.stale}
          onRefresh={onRetry}
        />
      </div>

      <SourceMetaBar
        label="Son güncelleme"
        fetchedAt={weather.fetchedAt}
        ttlMs={weatherCacheTtlMs}
        stale={weather.stale}
        loading={loading}
        retryAt={weather.retryAt}
        timezone={timezone}
      />

      <RetryNotice retryAt={weather.retryAt} />

      {loading && !data ? (
        <PanelSkeleton label="Bulut tahmini yükleniyor." rows={2} />
      ) : !data ? (
        weather.error ? (
          <ErrorState title="Hava durumu" message={weather.error} variant="error" />
        ) : (
          <EmptyState
            title="Hava durumu verisi yok"
            description="Diğer astronomi hesapları çalışmaya devam eder; isterseniz havayı yenileyebilirsiniz."
          />
        )
      ) : (
        <>
          {weather.error && (
            <ErrorState
              title="Hava durumu"
              message={`${weather.error} Önbellekteki veri gösteriliyor.`}
              variant="warning"
            />
          )}
          {chartPoints.length > 0 && (
            <figure className="cloud-chart mt-3" aria-labelledby="cloud-chart-caption">
              <figcaption id="cloud-chart-caption" className="muted mb-2 text-xs">
                Saatlik model tahmini · {timezone} yerel saati · değer ve sütun bulut örtüsüdür; yerel ölçüm değildir
              </figcaption>
              <ol className="cloud-chart-grid">
                {chartPoints.map(point => (
                  <li key={point.time} className="cloud-hour">
                    <time className="cloud-hour-label" dateTime={new Date(point.time).toISOString()}>
                      {point.label}
                    </time>
                    <span className="cloud-hour-value">{point.cloudLabel}</span>
                    <span className="cloud-hour-track" aria-hidden="true">
                      <span style={{ height: `${point.cloudCover ?? 0}%` }} />
                    </span>
                    <span className="sr-only">{point.label}: bulut örtüsü {point.cloudLabel}</span>
                  </li>
                ))}
              </ol>
            </figure>
          )}
          {hours.length === 0 && (
            <p className="muted mb-0 mt-2 text-xs">Bu gece penceresi için saatlik bulut verisi bulunamadı.</p>
          )}
        </>
      )}
    </div>
  );
}
