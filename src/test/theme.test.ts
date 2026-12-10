import { describe, expect, it } from "vitest";
import { appThemeClass, resolveTheme } from "../utils/theme";

describe("resolveTheme", () => {
  it("follows the system theme when preference is system", () => {
    expect(resolveTheme("system", "dark")).toBe("dark");
    expect(resolveTheme("system", "light")).toBe("light");
  });

  it("uses the manual preference when it is explicit", () => {
    expect(resolveTheme("dark", "light")).toBe("dark");
    expect(resolveTheme("light", "dark")).toBe("light");
  });
});

describe("appThemeClass", () => {
  it("returns dark observatory class when night vision is off", () => {
    expect(appThemeClass("dark", false)).toBe("app dark");
  });

  it("returns light class when light theme is resolved", () => {
    expect(appThemeClass("light", false)).toBe("app light");
  });

  it("appends night vision class when night vision is on", () => {
    expect(appThemeClass("dark", true)).toBe("app dark night-vision");
    expect(appThemeClass("light", true)).toBe("app light night-vision");
  });
});
