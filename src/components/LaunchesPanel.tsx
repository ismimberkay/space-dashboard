import { memo, useDeferredValue, useMemo, useState } from "react";
import { isExactLaunchPrecision } from "@/api/launches";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { useInterval } from "@/hooks/useInterval";
import type { CachedResult, LaunchData, LaunchItem } from "@/types";
import { ageLabel, formatCountdown } from "@/utils/format";
import { formatDateTime } from "@/utils/time";
import { ErrorState } from "./ErrorState";
import { InstrumentPanel } from "./InstrumentPanel";
import { RetryCountdown } from "./RetryCountdown";

interface Props {
  launches: CachedResult<LaunchData>;
  loading: boolean;
  refresh: () => void;
  timezone: string;
}

export const LaunchesPanel = memo(function LaunchesPanel({ launches, loading, refresh, timezone }: Props) {
  const [search, setSearch] = useState("");
  const [provider, setProvider] = useState("all");
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  const data = launches.data?.launches ?? [];
  const providers = useMemo(() => Array.from(new Set(data.map(item => item.provider))).sort(), [data]);
  const filtered = useMemo(() => data.filter(item => {
    const text = `${item.name} ${item.provider} ${item.rocket}`.toLowerCase();
    return text.includes(deferredSearch) && (provider === "all" || item.provider === provider);
  }), [data, deferredSearch, provider]);
  const next = filtered[0];

  return (
    <InstrumentPanel className="launches-panel" aria-labelledby="launch-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Fırlatmalar</p>
          <h2 id="launch-title">Yaklaşan görevler</h2>
        </div>
        <LaunchRefreshButton loading={loading} retryAt={launches.retryAt} fetchedAt={launches.fetchedAt} refresh={refresh} />
      </div>
      <p className="muted text-sm">
        Son güncelleme: {ageLabel(launches.fetchedAt)} önce {launches.stale ? "· bayat veri" : ""}
      </p>
      {loading && <p className="notice mt-3">Fırlatma verisi yükleniyor.</p>}
      {launches.error && <ErrorState title="Fırlatma paneli uyarısı" message={launches.error} />}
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
      {next && <NextLaunch item={next} timezone={timezone} />}
      <div className="list launches-scroll" aria-label="Diğer yaklaşan görevler">
        {filtered.slice(1).map(item => <LaunchCard key={item.id} item={item} timezone={timezone} />)}
      </div>
      {!loading && filtered.length === 0 && <p className="notice mt-3">Uygun fırlatma bulunamadı.</p>}
    </InstrumentPanel>
  );
});

const LaunchRefreshButton = memo(function LaunchRefreshButton({
  loading,
  retryAt,
  fetchedAt,
  refresh
}: {
  loading: boolean;
  retryAt: number | undefined;
  fetchedAt: number | null;
  refresh: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), 30000);
  const retryActive = typeof retryAt === "number" && retryAt > now;
  const cooldownEndsAt = fetchedAt !== null ? fetchedAt + 30 * 60 * 1000 : null;
  const refreshCoolingDown = cooldownEndsAt !== null && now < cooldownEndsAt;
  const minutesLeft = refreshCoolingDown && cooldownEndsAt !== null
    ? Math.max(1, Math.ceil((cooldownEndsAt - now) / 60000))
    : 0;
  const title = retryActive
    ? "Servis geçici olarak sınırlandı; birazdan tekrar deneyin."
    : refreshCoolingDown
      ? `Veri 30 dakikada bir yenilenir. ${minutesLeft} dk sonra tekrar yenileyebilirsiniz.`
      : "Fırlatma verisini yeniden çek";

  return (
    <GlassButton size="sm" onClick={refresh} disabled={loading || retryActive || refreshCoolingDown} title={title}>
      {refreshCoolingDown ? `Yenile (${minutesLeft} dk)` : "Yenile"}
    </GlassButton>
  );
});

const RetryNotice = memo(function RetryNotice({ retryAt }: { retryAt: number | undefined }) {
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), 30000);

  if (typeof retryAt !== "number" || retryAt <= now) {
    return null;
  }

  return (
    <p className="notice mt-3" role="status" aria-live="polite">
      <RetryCountdown retryAt={retryAt} />
    </p>
  );
});

const NextLaunch = memo(function NextLaunch({ item, timezone }: { item: LaunchItem; timezone: string }) {
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), 30000);
  const target = item.net ? Date.parse(item.net) : null;
  const exact = isExactLaunchPrecision(item.netPrecision);
  return (
    <article className="launch-card next mt-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="eyebrow m-0">Sıradaki</p>
        <span className="status-pill good">Sıradaki</span>
      </div>
      <h3 className="mb-2">{item.name}</h3>
      <strong className="countdown mono">{target && exact ? formatCountdown(target, now) : "Kesin T-0 yok"}</strong>
      <LaunchDetails item={item} timezone={timezone} />
    </article>
  );
});

const LaunchCard = memo(function LaunchCard({ item, timezone }: { item: LaunchItem; timezone: string }) {
  return (
    <article className="launch-card">
      <h3>{item.name}</h3>
      <LaunchDetails item={item} timezone={timezone} />
    </article>
  );
});

const LaunchDetails = memo(function LaunchDetails({ item, timezone }: { item: LaunchItem; timezone: string }) {
  const target = item.net ? Date.parse(item.net) : null;
  return (
    <>
      {item.imageUrl && <img className="launch-image" src={item.imageUrl} alt={`${item.name} görseli`} loading="lazy" decoding="async" />}
      <dl className="facts">
        <div><dt>Sağlayıcı</dt><dd>{item.provider}</dd></div>
        <div><dt>Roket</dt><dd>{item.rocket}</dd></div>
        <div><dt>Pad</dt><dd>{item.pad}</dd></div>
        <div><dt>Ülke</dt><dd>{item.country}</dd></div>
        <div><dt>Zaman</dt><dd>{target && isExactLaunchPrecision(item.netPrecision) ? formatDateTime(target, timezone) : item.net ? item.netPrecision : "Bilinmiyor"}</dd></div>
        <div><dt>Durum</dt><dd>{item.status.name}</dd></div>
        <div><dt>Yörünge</dt><dd>{item.orbit ?? "Bilinmiyor"}</dd></div>
      </dl>
      {item.missionDescription && <details className="mission-details mt-2"><summary>Görev açıklaması</summary><p>{item.missionDescription}</p></details>}
      {item.webcastUrl && <div className="mt-3"><a className="glass-lite-button" href={item.webcastUrl} target="_blank" rel="noreferrer">Webcast</a></div>}
    </>
  );
});
