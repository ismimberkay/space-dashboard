import { createContext, useContext, useMemo, useRef, type ReactNode } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useSessionStorage } from "../hooks/useSessionStorage";
import { useSystemTheme } from "../hooks/useSystemTheme";
import type { ThemePreference } from "../types";
import { resolveTheme } from "../utils/theme";
import { isBooleanPreference, isStringPreference, isThemePreference, purgeLegacyApiKey } from "./preferences";

export interface PreferencesContextValue {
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
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const purged = useRef(false);
  if (!purged.current) {
    purged.current = true;
    purgeLegacyApiKey(typeof localStorage === "undefined" ? null : localStorage);
  }

  const [utcMode, setUtcMode] = useLocalStorage<boolean>("space-dashboard.utcMode", false, isBooleanPreference);
  const [nightVision, setNightVision] = useLocalStorage<boolean>("space-dashboard.nightVision", false, isBooleanPreference);
  const [simpleMode, setSimpleMode] = useLocalStorage<boolean>("space-dashboard.simpleMode", false, isBooleanPreference);
  const [themePreference, setThemePreference] = useLocalStorage<ThemePreference>("space-dashboard.theme", "system", isThemePreference);
  const [deepSeekApiKey, setDeepSeekApiKey] = useSessionStorage<string>("space-dashboard.deepseekApiKey", "", isStringPreference);
  const systemTheme = useSystemTheme();
  const resolvedTheme = resolveTheme(themePreference, systemTheme);

  const value = useMemo<PreferencesContextValue>(() => ({
    utcMode,
    setUtcMode,
    nightVision,
    setNightVision,
    simpleMode,
    setSimpleMode,
    themePreference,
    setThemePreference,
    resolvedTheme,
    deepSeekApiKey,
    setDeepSeekApiKey
  }), [utcMode, setUtcMode, nightVision, setNightVision, simpleMode, setSimpleMode, themePreference, setThemePreference, resolvedTheme, deepSeekApiKey, setDeepSeekApiKey]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const value = useContext(PreferencesContext);
  if (!value) {
    throw new Error("usePreferences yalnızca PreferencesProvider içinde kullanılabilir.");
  }
  return value;
}
