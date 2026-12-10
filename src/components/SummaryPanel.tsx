import { memo } from "react";
import { isExactLaunchPrecision } from "@/api/launches";
import { glossary } from "@/content/glossary";
import type { IssPass, LaunchItem, OmmRecord, PlanetReport, WeatherData } from "@/types";
import { cloudCoverNear, findMoon } from "@/utils/summary";
import { formatCloud, formatCountdown } from "@/utils/format";
import { formatDateTime, formatTime } from "@/utils/time";
import { InfoTooltip } from "./InfoTooltip";
import { InstrumentPanel } from "./InstrumentPanel";

interface Props {
  launches: LaunchItem[];
  weather: WeatherData | null;
  timezone: string;
  omm: OmmRecord | null;
  planets: PlanetReport;
  visibleIssPasses: IssPass[];
  issLoading: boolean;
  now: number;
  simpleMode: boolean;
}

export const SummaryPanel = memo(function SummaryPanel({ launches, weather, timezone, omm, planets, visibleIssPasses, issLoading, now, simpleMode }: Props) {
  const nextLaunch = launches.find(item => item.net && Date.parse(item.net) > now);
  const nextLaunchTime = nextLaunch?.net ? Date.parse(nextLaunch.net) : null;
  const nextLaunchExact = nextLaunch ? isExactLaunchPrecision(nextLaunch.netPrecision) : false;
  const observable = planets.bodies.filter(item => item.observable).map(item => item.body);
  const cloud = cloudCoverNear(weather, now);
  const nextIss = visibleIssPasses.find(pass => pass.end > now) ?? null;
  const moon = findMoon(planets);

  return (
    <InstrumentPanel className={simpleMode ? "summary summary-simple" : "summary"} aria-labelledby="summary-title">
      <div className="mb-3">
        <p className="eyebrow">{simpleMode ? "Basit görünüm" : "Bu gece"}</p>
        <h2 id="summary-title">Tek bakışta</h2>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="summary-tile">
          <span className="summary-label">
            Sonraki fırlatma
            <InfoTooltip content={glossary.netPrecision} />
          </span>
          <strong className="summary-value">{nextLaunch ? nextLaunch.name : "Veri yok"}</strong>
          <small className="summary-meta">
            {nextLaunchTime !== null && nextLaunchExact
              ? `${formatDateTime(nextLaunchTime, timezone)} · T-${formatCountdown(nextLaunchTime, now)}`
              : nextLaunch?.net
                ? "Kesin saat yok"
                : "Bekleniyor"}
          </small>
        </div>

        <div className="summary-tile">
          <span className="summary-label">
            ISS geçişi
            <InfoTooltip content={glossary.issPass} />
          </span>
          <strong className="summary-value">
            {!omm ? "Yörünge yok" : issLoading ? "Hesaplanıyor" : nextIss ? "Var" : "Yok"}
          </strong>
          <small className="summary-meta">
            {nextIss
              ? `${formatDateTime(nextIss.start, timezone)} · tepe ${Math.round(nextIss.maxElevation)}°${nextIss.visibleStart !== null && nextIss.visibleEnd !== null ? ` · görünür ${formatTime(nextIss.visibleStart, timezone)}-${formatTime(nextIss.visibleEnd, timezone)}` : ""}`
              : omm && !issLoading
                ? "7 gün içinde görünür geçiş yok"
                : omm ? "7 günlük tahmin hazırlanıyor" : "CelesTrak bekleniyor"}
          </small>
        </div>

        <div className="summary-tile">
          <span className="summary-label">Görülebilecek gezegenler</span>
          <strong className="summary-value">{observable.length}</strong>
          <small className="summary-meta">{observable.length ? observable.join(", ") : "Bu gece uygun değil"}</small>
        </div>

        <div className="summary-tile">
          <span className="summary-label">
            Bulut oranı
            <InfoTooltip content={glossary.cloudCover} />
          </span>
          <strong className="summary-value">{formatCloud(cloud)}</strong>
          <small className="summary-meta">Weather data by Open-Meteo.com</small>
        </div>

        {simpleMode && moon && moon.illuminatedPercent !== undefined && (
          <div className="summary-tile">
            <span className="summary-label">
              Ay evresi
              <InfoTooltip content={glossary.moonPhase} />
            </span>
            <strong className="summary-value">{moon.phaseName ?? "Bilinmiyor"}</strong>
            <small className="summary-meta">%{moon.illuminatedPercent} aydınlık</small>
          </div>
        )}
      </div>
      {simpleMode && (
        <p className="muted mt-3 text-sm">
          Teknik tablolar, gökyüzü haritaları ve geçiş listeleri gizli. Detaylı görünüm için “Basit mod” anahtarını kapatın.
        </p>
      )}
    </InstrumentPanel>
  );
});
