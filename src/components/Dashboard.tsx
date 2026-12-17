import { memo, useMemo, useState } from "react";
import { upcomingPasses } from "@/astro/iss";
import { emptyPlanetReport } from "@/astro/planets";
import { ommEpochAgeDays } from "@/api/omm";
import { useInterval } from "@/hooks/useInterval";
import { useIssWorker } from "@/hooks/useIssWorker";
import { usePlanetWorker } from "@/hooks/usePlanetWorker";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { usePreferences } from "@/context/PreferencesContext";
import type { CachedResult, DashboardContextData, LaunchData, LocationInfo, OmmRecord, WeatherData } from "@/types";
import { ChatBox } from "./ChatBox";
import { IssPanel } from "./IssPanel";
import { LaunchesPanel } from "./LaunchesPanel";
import { LocationPanel } from "./LocationPanel";
import { PlanetPanel } from "./PlanetPanel";
import { SettingsPanel } from "./SettingsPanel";
import { StatusBanner } from "./StatusBanner";
import { SummaryPanel } from "./SummaryPanel";
import { TopBar } from "./TopBar";

interface Props {
  location: LocationInfo;
  setLocation: (location: LocationInfo) => void;
  displayTimezone: string;
  launches: CachedResult<LaunchData>;
  omm: CachedResult<OmmRecord>;
  weather: CachedResult<WeatherData>;
  launchLoading: boolean;
  ommLoading: boolean;
  weatherLoading: boolean;
  refreshLaunches: () => void;
  refreshOmm: () => void;
  refreshWeather: () => void;
  refreshAll: () => void;
}

const minuteMs = 60 * 1000;
const reportBucketMs = 5 * minuteMs;

export const Dashboard = memo(function Dashboard(props: Props) {
  const online = useOnlineStatus();
  const { simpleMode, deepSeekApiKey } = usePreferences();

  // "now" dakikada bir ilerler ve yalnızca özet metinleri için kullanılır.
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), minuteMs);

  // Gezegen raporu hesabı ana thread yerine Web Worker içinde yapılır.
  // 5 dakikalık zaman dilimine yuvarlama korunuyor: dakikalık tik yalnızca
  // ucuz metin güncellemesi yapar; pahalı hesaplama yalnızca dilim değişince çalışır.
  const reportTime = Math.floor(now / reportBucketMs) * reportBucketMs;
  const planetWorker = usePlanetWorker(props.location, reportTime);
  const planetReport = planetWorker.report ?? emptyPlanetReport(reportTime);

  // ISS geçiş hesabı artık Dashboard seviyesinde tek kez yapılır; hem
  // IssPanel hem SummaryPanel hem ChatBox aynı sonucu kullanır.
  const ommTooOld = props.omm.data ? ommEpochAgeDays(props.omm.data) > 14 : false;
  const issWorker = useIssWorker(ommTooOld ? null : props.omm.data, props.location, props.weather.data, reportTime);
  const upcomingIssPasses = useMemo(() => upcomingPasses(issWorker.passes, now), [issWorker.passes, now]);
  const visibleIssPasses = useMemo(() => upcomingIssPasses.filter(pass => pass.hasVisibleSegment), [upcomingIssPasses]);

  const staleSources = useMemo(() => {
    const sources: string[] = [];
    if (props.launches.stale) sources.push("fırlatmalar");
    if (props.omm.stale) sources.push("ISS yörüngesi");
    if (props.weather.stale) sources.push("hava durumu");
    return sources;
  }, [props.launches.stale, props.omm.stale, props.weather.stale]);

  const chatContext = useMemo<DashboardContextData>(() => ({
    location: props.location,
    timezone: props.displayTimezone,
    upcomingLaunches: props.launches.data?.launches ?? [],
    issPasses: upcomingIssPasses,
    visibleIssPasses,
    planetReport,
    weather: props.weather.data,
    generatedAt: now
  }), [props.location, props.displayTimezone, props.launches.data, upcomingIssPasses, visibleIssPasses, planetReport, props.weather.data, now]);

  const chatReady = deepSeekApiKey.trim().length > 0;

  return (
    <>
      <a className="skip-link" href="#main-content">İçeriğe atla</a>
      <TopBar location={props.location} timezone={props.displayTimezone} />
      <StatusBanner online={online} staleSources={staleSources} />
      <main id="main-content" tabIndex={-1} className={`shell mx-auto max-w-[1440px]${simpleMode ? " simple-mode" : ""}`}>
        <SummaryPanel
          launches={props.launches}
          weather={props.weather}
          timezone={props.displayTimezone}
          omm={props.omm}
          planets={planetReport}
          visibleIssPasses={visibleIssPasses}
          issLoading={issWorker.loading}
          launchLoading={props.launchLoading}
          ommLoading={props.ommLoading}
          weatherLoading={props.weatherLoading}
          refreshAll={props.refreshAll}
          now={now}
          simpleMode={simpleMode}
        />

        {simpleMode ? (
          <details className="simple-location-disclosure">
            <summary className="simple-location-summary">
              <span className="min-w-0">
                <span className="eyebrow">Gözlem konumu</span>
                <strong>{props.location.name}</strong>
              </span>
              <span className="simple-location-action">Konumu değiştir</span>
            </summary>
            <LocationPanel location={props.location} setLocation={props.setLocation} />
          </details>
        ) : (
          <LocationPanel location={props.location} setLocation={props.setLocation} />
        )}

        {!simpleMode && (
          <>
            <section className="dashboard-grid">
              <LaunchesPanel
                launches={props.launches}
                loading={props.launchLoading}
                refresh={props.refreshLaunches}
                timezone={props.displayTimezone}
              />
              <IssPanel
                omm={props.omm}
                passes={upcomingIssPasses}
                visiblePasses={visibleIssPasses}
                passesLoading={issWorker.loading}
                passesError={issWorker.error}
                tooOld={ommTooOld}
                loading={props.ommLoading}
                refresh={props.refreshOmm}
                timezone={props.displayTimezone}
              />
              <PlanetPanel
                weather={props.weather}
                timezone={props.displayTimezone}
                weatherLoading={props.weatherLoading}
                onRetryWeather={props.refreshWeather}
                planetError={planetWorker.error}
                report={planetReport}
                now={now}
              />
            </section>
          </>
        )}

        <section className="dashboard-grid secondary-grid">
          <SettingsPanel visibleIssPasses={visibleIssPasses} timezone={props.displayTimezone} />
          {chatReady && <ChatBox apiKey={deepSeekApiKey} context={chatContext} />}
        </section>
      </main>
    </>
  );
});
