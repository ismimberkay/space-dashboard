import { memo, useState } from "react";
import { useInterval } from "@/hooks/useInterval";
import { ageLabel } from "@/utils/format";

export const RelativeAge = memo(function RelativeAge({ timestamp }: { timestamp: number | null }) {
  const [, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), 60000);
  return <>{ageLabel(timestamp)}</>;
});
