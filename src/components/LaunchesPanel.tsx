import { memo, useDeferredValue, useMemo, useState } from "react";
import { isExactLaunchPrecision, launchCacheTtlMs } from "@/api/launches";
import { useInterval } from "@/hooks/useInterval";
import type { CachedResult, LaunchData, LaunchItem } from "@/types";
import { formatCountdown } from "@/utils/format";
import { formatDateTime } from "@/utils/time";
import { getLaunchListFocus } from "@/utils/launchPresentation";
import { safeExternalUrl } from "@/utils/url";
import { ErrorState } from "./ErrorState";
import { InstrumentPanel } from "./InstrumentPanel";
import { EmptyState, PanelSkeleton, RefreshButton, SourceMetaBar } from "./PanelStates";
import { RetryNotice } from "./RetryNotice";

interface Props {
  launches: CachedResult<LaunchData>;
  loading: boolean;
  refresh: () => void;
  timezone: string;
}

export const LaunchesPanel = memo(function LaunchesPanel({ launches, loading, refresh, timezone }: Props) {
  const [search, setSearch] = useState("");
  const [provider, setProvider] = useState("all");
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), 30000);
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  const data = launches.data?.launches ?? [];
  const providers = useMemo(() => Array.from(new Set(data.map(item => item.provider))).sort(), [data]);
  const filtered = useMemo(() => data.filter(item => {
    const text = `${item.name} ${item.provider} ${item.rocket}`.toLowerCase();
    return text.includes(deferredSearch) && (provider === "all" || item.provider === provider);
  }), [data, deferredSearch, provider]);
  const filtersActive = deferredSearch.length > 0 || provider !== "all";
  const launchFocus = getLaunchListFocus(data, filtered, now, filtersActive);
  const rest = filtered.filter(item => item.id !== launchFocus.overallNext?.id);

  return (
    <InstrumentPanel className="launches-panel" aria-labelledby="launch-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Fırlatmalar</p>
          <h2 id="launch-title">Yaklaşan görevler</h2>
        </div>
        <RefreshButton
          loading={loading}
          retryAt={launches.retryAt}
          fetchedAt={launches.fetchedAt}
          ttlMs={launchCacheTtlMs}
          stale={launches.stale}
          onRefresh={refresh}
        />
      </div>
      <SourceMetaBar
        label="Son güncelleme"
        fetchedAt={launches.fetchedAt}
        ttlMs={launchCacheTtlMs}
        stale={launches.stale}
        loading={loading}
        retryAt={launches.retryAt}
        timezone={timezone}
      />
      {launches.error && (
        <ErrorState
          title="Fırlatma verisi"
          message={data.length > 0 ? `${launches.error} Önbellekteki görevler gösteriliyor.` : launches.error}
          variant={data.length > 0 ? "warning" : "error"}
        />
      )}
      <RetryNotice retryAt={launches.retryAt} />
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_13rem]">
        <input
          className="glass-field"
          aria-label="Fırlatma ara"
          value={search}
          onChange={event => setSearch(event.target.value)}
          placeholder="Görev, roket veya sağlayıcı ara"
        />
        <select
          className="glass-select-native"
          aria-label="Sağlayıcı filtresi"
          value={provider}
          onChange={event => setProvider(event.target.value)}
        >
          <option value="all">Tüm sağlayıcılar</option>
          {providers.map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      {loading && data.length === 0 ? (
        <PanelSkeleton label="Fırlatma verisi yükleniyor." rows={4} />
      ) : (
        <>
          {launchFocus.overallNext && (
            <NextLaunch item={launchFocus.overallNext} timezone={timezone} label={launchFocus.overallLabel} />
          )}
          <div className="list launches-scroll" aria-label="Diğer yaklaşan görevler">
            {rest.map(item => (
              <LaunchCard
                key={item.id}
                item={item}
                timezone={timezone}
                isFilteredNext={item.id === launchFocus.filteredNext?.id && launchFocus.filteredLabel !== "Sıradaki"}
              />
            ))}
          </div>
          {!loading && filtered.length === 0 && (
            <EmptyState
              title="Uygun fırlatma bulunamadı"
              description={
                deferredSearch || provider !== "all"
                  ? "Arama veya sağlayıcı filtresini temizleyerek diğer görevleri görebilirsiniz."
                  : "Şu anda listelenecek yaklaşan fırlatma kaydı yok."
              }
            />
          )}
        </>
      )}
    </InstrumentPanel>
  );
});

