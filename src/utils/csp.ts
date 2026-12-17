export interface CspOptions {
  llDev?: boolean;
  celestrakUrl?: string | null | undefined;
  frameAncestors?: boolean;
}

const defaultConnectSources = [
  "https://api.deepseek.com",
  "https://ll.thespacedevs.com",
  "https://celestrak.org",
  "https://api.open-meteo.com",
  "https://geocoding-api.open-meteo.com",
  "https://api.duckduckgo.com",
  "https://en.wikipedia.org"
];

const devLaunchHost = "https://lldev.thespacedevs.com";

function originOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function buildContentSecurityPolicy(options: CspOptions = {}): string {
  const connectSources = ["'self'"];
  if (options.llDev) {
    connectSources.push(devLaunchHost);
  }
  for (const source of defaultConnectSources) {
    if (options.llDev && source === "https://ll.thespacedevs.com") {
      continue;
    }
    connectSources.push(source);
  }
  const customCelestrakOrigin = originOf(options.celestrakUrl);
  if (customCelestrakOrigin && !connectSources.includes(customCelestrakOrigin)) {
    connectSources.push(customCelestrakOrigin);
  }

  const directives = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https:",
    `connect-src ${connectSources.join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'"
  ];
  if (options.frameAncestors) {
    directives.push("frame-ancestors 'none'");
  }
  return directives.join("; ");
}
