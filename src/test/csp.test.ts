import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "../utils/csp";

function directive(policy: string, name: string): string | undefined {
  return policy.split("; ").find(item => item.startsWith(`${name} `));
}

describe("buildContentSecurityPolicy", () => {
  it("keeps the script and style baseline locked down", () => {
    const policy = buildContentSecurityPolicy();
    expect(directive(policy, "default-src")).toBe("default-src 'self'");
    expect(directive(policy, "script-src")).toBe("script-src 'self'");
    expect(directive(policy, "object-src")).toBe("object-src 'none'");
    expect(directive(policy, "base-uri")).toBe("base-uri 'self'");
    expect(directive(policy, "form-action")).toBe("form-action 'none'");
    expect(directive(policy, "worker-src")).toBe("worker-src 'self' blob:");
  });

  it("allows only https images, matching the url guard", () => {
    const policy = buildContentSecurityPolicy();
    expect(directive(policy, "img-src")).toBe("img-src 'self' https:");
  });

  it("does not allow the dev launch host in a normal build", () => {
    const connect = directive(buildContentSecurityPolicy(), "connect-src") ?? "";
    expect(connect).toContain("https://ll.thespacedevs.com");
    expect(connect).not.toContain("lldev.thespacedevs.com");
  });

  it("adds the dev launch host only when requested", () => {
    const connect = directive(buildContentSecurityPolicy({ llDev: true }), "connect-src") ?? "";
    expect(connect).toContain("https://lldev.thespacedevs.com");
    expect(connect).not.toContain("https://ll.thespacedevs.com");
  });

  it("adds a configured CelesTrak origin instead of failing the request", () => {
    const connect = directive(buildContentSecurityPolicy({ celestrakUrl: "https://celestrak.example/gp?CATNR=25544" }), "connect-src") ?? "";
    expect(connect).toContain("https://celestrak.example");
    expect(connect).toContain("https://celestrak.org");
  });

  it("ignores an invalid CelesTrak url", () => {
    const connect = directive(buildContentSecurityPolicy({ celestrakUrl: "not a url" }), "connect-src") ?? "";
    expect(connect).toContain("https://celestrak.org");
  });

  it("adds frame-ancestors only for header delivery", () => {
    expect(buildContentSecurityPolicy()).not.toContain("frame-ancestors");
    expect(buildContentSecurityPolicy({ frameAncestors: true })).toContain("frame-ancestors 'none'");
  });

  it("keeps the Vercel header CSP in sync with the built meta CSP", () => {
    const config = JSON.parse(readFileSync(resolve(process.cwd(), "vercel.json"), "utf8")) as {
      headers: Array<{ headers: Array<{ key: string; value: string }> }>;
    };
    const header = config.headers[0]?.headers.find(item => item.key === "Content-Security-Policy");
    expect(header?.value).toBe(buildContentSecurityPolicy({ frameAncestors: true }));
  });
});
