import { useEffect, useState } from "react";
import type { IssPass } from "../types";
import { formatTime } from "../utils/time";
import { defaultLeadMs, nextAlert, timeoutStepMs } from "../utils/issAlerts";

export type NotificationPermissionState = NotificationPermission | "unsupported";

interface IssNotificationState {
  permission: NotificationPermissionState;
  requestPermission: () => Promise<NotificationPermissionState>;
}

export function useIssNotifications(passes: IssPass[], timezone: string): IssNotificationState {
  const supported = typeof window !== "undefined" && "Notification" in window;
  const [permission, setPermission] = useState<NotificationPermissionState>(() => (
    supported ? Notification.permission : "unsupported"
  ));

  useEffect(() => {
    if (!supported || permission !== "granted") return;

    let timer: number | null = null;
    let disposed = false;

    const schedule = () => {
      if (disposed) return;
      const now = Date.now();
      const alert = nextAlert(passes, now, defaultLeadMs, time => formatTime(time, timezone));
      if (!alert) return;

      const delay = timeoutStepMs(alert.fireAt, now);
      timer = window.setTimeout(() => {
        if (disposed) return;
        if (Date.now() >= alert.fireAt) {
          new Notification(alert.title, { body: alert.body, tag: `iss-${alert.passId}` });
        } else {
          schedule();
        }
      }, delay);
    };

    schedule();
    return () => {
      disposed = true;
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [passes, permission, supported, timezone]);

  const requestPermission = async (): Promise<NotificationPermissionState> => {
    if (!supported) return "unsupported";
    const next = await Notification.requestPermission();
    setPermission(next);
    return next;
  };

  return { permission, requestPermission };
}
