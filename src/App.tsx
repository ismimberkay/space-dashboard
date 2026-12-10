import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchLaunches } from "./api/launches";
import { fetchIssOmm } from "./api/omm";
import { fetchWeather } from "./api/weather";
import { Dashboard } from "./components/Dashboard";
import { SpaceBackdrop } from "./components/SpaceBackdrop";
import { PreferencesProvider, usePreferences } from "./context/PreferencesContext";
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

  useEffect(() => {
    const controller = new AbortController();
    setWeatherLoading(true);
    void fetchWeather(location, { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) {
          setWeather(result);
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setWeather(current => ({ ...current, error: error instanceof Error ? error.message : "Hava durumu alınamadı." }));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setWeatherLoading(false);
        }
      });
    return () => controller.abort();
  }, [location.latitude, location.longitude, location.elevationMeters, location.timezone]);

  const refreshLaunches = useCallback(() => loadLaunches(true), [loadLaunches]);
  const refreshOmm = useCallback(() => loadOmm(true), [loadOmm]);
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
        />
      </div>
    </div>
  );
}
