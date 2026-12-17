import type { NotificationPermissionState } from "../hooks/useIssNotifications";

export const issNotificationLeadMinutes = [5, 10, 15, 30] as const;

export type IssNotificationLeadMinutes = typeof issNotificationLeadMinutes[number];

export function isIssNotificationLeadMinutes(value: unknown): value is IssNotificationLeadMinutes {
  return issNotificationLeadMinutes.some(minutes => minutes === value);
}

export function shouldScheduleIssNotification(
  enabled: boolean,
  permission: NotificationPermissionState
): boolean {
  return enabled && permission === "granted";
}
