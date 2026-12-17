/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Bu dosya saf bir mimari-snapshot kontrolüdür: davranışı değil, geri dönüşü
// kolay olmayan performans kararlarını belgeler. Davranış testleri için
// chatContext.test.ts, preferences.test.ts, summary.test.ts, storage.test.ts,
// iss.test.ts ve planets.test.ts kullanılır.

const root = resolve(process.cwd(), "src");

function readSource(relativePath: string): string {
  return readFileSync(resolve(root, relativePath), "utf8");
}

describe("Architecture snapshot", () => {
  it("SummaryPanel does not re-introduce the heavy GlassCard", () => {
    const content = readSource("components/SummaryPanel.tsx");
    expect(content).not.toContain("GlassCard");
  });

  it("GlassButton stays detached from the Liquid Glass renderer", () => {
    const content = readSource("components/liquid-glass/glass-button.tsx");
    expect(content).not.toContain("@ui-sdk/react/button");
    expect(content).not.toContain("./engine");
    expect(content).not.toContain("./glass-layer");
  });

  it("the instrument-panel base rule stays blur-free", () => {
    const styles = readSource("styles.css");
    const start = styles.indexOf(".instrument-panel");
    const end = styles.indexOf(".night-vision .instrument-panel");
    const panelRule = end > start ? styles.slice(start, end) : styles.slice(start, start + 600);
    expect(panelRule).not.toContain("backdrop-filter");
    expect(panelRule).toContain("content-visibility: auto");
  });

  it("the launches list stays in a fixed-height scrollable container", () => {
    const styles = readSource("styles.css");
    expect(styles).toContain("launches-scroll");
  });

  it("keeps source files free of removed @ui-sdk imports", () => {
    const offenders = walkSourceFiles(root).filter(file => /from\s+["']@ui-sdk\//.test(readFileSync(file, "utf8")));
    expect(offenders.map(file => file.replace(root, ""))).toEqual([]);
  });

  it("keeps ISS comparison details collapsed and explains the recommended pass and chart", () => {
    const content = readSource("components/IssPanel.tsx");
    expect(content).toContain("<details className=\"comparison-block\">");
    expect(content).toContain("Önerilen: görünür geçişler içindeki en yüksek tepe açısına sahip.");
    expect(content).toContain("Karanlıkta görünür bölüm");
    expect(content).toContain("pass-row-recommended");
  });

  it("keeps the actual next launch separate from filtered results", () => {
    const content = readSource("components/LaunchesPanel.tsx");
    expect(content).toContain("getLaunchListFocus(data, filtered, now, filtersActive)");
    expect(content).toContain("Filtrede en yakın");
    expect(content).toContain("Görev ve fırlatma detayları");
  });

  it("keeps key planet observing metrics visible and secondary data expandable", () => {
    const content = readSource("components/PlanetPanel.tsx");
    expect(content).toContain("Gözlem için uygun");
    expect(content).toContain("Gözlemlenemiyor");
    expect(content).toContain("planet-primary-metrics");
    expect(content).toContain("Diğer astronomi verileri");
  });

  it("renders cloud chart hours and values as visible text", () => {
    const content = readSource("components/WeatherStrip.tsx");
    expect(content).toContain("<time className=\"cloud-hour-label\"");
    expect(content).toContain("className=\"cloud-hour-value\"");
    expect(content).toContain("Saatlik model tahmini");
    expect(content).toContain("yerel ölçüm değildir");
  });

  it("describes the plotted planet positions in the screen-reader label", () => {
    const content = readSource("components/SkyCharts.tsx");
    expect(content).toContain("Gökyüzü kutupsal haritası");
    expect(content).toContain("compassDirection(sample.azimuth)");
    expect(content).toContain("sample.altitude");
  });

  it("keeps the simple-mode location control available and removes its duplicate toggle", () => {
    const dashboard = readSource("components/Dashboard.tsx");
    const topbar = readSource("components/TopBar.tsx");
    const settings = readSource("components/SettingsPanel.tsx");
    expect(dashboard).toContain("simple-location-disclosure");
    expect(topbar).toContain('LiteSwitch label="Basit mod"');
    expect(settings).not.toContain("Basit mod");
  });

  it("exposes accessible chat cancellation, retry, copy, and live status controls", () => {
    const content = readSource("components/ChatBox.tsx");
    expect(content).toContain("controller.abort()");
    expect(content).toContain("retryLastQuestion");
    expect(content).toContain("navigator.clipboard.writeText");
    expect(content).toContain('role="log"');
    expect(content).toContain("aria-live=\"polite\"");
  });

  it("keeps tooltips dismissible and contained for pointer and keyboard users", () => {
    const content = readSource("components/InfoTooltip.tsx");
    expect(content).toContain('event.key === "Escape"');
    expect(content).toContain('document.addEventListener("pointerdown"');
    expect(content).toContain("wrapperRef.current.contains");
    expect(content).toContain("setOpen(true)");
    expect(content).not.toContain("setOpen(previous => !previous)");
    expect(content).toContain('role="tooltip"');
  });

  it("provides mobile layouts for chat, settings, and tooltip content", () => {
    const styles = readSource("styles.css");
    expect(styles).toContain(".chat-form-actions");
    expect(styles).toContain(".settings-grid");
    expect(styles).toContain("env(safe-area-inset-bottom)");
  });
});

function walkSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return walkSourceFiles(path);
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}
