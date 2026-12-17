import { useEffect, useRef } from "react";
import { canAutoRefresh, nextAutoRefreshDelay } from "@/utils/autoRefresh";

interface Options {
  run: () => void;
  intervalMs: number;
  resetKey: string | number;
  retryAt?: number | undefined;
}

export function useAutoRefresh({ run, intervalMs, resetKey, retryAt }: Options): void {
  const runRef = useRef(run);
  const lastRunRef = useRef(Date.now());
  const previousResetRef = useRef(resetKey);

  useEffect(() => {
    runRef.current = run;
  }, [run]);

  useEffect(() => {
    if (previousResetRef.current !== resetKey) {
      previousResetRef.current = resetKey;
      lastRunRef.current = Date.now();
    }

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
      clearTimer();
      const delay = nextAutoRefreshDelay({
        now: Date.now(),
        lastRunAt: lastRunRef.current,
        intervalMs,
        retryAt
      });
      timer = window.setTimeout(fire, delay);
    };

    const fire = () => {
      timer = null;
      if (disposed) return;
      const now = Date.now();
      if (!canAutoRefresh({ visibility: document.visibilityState, now, retryAt })) {
        if (document.visibilityState === "visible") {
          schedule();
        }
        return;
      }
      lastRunRef.current = now;
      runRef.current();
      schedule();
    };

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") {
        clearTimer();
        return;
      }
      schedule();
    };

    schedule();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      disposed = true;
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [intervalMs, resetKey, retryAt]);
}
