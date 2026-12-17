import { describe, expect, it } from "vitest";
import { locationAppliedMessage, translateGeolocationError } from "../utils/locationMessages";

describe("translateGeolocationError", () => {
  it("translates permission denied into clear Turkish", () => {
    expect(translateGeolocationError(1)).toContain("Konum izni");
  });

  it("translates position unavailable into clear Turkish", () => {
    expect(translateGeolocationError(2)).toContain("belirlenemedi");
  });

  it("translates timeout into clear Turkish", () => {
    expect(translateGeolocationError(3)).toContain("zaman aşımına");
  });

  it("falls back to a helpful Turkish message for unknown errors", () => {
    expect(translateGeolocationError(undefined)).toContain("Tarayıcı konumu");
  });
});

describe("locationAppliedMessage", () => {
  it("mentions which calculations update after a location change", () => {
    const msg = locationAppliedMessage("Ankara, Türkiye");
    expect(msg).toContain("Ankara, Türkiye");
    expect(msg).toContain("ISS");
    expect(msg).toContain("hava durumu");
  });
});
