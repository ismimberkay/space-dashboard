import { useEffect, useRef, useState } from "react";
import type { LocationInfo, PlanetReport, PlanetWorkerRequest, PlanetWorkerResponse } from "../types";

interface PlanetWorkerResult {
  report: PlanetReport | null;
  loading: boolean;
  error: string | null;
}

export function usePlanetWorker(location: LocationInfo, now: number): PlanetWorkerResult {
  const [report, setReport] = useState<PlanetReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    workerRef.current?.terminate();
    const worker = new Worker(new URL("../workers/planetWorker.ts", import.meta.url), { type: "module" });
    workerRef.current = worker;
    setLoading(true);
    setError(null);

    const handleMessage = (event: MessageEvent<PlanetWorkerResponse>) => {
      if (workerRef.current !== worker) return;
      if (event.data.type === "success") {
        setReport(event.data.report);
        setError(null);
      } else {
        setError(event.data.message);
      }
      setLoading(false);
    };
    const handleError = () => {
      if (workerRef.current !== worker) return;
      setError("Gezegen raporu hesaplanamadı.");
      setLoading(false);
    };

    worker.addEventListener("message", handleMessage);
    worker.addEventListener("error", handleError);
    const request: PlanetWorkerRequest = { type: "build", location, now };
    worker.postMessage(request);

    return () => {
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);
      worker.terminate();
      if (workerRef.current === worker) workerRef.current = null;
    };
  }, [location.latitude, location.longitude, location.elevationMeters, now]);

  return { report, loading, error };
}
