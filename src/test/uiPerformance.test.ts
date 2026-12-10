/// <reference types="node" />
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src");

function readSource(relativePath: string): string {
  return readFileSync(resolve(root, relativePath), "utf8");
}

// ---------------------------------------------------------------------------
// Render mimarisi
// ---------------------------------------------------------------------------
describe("UI performance architecture", () => {
  it("avoids heavy WebGL GlassCard in SummaryPanel", () => {
    const content = readSource("components/SummaryPanel.tsx");
    expect(content).not.toContain("GlassCard");
    expect(content).toContain("summary-tile");
  });

  it("keeps GlassButton detached from the Liquid Glass renderer", () => {
    const content = readSource("components/liquid-glass/glass-button.tsx");
    expect(content).not.toContain("@ui-sdk/react/button");
    expect(content).not.toContain("./engine");
    expect(content).not.toContain("./glass-layer");
    expect(content).toContain("<button");
  });

  it("avoids GlassInput and GlassSelect in LocationPanel and LaunchesPanel", () => {
    const location = readSource("components/LocationPanel.tsx");
    const launches = readSource("components/LaunchesPanel.tsx");
    expect(location).not.toContain("GlassInput");
    expect(launches).not.toContain("GlassInput");
    expect(launches).not.toContain("GlassSelect");
  });

  it("uses LiteSwitch in TopBar and IssPanel", () => {
    const topBar = readSource("components/TopBar.tsx");
    const iss = readSource("components/IssPanel.tsx");
    const liteSwitch = readSource("components/LiteSwitch.tsx");
    expect(topBar).toContain("LiteSwitch");
    expect(iss).toContain("LiteSwitch");
    expect(liteSwitch).toContain('type="checkbox"');
  });

  it("isolates fast timers to small subcomponents", () => {
    const topBar = readSource("components/TopBar.tsx");
    const issPanel = readSource("components/IssPanel.tsx");
    const launchesPanel = readSource("components/LaunchesPanel.tsx");
    expect(topBar).toContain("const Clock = memo");
    expect(issPanel).toContain("IssLiveMetrics");
    expect(launchesPanel).toContain("NextLaunch");
    expect(launchesPanel).toContain("LaunchRefreshButton");
  });
});

// ---------------------------------------------------------------------------
// CSS
// ---------------------------------------------------------------------------
describe("CSS performance", () => {
  it("keeps panel glass lightweight: no backdrop-filter in .instrument-panel base rule", () => {
    const styles = readSource("styles.css");
    // .instrument-panel bölümünü .night-vision .instrument-panel'den öncesine kadar al
    const start = styles.indexOf(".instrument-panel");
    const end = styles.indexOf(".night-vision .instrument-panel");
    const panelRule = end > start ? styles.slice(start, end) : styles.slice(start, start + 600);
    expect(panelRule).not.toContain("backdrop-filter");
    expect(panelRule).toContain("content-visibility: auto");
  });

  it("includes launches-scroll for fixed-height scrollable list", () => {
    const styles = readSource("styles.css");
    expect(styles).toContain("launches-scroll");
  });

  it("defines lightweight glass CSS utility classes", () => {
    const styles = readSource("styles.css");
    expect(styles).toContain("glass-field");
    expect(styles).toContain("glass-lite-button");
    expect(styles).toContain("lite-switch");
  });
});

// ---------------------------------------------------------------------------
// Yeni özellikler: chatbox
// ---------------------------------------------------------------------------
describe("ChatBox feature", () => {
  it("only renders when an API key is provided", () => {
    const dashboard = readSource("components/Dashboard.tsx");
    // chatReady kontrolü olmadan ChatBox render edilmemeli
    expect(dashboard).toContain("chatReady");
    expect(dashboard).toContain("{chatReady && <ChatBox");
  });

  it("stores the API key via useLocalStorage, not hardcoded", () => {
    const app = readSource("App.tsx");
    expect(app).toContain("deepseekApiKey");
    expect(app).toContain("useLocalStorage");
    // Gerçek anahtar değeri kesinlikle kod içinde olmamalı
    expect(app).not.toMatch(/sk-[a-zA-Z0-9]{8}/);
  });

  it("includes chat mode indicator in ChatBox", () => {
    const chatbox = readSource("components/ChatBox.tsx");
    expect(chatbox).toContain("chatModeLabel");
    expect(chatbox).toContain("chat-mode-indicator");
  });

  it("computes chat mode purely from UTC, not local timezone", () => {
    const deepseek = readSource("api/deepseekChat.ts");
    expect(deepseek).toContain("getUTCDay");
    expect(deepseek).toContain("getUTCHours");
    expect(deepseek).not.toContain("getDay()");
    expect(deepseek).not.toContain("getHours()");
  });
});

// ---------------------------------------------------------------------------
// Yeni özellikler: tema ve basit mod
// ---------------------------------------------------------------------------
describe("Theme and simple mode", () => {
  it("persists theme preference via useLocalStorage in App", () => {
    const app = readSource("App.tsx");
    expect(app).toContain("themePreference");
    expect(app).toContain("space-dashboard.theme");
  });

  it("persists simple mode via useLocalStorage in App", () => {
    const app = readSource("App.tsx");
    expect(app).toContain("simpleMode");
    expect(app).toContain("space-dashboard.simpleMode");
  });

  it("resolves system theme via matchMedia in useSystemTheme", () => {
    const hook = readSource("hooks/useSystemTheme.ts");
    expect(hook).toContain("matchMedia");
    expect(hook).toContain("prefers-color-scheme");
  });

  it("propagates theme to <html> element in App", () => {
    const app = readSource("App.tsx");
    expect(app).toContain("document.documentElement");
    expect(app).toContain("classList.toggle");
  });
});

// ---------------------------------------------------------------------------
// Yeni özellikler: tooltip sistemi
// ---------------------------------------------------------------------------
describe("InfoTooltip", () => {
  it("adds aria-describedby and role tooltip for accessibility", () => {
    const tooltip = readSource("components/InfoTooltip.tsx");
    expect(tooltip).toContain('role="tooltip"');
    expect(tooltip).toContain("aria-describedby");
    expect(tooltip).toContain("aria-expanded");
  });

  it("cleans up global listeners on unmount", () => {
    const tooltip = readSource("components/InfoTooltip.tsx");
    expect(tooltip).toContain("removeEventListener");
    expect(tooltip).toContain("return () =>");
  });

  it("glossary covers expected technical terms", () => {
    const glossary = readSource("content/glossary.ts");
    for (const term of ["issPass", "maxElevation", "cloudCover", "utcMode", "nightVision", "moonPhase", "orbitAge", "netPrecision"]) {
      expect(glossary).toContain(term);
    }
  });
});

// ---------------------------------------------------------------------------
// ISS Worker yalıtımı
// ---------------------------------------------------------------------------
describe("ISS Worker isolation", () => {
  it("tracks weatherFetchedAt instead of full weather object to avoid spurious restarts", () => {
    const hook = readSource("hooks/useIssWorker.ts");
    expect(hook).toContain("weatherFetchedAt");
    expect(hook).not.toMatch(/\], \[omm, location, weather\]/);
  });

  it("terminates the previous worker before starting a new one", () => {
    const hook = readSource("hooks/useIssWorker.ts");
    expect(hook).toContain("workerRef.current.terminate()");
    expect(hook).toContain("worker.terminate()");
  });
});
