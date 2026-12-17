import { describe, expect, it } from "vitest";
import {
  isIssNotificationLeadMinutes,
  issNotificationLeadMinutes,
  shouldScheduleIssNotification
} from "../utils/notificationPreferences";

describe("ISS notification preferences", () => {
  it("accepts only the supported lead times", () => {
    expect(issNotificationLeadMinutes).toEqual([5, 10, 15, 30]);
    expect(isIssNotificationLeadMinutes(5)).toBe(true);
    expect(isIssNotificationLeadMinutes(10)).toBe(true);
    expect(isIssNotificationLeadMinutes(12)).toBe(false);
    expect(isIssNotificationLeadMinutes("10")).toBe(false);
  });

  it("schedules only when the in-app switch and browser permission are both enabled", () => {
    expect(shouldScheduleIssNotification(true, "granted")).toBe(true);
    expect(shouldScheduleIssNotification(false, "granted")).toBe(false);
    expect(shouldScheduleIssNotification(true, "default")).toBe(false);
    expect(shouldScheduleIssNotification(true, "denied")).toBe(false);
    expect(shouldScheduleIssNotification(true, "unsupported")).toBe(false);
  });
});
