import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchLaunches } from "./api/launches";
import { fetchIssOmm } from "./api/omm";
import { fetchWeather } from "./api/weather";
import { Dashboard } from "./components/Dashboard";
import { SpaceBackdrop } from "./components/SpaceBackdrop";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useSystemTheme } from "./hooks/useSystemTheme";
import type { CachedResult, LaunchData, LocationInfo, OmmRecord, ThemePreference, WeatherData } from "./types";
import { booleanValue, isRecord, numberValue, stringValue } from "./utils/guards";
import { appThemeClass, resolveTheme } from "./utils/theme";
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

function isBoolean(value: unknown): value is boolean {
  return booleanValue(value) !== null;
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

export default function App() {
  const [location, setLocation] = useLocalStorage<LocationInfo>("space-dashboard.location", defaultLocation, isLocationInfo);
  const [utcMode, setUtcMode] = useLocalStorage<boolean>("space-dashboard.utcMode", false, isBoolean);
  const [nightVision, setNightVision] = useLocalStorage<boolean>("space-dashboard.nightVision", false, isBoolean);
  const [simpleMode, setSimpleMode] = useLocalStorage<boolean>("space-dashboard.simpleMode", false, isBoolean);
  const [themePreference, setThemePreference] = useLocalStorage<ThemePreference>("space-dashboard.theme", "system", isThemePreference);
  const [deepSeekApiKey, setDeepSeekApiKey] = useLocalStorage<string>("space-dashboard.deepseekApiKey", "", isString);
  const systemTheme = useSystemTheme();
  const resolvedTheme = resolveTheme(themePreference, systemTheme);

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
          utcMode={utcMode}
          setUtcMode={setUtcMode}
          nightVision={nightVision}
          setNightVision={setNightVision}
          simpleMode={simpleMode}
          setSimpleMode={setSimpleMode}
          themePreference={themePreference}
          setThemePreference={setThemePreference}
          resolvedTheme={resolvedTheme}
          deepSeekApiKey={deepSeekApiKey}
          setDeepSeekApiKey={setDeepSeekApiKey}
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
