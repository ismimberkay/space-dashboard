import type { ThemePreference } from "../types";

export const legacyApiKeyStorageKey = "space-dashboard.deepseekApiKey";

interface RemovableStorage {
  removeItem(key: string): void;
}

export function purgeLegacyApiKey(storage: RemovableStorage | null | undefined): void {
  if (!storage) return;
  try {
    storage.removeItem(legacyApiKeyStorageKey);
  } catch {
    // Storage may be disabled; the key simply stays where it is.
  }
}

export function isBooleanPreference(value: unknown): value is boolean {
  return typeof value === "boolean";
}

export function isStringPreference(value: unknown): value is string {
  return typeof value === "string";
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function cycleThemePreference(value: ThemePreference): ThemePreference {
  if (value === "system") return "dark";
  if (value === "dark") return "light";
  return "system";
}
