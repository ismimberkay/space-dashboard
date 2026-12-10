/// <reference types="node" />
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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
});
