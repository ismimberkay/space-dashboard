import { describe, expect, it } from "vitest";
import { tutorialSteps, tutorialSummary } from "../content/tutorial";

describe("tutorial content", () => {
  it("contains eight ordered tutorial steps", () => {
    expect(tutorialSteps).toHaveLength(8);
    expect(tutorialSteps.map(step => step.id)).toEqual([
      "location",
      "summary",
      "launches",
      "iss",
      "planets",
      "sky-maps",
      "conditions",
      "data-status"
    ]);
  });

  it("uses unique identifiers", () => {
    const identifiers = new Set(tutorialSteps.map(step => step.id));

    expect(identifiers.size).toBe(tutorialSteps.length);
  });

  it("gives every step actionable instructions and an expected result", () => {
    for (const step of tutorialSteps) {
      expect(step.title.trim().length).toBeGreaterThan(0);
      expect(step.purpose.trim().length).toBeGreaterThan(0);
      expect(step.actions.length).toBeGreaterThanOrEqual(5);
      expect(step.actions.every(action => action.trim().length > 0)).toBe(true);
      expect(step.expected.trim().length).toBeGreaterThan(0);
    }
  });

  it("covers the primary application features", () => {
    const content = JSON.stringify(tutorialSteps).toLocaleLowerCase("tr-TR");

    expect(content).toContain("konum");
    expect(content).toContain("fırlatma");
    expect(content).toContain("iss");
    expect(content).toContain("gezegen");
    expect(content).toContain("bulut");
    expect(content).toContain("gece görüşü");
    expect(content).toContain("bayat veri");
  });

  it("provides a meaningful summary", () => {
    expect(tutorialSummary.length).toBeGreaterThan(80);
  });
});
