import { useEffect, useRef, useState } from "react";
import type { IssPass, LocationInfo, OmmRecord, WeatherData, WorkerRequest, WorkerResponse } from "../types";

interface WorkerResult {
  passes: IssPass[];
  loading: boolean;
  error: string | null;
}

/**
 * ISS geçiş hesabını Web Worker içinde yürütür.
 *
 * weather objesinin tüm referansı bağımlılık olarak verildiğinde, hava
 * durumu her 30 dakikada bir yenilendiğinde worker gereksiz yere yeniden
 * başlatılıyordu. Artık yalnızca hava durumunun hesaplama için gerçekten
 * önemli olan kısımları (alınan saat) bağımlılık olarak izleniyor:
 * weather.fetchedAt değişince veriler değişmiş demektir.
 */
export function useIssWorker(omm: OmmRecord | null, location: LocationInfo, weather: WeatherData | null, now: number): WorkerResult {
  const [passes, setPasses] = useState<IssPass[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Önceki worker'ı takip etmek için ref; cleanup fonksiyonu içinde kullanılır.
  const workerRef = useRef<Worker | null>(null);

  const weatherFetchedAt = weather?.fetchedAt ?? null;

  useEffect(() => {
    if (!omm) {
      setPasses([]);
      setLoading(false);
      setError(null);
      return;
    }

    // Önceki worker'ı durdur (hâlâ çalışıyorsa)
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }

    const worker = new Worker(new URL("../workers/issPassWorker.ts", import.meta.url), { type: "module" });
    workerRef.current = worker;
    setLoading(true);
    setError(null);

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      // Bu yanıt mevcut worker'dan mı?
      if (workerRef.current !== worker) return;
      if (event.data.type === "success") {
        setPasses(event.data.passes);
        setError(null);
      } else {
        setPasses([]);
        setError(event.data.message);
      }
      setLoading(false);
    };

    const handleError = () => {
      if (workerRef.current !== worker) return;
      setPasses([]);
      setError("ISS geçişleri hesaplanamadı.");
      setLoading(false);
    };

    worker.addEventListener("message", handleMessage);
    worker.addEventListener("error", handleError);

    const request: WorkerRequest = {
      type: "predict",
      omm,
      location,
      // weather her çağrıda aynı nesneyi almak yerine yeni bir kopyayla
      // gönderiliyor; böylece postMessage structured clone gereksiz büyük veri
      // göndermez. Worker zaten kendi kopyasını aldığı için referans önemli değil.
      weather,
      now
    };
    worker.postMessage(request);

    return () => {
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);
      worker.terminate();
      if (workerRef.current === worker) {
        workerRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [omm, location.latitude, location.longitude, location.elevationMeters, weatherFetchedAt, now]);

  return { passes, loading, error };
}
