import { memo, useMemo, useState } from "react";
import { ommAccuracyMessage, ommCacheTtlMs } from "@/api/omm";
import { currentIssState, qualityLabel } from "@/astro/iss";
import { glossary } from "@/content/glossary";
import { useInterval } from "@/hooks/useInterval";
import type { CachedResult, IssPass, OmmRecord } from "@/types";
import { compassDirection } from "@/utils/direction";
import { formatAngle, formatCloud, formatDuration } from "@/utils/format";
import { formatDateOnly, formatTime } from "@/utils/time";
import { bestVisiblePass } from "@/utils/issPresentation";
import { ErrorState } from "./ErrorState";
import { InfoTooltip } from "./InfoTooltip";
import { InstrumentPanel } from "./InstrumentPanel";
import { LiteSwitch } from "./LiteSwitch";
import { EmptyState, PanelSkeleton, RefreshButton, SourceMetaBar } from "./PanelStates";
import { RelativeAge } from "./RelativeAge";
import { RetryNotice } from "./RetryNotice";
import { IssPolarChart } from "./SkyCharts";

interface Props {
  omm: CachedResult<OmmRecord>;
  passes: IssPass[];
  visiblePasses: IssPass[];
  passesLoading: boolean;
  passesError: string | null;
  tooOld: boolean;
  loading: boolean;
  refresh: () => void;
  timezone: string;
}

