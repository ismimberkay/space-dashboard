import { describe, expect, it } from "vitest";
import { shouldOpenTooltipOnClick } from "../utils/tooltipInteraction";

describe("tooltip click activation", () => {
  it("leaves desktop activation to hover and focus", () => {
    expect(shouldOpenTooltipOnClick("mouse", 1)).toBe(false);
  });

  it("opens idempotently for touch and keyboard activation", () => {
    expect(shouldOpenTooltipOnClick("touch", 1)).toBe(true);
    expect(shouldOpenTooltipOnClick("", 0)).toBe(true);
  });
});
