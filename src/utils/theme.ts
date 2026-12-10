import type { ThemePreference } from "../types";

export function resolveTheme(preference: ThemePreference, systemTheme: "light" | "dark"): "light" | "dark" {
  return preference === "system" ? systemTheme : preference;
}

export function appThemeClass(theme: "light" | "dark", nightVision: boolean): string {
  return ["app", theme, nightVision ? "night-vision" : ""].filter(Boolean).join(" ");
}
