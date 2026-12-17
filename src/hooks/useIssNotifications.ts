import { useEffect, useState } from "react";
import type { IssPass } from "../types";
import { formatTime } from "../utils/time";
import { nextAlert, timeoutStepMs } from "../utils/issAlerts";
import { shouldScheduleIssNotification } from "../utils/notificationPreferences";

export type NotificationPermissionState = NotificationPermission | "unsupported";

interface IssNotificationState {
  permission: NotificationPermissionState;
  requestPermission: () => Promise<NotificationPermissionState>;
}

export function useIssNotifications(
  passes: IssPass[],
  timezone: string,
  enabled: boolean,
  leadMinutes: number
): IssNotificationState {
  const supported = typeof window !== "undefined" && "Notification" in window;
  const [permission, setPermission] = useState<NotificationPermissionState>(() => (
    supported ? Notification.permission : "unsupported"
  ));

  useEffect(() => {
    if (!supported) return;
    const sync = () => setPermission(Notification.permission);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  }, [supported]);

  useEffect(() => {
    if (!supported || !shouldScheduleIssNotification(enabled, permission)) return;

    let timer: number | null = null;
    let disposed = false;

    const clearTimer = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };

    const schedule = () => {
      if (disposed) return;
      const now = Date.now();
      const alert = nextAlert(passes, now, leadMinutes * 60_000, time => formatTime(time, timezone));
      if (!alert) return;

      const delay = timeoutStepMs(alert.fireAt, now);
      timer = window.setTimeout(() => {
        timer = null;
        if (disposed) return;
        const current = Date.now();
        if (current >= alert.fireAt && current < alert.visibleStart) {
          new Notification(alert.title, { body: alert.body, tag: `iss-${alert.passId}` });
        }
        schedule();
      }, delay);
    };

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;
      clearTimer();
      schedule();
    };

    schedule();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", handleVisibility);
      clearTimer();
    };
  }, [passes, permission, supported, timezone, enabled, leadMinutes]);

  const requestPermission = async (): Promise<NotificationPermissionState> => {
    if (!supported) return "unsupported";
    const next = await Notification.requestPermission();
    setPermission(next);
    return next;
  };

  return { permission, requestPermission };
}
