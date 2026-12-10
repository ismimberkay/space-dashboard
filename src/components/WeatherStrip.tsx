import type { WeatherData } from "../types";
import { formatCloud } from "../utils/format";

interface Props {
  weather: WeatherData | null;
  start: number;
  end: number;
  loading: boolean;
}

export function WeatherStrip({ weather, start, end, loading }: Props) {
  const hours = weather?.hours.filter(item => item.time >= start && item.time <= end) ?? [];
  const duration = Math.max(1, end - start);

  if (loading) {
    return <p className="notice">Bulut tahmini yükleniyor.</p>;
  }

  if (!weather) {
    return <p className="notice">Hava durumu yok. Diğer hesaplar çalışmaya devam eder.</p>;
  }

  return (
    <div>
      <p className="muted">Weather data by Open-Meteo.com</p>
      <div className="cloud-strip" role="img" aria-label="Saatlik bulut örtüsü">
        {hours.map(hour => {
          const left = ((hour.time - start) / duration) * 100;
          const opacity = Math.max(0.12, (hour.cloudCover ?? 0) / 100);
          return <span key={hour.time} title={formatCloud(hour.cloudCover)} style={{ left: `${left}%`, opacity }} />;
        })}
      </div>
    </div>
  );
}
