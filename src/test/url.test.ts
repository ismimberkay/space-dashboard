import { describe, expect, it } from "vitest";
import { safeExternalUrl } from "../utils/url";

describe("safeExternalUrl", () => {
  it("accepts https urls", () => {
    expect(safeExternalUrl("https://example.com/live")).toBe("https://example.com/live");
  });

  it("rejects http urls by default so image and webcast links match the CSP", () => {
    expect(safeExternalUrl("http://example.com/live")).toBeNull();
  });

  it("can opt in to http urls explicitly", () => {
    expect(safeExternalUrl("http://example.com/live", { allowHttp: true })).toBe("http://example.com/live");
  });

  it("rejects scripts, data urls and malformed values", () => {
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,hi")).toBeNull();
    expect(safeExternalUrl("not a url")).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
    expect(safeExternalUrl("")).toBeNull();
  });
});
