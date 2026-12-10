import { memo, useMemo, useState } from "react";
import { ommAccuracyMessage } from "@/api/omm";
import { currentIssState, qualityLabel } from "@/astro/iss";
import { glossary } from "@/content/glossary";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { useInterval } from "@/hooks/useInterval";
import type { CachedResult, IssPass, OmmRecord } from "@/types";
import { compassDirection } from "@/utils/direction";
import { ageLabel, formatAngle, formatCloud, formatDuration } from "@/utils/format";
import { formatDateOnly, formatTime } from "@/utils/time";
import { ErrorState } from "./ErrorState";
import { InfoTooltip } from "./InfoTooltip";
import { InstrumentPanel } from "./InstrumentPanel";
import { LiteSwitch } from "./LiteSwitch";
import { RetryCountdown } from "./RetryCountdown";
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

  const selected = useMemo(() => {
    return displayed.find(item => item.id === selectedId) ?? displayed[0] ?? null;
  }, [displayed, selectedId]);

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
        <IssRefreshButton loading={loading} retryAt={omm.retryAt} refresh={refresh} />
      </div>

      <p className="muted text-sm">
        Yörünge elemanı yaşı <InfoTooltip content={glossary.orbitAge} />: {ageLabel(omm.data ? Date.parse(omm.data.EPOCH) : null)} önce {omm.stale ? "· önbellekten veri" : ""}
      </p>

      {loading && <p className="notice mt-3">ISS elemanları yükleniyor.</p>}
      {omm.error && <ErrorState title="ISS paneli uyarısı" message={omm.error} />}
      {typeof omm.retryAt === "number" && omm.retryAt > Date.now() && (
        <p className="notice mt-3" role="status" aria-live="polite">
          <RetryCountdown retryAt={omm.retryAt} />
        </p>
      )}
      {accuracy && <p className="notice mt-3">{accuracy}</p>}

      {omm.data && <IssLiveMetrics omm={omm.data} />}

      {passesLoading && <p className="notice mt-3">7 günlük geçişler hesaplanıyor. Bu işlem arayüzü dondurmaz.</p>}
      {passesError && <ErrorState title="Geçiş hesabı yapılamadı" message={passesError} />}

      {!passesLoading && firstThreePasses.length > 0 && (
        <div className="comparison-block">
          <div>
            <p className="eyebrow">Karşılaştırma</p>
            <h3>İlk 3 tahmini ISS geçişi</h3>
            <p className="muted text-sm">
              Bu üç satırı Heavens-Above veya NASA Spot the Station ile karşılaştır. Yaklaşık 2 dakika içinde kalması beklenir.
            </p>
          </div>
          <div className="comparison-table-wrap">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tarih</th>
                  <th>Başlangıç</th>
                  <th>Tepe <InfoTooltip content={glossary.maxElevation} /></th>
                  <th>Bitiş</th>
                  <th>Max</th>
                  <th>Yön</th>
                  <th>Görünür</th>
                  <th>Görünür aralık <InfoTooltip content={glossary.visibleWindow} /></th>
                </tr>
              </thead>
              <tbody>
                {firstThreePasses.map((pass, index) => (
                  <tr key={pass.id}>
                    <td>{index + 1}</td>
                    <td>{formatDateOnly(pass.start, timezone)}</td>
                    <td className="mono">{formatTime(pass.start, timezone)}</td>
                    <td className="mono">{formatTime(pass.peak, timezone)}</td>
                    <td className="mono">{formatTime(pass.end, timezone)}</td>
                    <td className="mono">{formatAngle(pass.maxElevation)}</td>
                    <td>
                      {compassDirection(pass.startAzimuth)} → {compassDirection(pass.endAzimuth)}
                    </td>
                    <td>
                      <span className={pass.hasVisibleSegment ? "status-pill good" : "status-pill low"}>
                        {pass.hasVisibleSegment ? "Evet" : "Hayır"}
                      </span>
                    </td>
                    <td className="mono">
                      {pass.visibleStart !== null && pass.visibleEnd !== null
                        ? `${formatTime(pass.visibleStart, timezone)}-${formatTime(pass.visibleEnd, timezone)}`
                        : "Yok"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="my-3">
        <LiteSwitch label="Tüm geçişleri göster" checked={showAll} onChange={setShowAll} />
      </div>

      {!passesLoading && !tooOld && visiblePasses.length === 0 && (
        <p className="notice">Önümüzdeki 7 günde görünür ISS geçişi yok. Bu bazı dönemlerde normaldir.</p>
      )}

      {selected && (
        <div className="sub-panel">
          <IssPolarChart pass={selected} />
        </div>
      )}

      <div className="list compact">
        {displayed.map(pass => (
          <button
            className="pass-row"
            key={pass.id}
            type="button"
            aria-pressed={selected !== null && selected.id === pass.id}
            onClick={() => setSelectedId(pass.id)}
          >
            <PassSummary pass={pass} timezone={timezone} />
          </button>
        ))}
      </div>
    </InstrumentPanel>
  );
});

const IssRefreshButton = memo(function IssRefreshButton({
  loading,
  retryAt,
  refresh
}: {
  loading: boolean;
  retryAt: number | undefined;
  refresh: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), 30000);
  const retryActive = typeof retryAt === "number" && retryAt > now;

  return (
    <GlassButton size="sm" onClick={refresh} disabled={loading || retryActive}>
      Yörüngeyi yenile
    </GlassButton>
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

function PassSummary({ pass, timezone }: { pass: IssPass; timezone: string }) {
  return (
    <span className="pass-content">
      <span className="font-medium">
        {formatDateOnly(pass.start, timezone)} {formatTime(pass.start, timezone)} → {formatTime(pass.end, timezone)}
      </span>
      <span>
        Tepe {formatTime(pass.peak, timezone)} · {formatAngle(pass.maxElevation)} · {qualityLabel(pass.quality)}
      </span>
      <span>
        {compassDirection(pass.startAzimuth)} → {compassDirection(pass.peakAzimuth)} → {compassDirection(pass.endAzimuth)} · görünür{" "}
        {formatDuration(pass.visibleDurationSeconds)} · bulut {formatCloud(pass.cloudCover)}
      </span>
      <span>
        Görünür aralık: {" "}
        {pass.visibleStart !== null && pass.visibleEnd !== null
          ? `${formatTime(pass.visibleStart, timezone)} - ${formatTime(pass.visibleEnd, timezone)}`
          : "Yok"}
      </span>
    </span>
  );
}
