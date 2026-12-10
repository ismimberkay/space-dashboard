import { memo, useEffect, useRef, useState } from "react";

interface Props {
  retryAt: number;
  onComplete?: () => void;
}

function secondsUntil(retryAt: number): number {
  return Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
}

export const RetryCountdown = memo(function RetryCountdown({ retryAt, onComplete }: Props) {
  const [remaining, setRemaining] = useState(() => secondsUntil(retryAt));
  const onCompleteRef = useRef(onComplete);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    completedRef.current = false;
    setRemaining(secondsUntil(retryAt));
    const id = window.setInterval(() => {
      const next = secondsUntil(retryAt);
      setRemaining(current => (current === next ? current : next));
      if (next === 0) {
        window.clearInterval(id);
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current?.();
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [retryAt]);

  if (remaining <= 0) {
    return <span className="mono">Yeniden denenebilir</span>;
  }

  return <span className="mono">Yeniden deneme: {remaining} saniye</span>;
});
