import { memo, useState } from "react";
import { useInterval } from "@/hooks/useInterval";
import { RetryCountdown } from "./RetryCountdown";

export const RetryNotice = memo(function RetryNotice({ retryAt }: { retryAt: number | undefined }) {
  const [now, setNow] = useState(Date.now());
  useInterval(() => setNow(Date.now()), 30000);

  if (typeof retryAt !== "number" || retryAt <= now) {
    return null;
  }

  return (
    <p className="notice mt-3" role="status" aria-live="polite">
      <RetryCountdown retryAt={retryAt} />
    </p>
  );
});
