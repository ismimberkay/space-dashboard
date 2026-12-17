import { describe, expect, it } from "vitest";
import { chatModeLabel, currentChatMode } from "../api/deepseekChat";

// 2026-12-07 is a Monday, 2026-12-12 is a Saturday.
const monday = (hour: number, minute = 0) => Date.UTC(2026, 11, 7, hour, minute, 0);
const friday = (hour: number, minute = 0) => Date.UTC(2026, 11, 11, hour, minute, 0);
const saturday = (hour: number, minute = 0) => Date.UTC(2026, 11, 12, hour, minute, 0);
const sunday = (hour: number, minute = 0) => Date.UTC(2026, 11, 13, hour, minute, 0);

describe("currentChatMode (UTC schedule)", () => {
  it("is verified just before the first weekday peak window", () => {
    expect(currentChatMode(monday(0, 59))).toBe("verified");
  });

  it("is fast at the start of the first peak window (01:00 UTC)", () => {
    expect(currentChatMode(monday(1, 0))).toBe("fast");
    expect(currentChatMode(monday(3, 59))).toBe("fast");
  });

  it("is verified when the first peak window ends (04:00 UTC)", () => {
    expect(currentChatMode(monday(4, 0))).toBe("verified");
    expect(currentChatMode(monday(5, 59))).toBe("verified");
  });

  it("is fast in the second peak window (06:00-10:00 UTC)", () => {
    expect(currentChatMode(monday(6, 0))).toBe("fast");
    expect(currentChatMode(friday(9, 59))).toBe("fast");
  });

  it("is verified when the second peak window ends (10:00 UTC)", () => {
    expect(currentChatMode(monday(10, 0))).toBe("verified");
    expect(currentChatMode(friday(15, 30))).toBe("verified");
  });

  it("is always verified on weekends, even inside peak hours", () => {
    expect(currentChatMode(saturday(7, 0))).toBe("verified");
    expect(currentChatMode(sunday(2, 30))).toBe("verified");
  });

  it("ignores the local timezone and relies on UTC fields only", () => {
    // 03:30 UTC Monday is 06:30 in Europe/Istanbul; the result must still be the UTC decision.
    const timestamp = monday(3, 30);
    expect(new Date(timestamp).getUTCHours()).toBe(3);
    expect(currentChatMode(timestamp)).toBe("fast");
  });
});

describe("chatModeLabel", () => {
  it("labels fast and verified modes in Turkish", () => {
    expect(chatModeLabel("fast")).toBe("Hızlı mod (site verisi)");
    expect(chatModeLabel("verified")).toBe("Kaynak karşılaştırmalı mod (site verisi + web özeti)");
  });
});