const NextLaunch = memo(function NextLaunch({ item, timezone, label }: { item: LaunchItem; timezone: string; label: string }) {
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), 30000);
  const target = item.net ? Date.parse(item.net) : null;
  const exact = isExactLaunchPrecision(item.netPrecision);
  return (
    <article className="launch-card next mt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="eyebrow m-0">{label}</p>
      </div>
      <div className="launch-card-heading">
        <div>
          <h3 className="mb-1">{item.name}</h3>
          <p className="muted mb-1 text-sm">{item.provider} · {item.rocket}</p>
          <p className="launch-time mb-0">{target && exact ? formatDateTime(target, timezone) : item.net ? item.netPrecision : "Zaman bilinmiyor"}</p>
        </div>
        <strong className="countdown mono">{target && exact ? formatCountdown(target, now) : "Kesin T-0 yok"}</strong>
      </div>
      <LaunchDetails item={item} timezone={timezone} />
    </article>
  );
});

const LaunchCard = memo(function LaunchCard({ item, timezone, isFilteredNext }: { item: LaunchItem; timezone: string; isFilteredNext: boolean }) {
  return (
    <article className="launch-card">
      <div className="launch-card-list-heading">
        <div>
          <h3>{item.name}</h3>
          <p className="muted mb-0 text-sm">{item.provider} · {item.rocket}</p>
        </div>
        {isFilteredNext && <span className="status-pill low">Filtrede en yakın</span>}
      </div>
      <LaunchDetails item={item} timezone={timezone} />
    </article>
  );
});

const LaunchDetails = memo(function LaunchDetails({ item, timezone }: { item: LaunchItem; timezone: string }) {
  const target = item.net ? Date.parse(item.net) : null;
  const imageUrl = safeExternalUrl(item.imageUrl);
  const webcastUrl = safeExternalUrl(item.webcastUrl);
  return (
    <>
      <div className="launch-actions">
        <details className="launch-detail-disclosure">
          <summary>Görev ve fırlatma detayları</summary>
          <div className="launch-detail-content">
            {imageUrl && <img className="launch-image" src={imageUrl} alt={`${item.name} görseli`} loading="lazy" decoding="async" />}
            <dl className="facts">
              <div><dt>Sağlayıcı</dt><dd>{item.provider}</dd></div>
              <div><dt>Roket</dt><dd>{item.rocket}</dd></div>
              <div><dt>Pad</dt><dd>{item.pad}</dd></div>
              <div><dt>Ülke</dt><dd>{item.country}</dd></div>
              <div><dt>Zaman</dt><dd>{target && isExactLaunchPrecision(item.netPrecision) ? formatDateTime(target, timezone) : item.net ? item.netPrecision : "Bilinmiyor"}</dd></div>
              <div><dt>Durum</dt><dd>{item.status.name}</dd></div>
              <div><dt>Yörünge</dt><dd>{item.orbit ?? "Bilinmiyor"}</dd></div>
            </dl>
            {item.missionDescription && (
              <details className="mission-details mt-2">
                <summary>Görev açıklaması</summary>
                <p>{item.missionDescription}</p>
              </details>
            )}
          </div>
        </details>
        {webcastUrl && <a className="glass-lite-button" href={webcastUrl} target="_blank" rel="noreferrer">Webcast aç</a>}
      </div>
    </>
  );
});
