import { describe, expect, it } from "vitest";
import { glossary } from "../content/glossary";

describe("data limitation explanations", () => {
  it("explains that an ISS pass prediction depends on orbit-data age and sampled modeling", () => {
    expect(glossary.issPass).toMatch(/yörünge|OMM/i);
    expect(glossary.issPass).toMatch(/tahmin|hesap/i);
    expect(glossary.visibleWindow).toMatch(/6°/);
    expect(glossary.visibleWindow).toMatch(/bulut.*dahil edilmez/i);
    expect(glossary.orbitAge).toMatch(/zaman|sapma|gün/i);
  });

  it("distinguishes planetary geometry from real viewing conditions", () => {
    expect(glossary.planetVisibility).toMatch(/10 dakika/i);
    expect(glossary.planetVisibility).toMatch(/engel|bulut|ufuk/i);
    expect(glossary.planetVisibility).toMatch(/6°/);
  });

  it("describes cloud cover as a model forecast, not a local observation", () => {
    expect(glossary.cloudCover).toMatch(/tahmin/i);
    expect(glossary.cloudCover).toMatch(/model|ızgara|bölge/i);
    expect(glossary.cloudCover).toMatch(/gözlem/i);
  });

  it("clarifies that launch time precision is not a T-0 guarantee", () => {
    expect(glossary.netPrecision).toMatch(/kaynağın|bildir/i);
    expect(glossary.netPrecision).toMatch(/garanti|kesin/i);
  });

  it("keeps notification wording aligned with configurable lead time", () => {
    expect(glossary.issNotification).toMatch(/seçilen|ayarlanan|tercih edilen/i);
    expect(glossary.issNotification).not.toMatch(/10 dakika önce/);
  });
});
