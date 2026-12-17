import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchLaunches, launchCacheTtlMs } from "./api/launches";
import { fetchIssOmm, ommCacheTtlMs } from "./api/omm";
import { fetchWeather, weatherCacheTtlMs } from "./api/weather";
import { Dashboard } from "./components/Dashboard";
import { SpaceBackdrop } from "./components/SpaceBackdrop";
import { PreferencesProvider, usePreferences } from "./context/PreferencesContext";
import { useAutoRefresh } from "./hooks/useAutoRefresh";
import { useLocalStorage } from "./hooks/useLocalStorage";
import type { CachedResult, LaunchData, LocationInfo, OmmRecord, WeatherData } from "./types";
import { isRecord, numberValue, stringValue } from "./utils/guards";
import { appThemeClass } from "./utils/theme";
import { safeTimezone } from "./utils/time";

const defaultLocation: LocationInfo = {
  name: "Adana, Türkiye",
  latitude: 37,
  longitude: 35.32,
  elevationMeters: 25,
  timezone: "Europe/Istanbul",
  source: "default"
};

function isLocationInfo(value: unknown): value is LocationInfo {
  if (!isRecord(value)) {
    return false;
  }
  const latitude = numberValue(value.latitude);
  const longitude = numberValue(value.longitude);
  const source = stringValue(value.source);
  return (
    stringValue(value.name) !== null &&
    latitude !== null && latitude >= -90 && latitude <= 90 &&
    longitude !== null && longitude >= -180 && longitude <= 180 &&
    numberValue(value.elevationMeters) !== null &&
    stringValue(value.timezone) !== null &&
    (source === "default" || source === "geolocation" || source === "manual" || source === "city")
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <AppContent />
    </PreferencesProvider>
  );
}

function AppContent() {
  const { utcMode, nightVision, resolvedTheme } = usePreferences();
  const [location, setLocation] = useLocalStorage<LocationInfo>("space-dashboard.location", defaultLocation, isLocationInfo);

  const [launches, setLaunches] = useState<CachedResult<LaunchData>>({ data: null, fetchedAt: null, fromCache: false, stale: false, error: null });
  const [omm, setOmm] = useState<CachedResult<OmmRecord>>({ data: null, fetchedAt: null, fromCache: false, stale: false, error: null });
  const [weather, setWeather] = useState<CachedResult<WeatherData>>({ data: null, fetchedAt: null, fromCache: false, stale: false, error: null });
  const [launchLoading, setLaunchLoading] = useState(false);
  const [ommLoading, setOmmLoading] = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherRefreshKey, setWeatherRefreshKey] = useState(0);
  const [launchRefreshKey, setLaunchRefreshKey] = useState(0);
  const [ommRefreshKey, setOmmRefreshKey] = useState(0);
  const refreshWeather = useCallback(() => setWeatherRefreshKey(value => value + 1), []);
  const weatherControllerRef = useRef<AbortController | null>(null);

  const displayTimezone = utcMode ? "UTC" : safeTimezone(location.timezone);

  const loadLaunches = useCallback((force: boolean) => {
    setLaunchLoading(true);
    void fetchLaunches(force)
      .then(setLaunches)
      .catch(error => setLaunches(current => ({ ...current, error: error instanceof Error ? error.message : "Fırlatma verisi alınamadı." })))
      .finally(() => setLaunchLoading(false));
  }, []);

  const loadOmm = useCallback((force: boolean) => {
    setOmmLoading(true);
    void fetchIssOmm(force)
      .then(setOmm)
      .catch(error => setOmm(current => ({ ...current, error: error instanceof Error ? error.message : "ISS yörüngesi alınamadı." })))
      .finally(() => setOmmLoading(false));
  }, []);

  useEffect(() => {
    loadLaunches(false);
    loadOmm(false);
  }, [loadLaunches, loadOmm]);

  useAutoRefresh({
    run: () => loadLaunches(true),
    intervalMs: launchCacheTtlMs,
    resetKey: launchRefreshKey,
    retryAt: launches.retryAt
  });

  useAutoRefresh({
    run: () => loadOmm(true),
    intervalMs: ommCacheTtlMs,
    resetKey: ommRefreshKey,
    retryAt: omm.retryAt
  });

  const loadWeather = useCallback((force: boolean) => {
    weatherControllerRef.current?.abort();
    const controller = new AbortController();
    weatherControllerRef.current = controller;
    const { signal } = controller;
    setWeatherLoading(true);
    void fetchWeather(location, { signal, force })
      .then(result => {
        if (!signal.aborted) {
          setWeather(result);
        }
      })
      .catch(error => {
        if (!signal.aborted) {
          setWeather(current => ({ ...current, error: error instanceof Error ? error.message : "Hava durumu alınamadı." }));
        }
      })
      .finally(() => {
        if (!signal.aborted) {
          setWeatherLoading(false);
        }
      });
  }, [location]);

  useEffect(() => {
    loadWeather(weatherRefreshKey > 0);
    return () => {
      weatherControllerRef.current?.abort();
    };
  }, [loadWeather, weatherRefreshKey]);

  useAutoRefresh({
    run: () => loadWeather(true),
    intervalMs: weatherCacheTtlMs,
    resetKey: `${location.latitude.toFixed(4)},${location.longitude.toFixed(4)},${weatherRefreshKey}`,
    retryAt: weather.retryAt
  });

  const refreshLaunches = useCallback(() => {
    setLaunchRefreshKey(value => value + 1);
    loadLaunches(true);
  }, [loadLaunches]);
  const refreshOmm = useCallback(() => {
    setOmmRefreshKey(value => value + 1);
    loadOmm(true);
  }, [loadOmm]);
  const refreshAll = useCallback(() => {
    const now = Date.now();
    if (!launchLoading && !(typeof launches.retryAt === "number" && launches.retryAt > now)) {
      refreshLaunches();
    }
    if (!ommLoading && !(typeof omm.retryAt === "number" && omm.retryAt > now)) {
      refreshOmm();
    }
    if (!weatherLoading && !(typeof weather.retryAt === "number" && weather.retryAt > now)) {
      refreshWeather();
    }
  }, [launchLoading, launches.retryAt, ommLoading, omm.retryAt, weatherLoading, weather.retryAt, refreshLaunches, refreshOmm, refreshWeather]);
  const appClass = useMemo(() => appThemeClass(resolvedTheme, nightVision), [resolvedTheme, nightVision]);

  // Tema ve gece görüşü sınıfları <html> üzerinde tutulur; böylece Tailwind'in
  // `dark:` varyantı ve CSS değişkenleri tüm belgeye (dialog dahil) uygulanır.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.classList.toggle("light", resolvedTheme === "light");
    root.classList.toggle("night-vision", nightVision);
    root.style.colorScheme = nightVision || resolvedTheme === "dark" ? "dark" : "light";
  }, [resolvedTheme, nightVision]);

  return (
    <div className={appClass}>
      <SpaceBackdrop />
      <div className="relative z-10">
        <Dashboard
          location={location}
          setLocation={setLocation}
          displayTimezone={displayTimezone}
          launches={launches}
          omm={omm}
          weather={weather}
          launchLoading={launchLoading}
          ommLoading={ommLoading}
          weatherLoading={weatherLoading}
          refreshLaunches={refreshLaunches}
          refreshOmm={refreshOmm}
          refreshWeather={refreshWeather}
          refreshAll={refreshAll}
        />
      </div>
    </div>
  );
}
