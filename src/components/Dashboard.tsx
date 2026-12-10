import { memo, useMemo, useState } from "react";
import { buildPlanetReport } from "@/astro/planets";
import { ommEpochAgeDays } from "@/api/omm";
import { useInterval } from "@/hooks/useInterval";
import { useIssWorker } from "@/hooks/useIssWorker";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import type { CachedResult, DashboardContextData, LaunchData, LocationInfo, OmmRecord, ThemePreference, WeatherData } from "@/types";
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
  utcMode: boolean;
  setUtcMode: (value: boolean) => void;
  nightVision: boolean;
  setNightVision: (value: boolean) => void;
  simpleMode: boolean;
  setSimpleMode: (value: boolean) => void;
  themePreference: ThemePreference;
  setThemePreference: (value: ThemePreference) => void;
  resolvedTheme: "light" | "dark";
  deepSeekApiKey: string;
  setDeepSeekApiKey: (value: string) => void;
  displayTimezone: string;
  launches: CachedResult<LaunchData>;
  omm: CachedResult<OmmRecord>;
  weather: CachedResult<WeatherData>;
  launchLoading: boolean;
  ommLoading: boolean;
  weatherLoading: boolean;
  refreshLaunches: () => void;
  refreshOmm: () => void;
}

const minuteMs = 60 * 1000;
const reportBucketMs = 5 * minuteMs;

export const Dashboard = memo(function Dashboard(props: Props) {
  const online = useOnlineStatus();

  // "now" dakikada bir ilerler ve yalnızca özet metinleri için kullanılır.
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), minuteMs);

  // Gezegen raporu pahalıdır (8 cisim x gece boyu örnekleme + doğuş/batış
  // aramaları). Ana iş parçacığını her dakika meşgul etmemek için 5 dakikalık
  // zaman dilimine yuvarlanmış bir "now" ile hesaplanır; böylece dakikalık
  // tik yalnızca ucuz metin güncellemesi yapar.
  const reportTime = Math.floor(now / reportBucketMs) * reportBucketMs;
  const { latitude, longitude, elevationMeters } = props.location;
  const planetReport = useMemo(
    () => buildPlanetReport(props.location, reportTime),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [latitude, longitude, elevationMeters, reportTime]
  );

  // ISS geçiş hesabı artık Dashboard seviyesinde tek kez yapılır; hem
  // IssPanel hem SummaryPanel hem ChatBox aynı sonucu kullanır.
  const ommTooOld = props.omm.data ? ommEpochAgeDays(props.omm.data) > 14 : false;
  const issWorker = useIssWorker(ommTooOld ? null : props.omm.data, props.location, props.weather.data);
  const visibleIssPasses = useMemo(() => issWorker.passes.filter(pass => pass.hasVisibleSegment), [issWorker.passes]);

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
    issPasses: issWorker.passes,
    visibleIssPasses,
    planetReport,
    weather: props.weather.data,
    generatedAt: now
  }), [props.location, props.displayTimezone, props.launches.data, issWorker.passes, visibleIssPasses, planetReport, props.weather.data, now]);

  const chatReady = props.deepSeekApiKey.trim().length > 0;

  return (
    <>
      <TopBar
        location={props.location}
        timezone={props.displayTimezone}
        utcMode={props.utcMode}
        setUtcMode={props.setUtcMode}
        simpleMode={props.simpleMode}
        setSimpleMode={props.setSimpleMode}
        themePreference={props.themePreference}
        setThemePreference={props.setThemePreference}
        resolvedTheme={props.resolvedTheme}
      />
      <StatusBanner online={online} staleSources={staleSources} />
      <main className={`shell mx-auto max-w-[1440px]${props.simpleMode ? " simple-mode" : ""}`}>
        <SummaryPanel
          launches={props.launches.data?.launches ?? []}
          weather={props.weather.data}
          timezone={props.displayTimezone}
          omm={props.omm.data}
          planets={planetReport}
          visibleIssPasses={visibleIssPasses}
          issLoading={issWorker.loading}
          now={now}
          simpleMode={props.simpleMode}
        />

        {!props.simpleMode && (
          <>
            <LocationPanel location={props.location} setLocation={props.setLocation} />
            <section className="dashboard-grid">
              <LaunchesPanel
                launches={props.launches}
                loading={props.launchLoading}
                refresh={props.refreshLaunches}
                timezone={props.displayTimezone}
              />
              <IssPanel
                omm={props.omm}
                passes={issWorker.passes}
                visiblePasses={visibleIssPasses}
                passesLoading={issWorker.loading}
                passesError={issWorker.error}
                tooOld={ommTooOld}
                loading={props.ommLoading}
                refresh={props.refreshOmm}
                timezone={props.displayTimezone}
              />
              <PlanetPanel
                weather={props.weather.data}
                timezone={props.displayTimezone}
                weatherLoading={props.weatherLoading}
                report={planetReport}
                now={now}
              />
            </section>
          </>
        )}

        <section className="dashboard-grid secondary-grid">
          <SettingsPanel
            simpleMode={props.simpleMode}
            setSimpleMode={props.setSimpleMode}
            themePreference={props.themePreference}
            setThemePreference={props.setThemePreference}
            nightVision={props.nightVision}
            setNightVision={props.setNightVision}
            deepSeekApiKey={props.deepSeekApiKey}
            setDeepSeekApiKey={props.setDeepSeekApiKey}
            chatReady={chatReady}
          />
          {chatReady && <ChatBox apiKey={props.deepSeekApiKey} context={chatContext} />}
        </section>
      </main>
    </>
  );
});
