import { glossary } from "@/content/glossary";
import type { BodyObservation, PlanetReport, WeatherData } from "@/types";
import { compassDirection } from "@/utils/direction";
import { formatAngle } from "@/utils/format";
import { formatDateTime, formatTime } from "@/utils/time";
import { InfoTooltip } from "./InfoTooltip";
import { InstrumentPanel } from "./InstrumentPanel";
import { PlanetSkyMap } from "./SkyCharts";
import { WeatherStrip } from "./WeatherStrip";

interface Props {
  weather: WeatherData | null;
  timezone: string;
  weatherLoading: boolean;
  report: PlanetReport;
  now: number;
}

export function PlanetPanel({ weather, timezone, weatherLoading, report, now }: Props) {

  return (
    <InstrumentPanel aria-labelledby="planet-title">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Gezegenler</p>
          <h2 id="planet-title">Bu gece ne görünür</h2>
        </div>
      </div>
      {report.tonight.message && <p className="notice mb-3">{report.tonight.message}</p>}
      <p className="muted text-sm">
        Gece penceresi: {formatDateTime(report.tonight.start, timezone)} → {formatDateTime(report.tonight.end, timezone)}
      </p>
      <div className="sub-panel">
        <PlanetSkyMap samples={report.current} />
      </div>
      <div className="sub-panel">
        <Timeline bodies={report.bodies} start={report.tonight.start} end={report.tonight.end} now={now} timezone={timezone} />
      </div>
      <div className="sub-panel">
        <WeatherStrip weather={weather} start={report.tonight.start} end={report.tonight.end} loading={weatherLoading} />
      </div>
      <div className="list compact">
        {report.bodies.map(body => (
          <article key={body.body} className="planet-row">
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0">{body.body}</h3>
              <span className={body.observable ? "status-pill good" : "status-pill low"}>
                {body.observable ? "Uygun" : "Kapalı"}
              </span>
            </div>
            <p className="mt-1.5 text-sm">
              {body.observable ? "Gözlemlenebilir" : body.reason}
              {body.lowOnHorizon ? " · ufka yakın" : ""}
            </p>
            <dl className="facts">
              <div>
                <dt>Pencere</dt>
                <dd>
                  {body.intervals.length === 0
                    ? "Yok"
                    : body.intervals
                        .map(interval => `${formatTime(interval.start, timezone)}-${formatTime(interval.end, timezone)}`)
                        .join(" · ")}
                </dd>
              </div>
              <div>
                <dt>En iyi</dt>
                <dd>{body.bestTime ? `${formatTime(body.bestTime, timezone)} · ${formatAngle(body.bestAltitude ?? 0)} · ${compassDirection(body.bestAzimuth ?? 0)}` : "Yok"}</dd>
              </div>
              <div>
                <dt>Doğuş</dt>
                <dd>{body.rise ? formatTime(body.rise, timezone) : "Yok"}</dd>
              </div>
              <div>
                <dt>Batış</dt>
                <dd>{body.set ? formatTime(body.set, timezone) : "Yok"}</dd>
              </div>
              <div>
                <dt>Parlaklık <InfoTooltip content={glossary.magnitude} /></dt>
                <dd>{body.magnitude === null ? "Yok" : body.magnitude.toFixed(1)}</dd>
              </div>
              <div>
                <dt>Ekipman</dt>
                <dd>{body.equipment}</dd>
              </div>
              {body.illuminatedPercent !== undefined && (
                <div>
                  <dt>Ay fazı <InfoTooltip content={glossary.moonPhase} /></dt>
                  <dd>
                    {body.phaseName} · {body.illuminatedPercent}%
                  </dd>
                </div>
              )}
            </dl>
          </article>
        ))}
      </div>
    </InstrumentPanel>
  );
}

function Timeline({
  bodies,
  start,
  end,
  now,
  timezone
}: {
  bodies: BodyObservation[];
  start: number;
  end: number;
  now: number;
  timezone: string;
}) {
  const duration = Math.max(1, end - start);
  const nowOffset = Math.min(100, Math.max(0, ((now - start) / duration) * 100));

  return (
    <div className="timeline">
      <p className="sr-only">
        Zaman çizelgesi {formatTime(start, timezone)} ile {formatTime(end, timezone)} arasını gösterir.
      </p>
      <div className="now-marker" style={{ left: `${nowOffset}%` }} />
      {bodies.map(body => (
        <div className="timeline-row" key={body.body}>
          <span>{body.body}</span>
          <div
            role="img"
            aria-label={
              body.intervals.length === 0
                ? `${body.body} bu gece gözlemlenemiyor`
                : `${body.body} gözlem aralıkları: ${body.intervals
                    .map(interval => `${formatTime(interval.start, timezone)} ile ${formatTime(interval.end, timezone)}`)
                    .join(", ")}`
            }
          >
            {body.intervals.map(interval => {
              const left = ((interval.start - start) / duration) * 100;
              const width = ((interval.end - interval.start) / duration) * 100;
              return (
                <i
                  key={`${body.body}-${interval.start}`}
                  className="on"
                  style={{ left: `${left}%`, width: `${Math.max(0.8, width)}%` }}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