export const IssPanel = memo(function IssPanel({ omm, passes, visiblePasses, passesLoading, passesError, tooOld, loading, refresh, timezone }: Props) {
  const [showAll, setShowAll] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const displayed = showAll ? passes : visiblePasses;
  const firstThreePasses = useMemo(() => passes.slice(0, 3), [passes]);
  const recommended = useMemo(() => bestVisiblePass(visiblePasses), [visiblePasses]);

  const selected = useMemo(() => {
    return displayed.find(item => item.id === selectedId) ?? recommended ?? displayed[0] ?? null;
  }, [displayed, selectedId, recommended]);

  const accuracy = omm.data ? ommAccuracyMessage(omm.data) : null;

  return (
    <InstrumentPanel aria-labelledby="iss-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">ISS</p>
          <h2 id="iss-title">
            Görünür geçişler
            <InfoTooltip content={glossary.issPass} />
          </h2>
        </div>
        <RefreshButton
          idleLabel="Yörüngeyi yenile"
          forceLabel="Zorla yenile"
          loading={loading}
          retryAt={omm.retryAt}
          fetchedAt={omm.fetchedAt}
          ttlMs={ommCacheTtlMs}
          stale={omm.stale}
          onRefresh={refresh}
        />
      </div>

      <SourceMetaBar
        label="Son güncelleme"
        fetchedAt={omm.fetchedAt}
        ttlMs={ommCacheTtlMs}
        stale={omm.stale}
        loading={loading}
        retryAt={omm.retryAt}
        timezone={timezone}
      />

      {omm.data && (
        <p className="muted mt-1.5 text-sm">
          Yörünge elemanı yaşı <InfoTooltip content={glossary.orbitAge} />: <RelativeAge timestamp={Date.parse(omm.data.EPOCH)} /> önce
        </p>
      )}

      {loading && !omm.data && <PanelSkeleton label="ISS yörünge elemanları yükleniyor." rows={3} />}
      {omm.error && (
        <ErrorState
          title="ISS yörünge verisi"
          message={omm.data ? `${omm.error} Önbellekteki yörünge verisi kullanılıyor.` : omm.error}
          variant={omm.data ? "warning" : "error"}
        />
      )}
      <RetryNotice retryAt={omm.retryAt} />
      {accuracy && <p className="notice mt-3">{accuracy}</p>}

      {omm.data && <IssLiveMetrics omm={omm.data} />}

      {passesLoading && (
        <div className="mt-3">
          <p className="muted mb-1 text-sm">7 günlük geçişler hesaplanıyor. Bu işlem arayüzü dondurmaz.</p>
          <PanelSkeleton label="7 günlük ISS geçişleri hesaplanıyor." rows={2} />
        </div>
      )}
      {passesError && <ErrorState title="Geçiş hesabı yapılamadı" message={passesError} />}

      {!passesLoading && firstThreePasses.length > 0 && (
        <details className="comparison-block">
          <summary className="comparison-summary">
            İlk 3 geçişi karşılaştır
            <span className="muted text-sm"> · diğer tahminlerle doğruluk kontrolü (yaklaşık ±2 dk)</span>
          </summary>
          <div className="comparison-pass-grid mt-3">
            {firstThreePasses.map(pass => (
              <article key={pass.id} className={`comparison-pass${pass.id === recommended?.id ? " comparison-pass-recommended" : ""}`}>
                <div className="comparison-pass-heading">
                  <strong>{formatDateOnly(pass.start, timezone)}</strong>
                  {pass.id === recommended?.id && <span className="status-pill good">Önerilen</span>}
                </div>
                <dl className="comparison-pass-facts">
                  <div><dt>Başlangıç–bitiş</dt><dd className="mono">{formatTime(pass.start, timezone)}–{formatTime(pass.end, timezone)}</dd></div>
                  <div><dt>Tepe</dt><dd className="mono">{formatTime(pass.peak, timezone)}</dd></div>
                  <div><dt>Maks. yükseklik <InfoTooltip content={glossary.maxElevation} /></dt><dd className="mono">{formatAngle(pass.maxElevation)}</dd></div>
                  <div><dt>Yön</dt><dd>{compassDirection(pass.startAzimuth)} → {compassDirection(pass.endAzimuth)}</dd></div>
                  <div>
                    <dt>Görünür aralık <InfoTooltip content={glossary.visibleWindow} /></dt>
                    <dd className="mono">
                      {pass.visibleStart !== null && pass.visibleEnd !== null
                        ? `${formatTime(pass.visibleStart, timezone)}–${formatTime(pass.visibleEnd, timezone)}`
                        : "Yok"}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </details>
      )}

      <div className="my-3">
        <LiteSwitch label="Tüm geçişleri göster" checked={showAll} onChange={setShowAll} />
      </div>

      {!passesLoading && !passesError && omm.data && !tooOld && visiblePasses.length === 0 && (
        <EmptyState
          title="Görünür ISS geçişi yok"
          description="Önümüzdeki 7 günde seçili konum için görünür geçiş bulunamadı. Tüm geçişleri açarak gölgeli geçişleri görebilirsiniz."
        />
      )}

      {!loading && !omm.data && !omm.error && (
        <EmptyState
          title="ISS yörünge verisi bekleniyor"
          description="Geçiş tahminleri için yörünge verisini yenileyebilirsiniz."
        />
      )}

      {selected && (
        <div className="sub-panel iss-chart-panel">
          <div className="iss-chart-heading">
            <div>
              <p className="eyebrow m-0">Seçili geçiş</p>
              <h3 className="mb-1 mt-1">{formatDateOnly(selected.start, timezone)} · {formatTime(selected.start, timezone)}</h3>
              <p className="muted mb-0 text-sm">
                {selected.id === recommended?.id
                  ? "Önerilen: görünür geçişler içindeki en yüksek tepe açısına sahip."
                  : "Grafik, aşağıdaki geçiş listesinde seçtiğiniz ISS geçişini gösterir."}
              </p>
            </div>
            <div className="iss-chart-legend" aria-label="Grafik açıklaması">
              <span><i className="iss-legend-path" /> Ufuk üzerindeki yol</span>
              <span><i className="iss-legend-visible" /> Karanlıkta görünür bölüm</span>
              <span><i className="iss-legend-peak" /> Tepe noktası</span>
            </div>
          </div>
          <IssPolarChart pass={selected} />
        </div>
      )}

      <div className="list compact">
        {displayed.map(pass => (
          <button
            className={`pass-row${pass.id === recommended?.id ? " pass-row-recommended" : ""}`}
            key={pass.id}
            type="button"
            aria-pressed={selected !== null && selected.id === pass.id}
            onClick={() => setSelectedId(pass.id)}
          >
            <PassSummary pass={pass} timezone={timezone} recommended={pass.id === recommended?.id} />
          </button>
        ))}
      </div>
    </InstrumentPanel>
  );
});

const IssLiveMetrics = memo(function IssLiveMetrics({ omm }: { omm: OmmRecord }) {
  const [stateTime, setStateTime] = useState(Date.now());
  // ISS konumu 30 saniyede bir güncellenir. 10 saniye ana thread'de gereksiz
  // sık propagation demekti; 30 saniyede gösterilen değerler hâlâ canlı görünür.
  useInterval(() => setStateTime(Date.now()), 30000);
  const current = currentIssState(omm, stateTime);

  if (!current) {
    return null;
  }

  return (
    <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div className="metric-tile"><dt>Enlem</dt><dd className="mono">{current.latitude.toFixed(2)}°</dd></div>
      <div className="metric-tile"><dt>Boylam</dt><dd className="mono">{current.longitude.toFixed(2)}°</dd></div>
      <div className="metric-tile"><dt>İrtifa</dt><dd className="mono">{current.altitudeKm.toFixed(0)} km</dd></div>
      <div className="metric-tile"><dt>Hız</dt><dd className="mono">{current.speedKmS.toFixed(2)} km/s</dd></div>
    </dl>
  );
});

function PassSummary({ pass, timezone, recommended }: { pass: IssPass; timezone: string; recommended: boolean }) {
  return (
    <span className="pass-content">
      <span className="pass-row-main">
        <span className="font-medium">{formatDateOnly(pass.start, timezone)} · {formatTime(pass.start, timezone)}–{formatTime(pass.end, timezone)}</span>
        {recommended && <span className="status-pill good">En iyi görünür</span>}
      </span>
      <span className="pass-row-meta">
        Tepe {formatTime(pass.peak, timezone)} · {formatAngle(pass.maxElevation)} · {qualityLabel(pass.quality)} · görünür {formatDuration(pass.visibleDurationSeconds)}
      </span>
      <span className="pass-row-meta pass-row-secondary">
        {compassDirection(pass.startAzimuth)} → {compassDirection(pass.peakAzimuth)} → {compassDirection(pass.endAzimuth)}
        {" · "}bulut {formatCloud(pass.cloudCover)}
        {" · "}görünür aralık {pass.visibleStart !== null && pass.visibleEnd !== null
          ? `${formatTime(pass.visibleStart, timezone)}–${formatTime(pass.visibleEnd, timezone)}`
          : "yok"}
      </span>
    </span>
  );
}
