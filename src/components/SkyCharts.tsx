import type { BodySampleWithBody, IssPass } from "../types";
import { compassDirection } from "../utils/direction";
import { clamp } from "../utils/math";

export function IssPolarChart({ pass }: { pass: IssPass }) {
  const points = pass.path.map(item => ({ ...pointToSvg(item), visible: item.visible }));
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const visiblePath = visibleSegmentsPath(points);
  const start = points[0];
  const firstPoint = pass.path[0];
  const peak = firstPoint ? pointToSvg(pass.path.reduce((best, item) => (item.elevation > best.elevation ? item : best), firstPoint)) : null;
  const end = points[points.length - 1];

  return (
    <svg
      className="sky-chart"
      viewBox="0 0 240 240"
      role="img"
      aria-label={`ISS ufuk grafiği; yükseklik halkaları, yön ve ${pass.path.length} hesaplama noktası. Kesikli yol gökyüzündeki tüm geçişi, renkli yol karanlıkta görünür bölümü gösterir.`}
    >
      <circle cx="120" cy="120" r="100" />
      <circle cx="120" cy="120" r="50" />
      <line x1="120" y1="20" x2="120" y2="220" />
      <line x1="20" y1="120" x2="220" y2="120" />
      <text x="116" y="16">N</text>
      <text x="224" y="124">W</text>
      <text x="116" y="236">S</text>
      <text x="4" y="124">E</text>
      <path className="shadow-path" d={path} />
      <path className="visible-path" d={visiblePath} />
      {start && <circle className="marker" cx={start.x} cy={start.y} r="4" />}
      {peak && <circle className="marker peak" cx={peak.x} cy={peak.y} r="5" />}
      {end && <circle className="marker" cx={end.x} cy={end.y} r="4" />}
    </svg>
  );
}

export function PlanetSkyMap({ samples }: { samples: BodySampleWithBody[] }) {
  return (
    <svg
      className="sky-chart"
      viewBox="0 0 240 240"
      role="img"
      aria-label={`Gökyüzü kutupsal haritası. N kuzey, E doğu, S güney, W batı; merkez başucu yönünü gösterir. Ufkun üstündeki cisimler: ${samples.length > 0 ? samples.map(sample => `${sample.body}, ${compassDirection(sample.azimuth)}, ${Math.round(sample.altitude)} derece yüksekte`).join("; ") : "yok"}.`}
    >
      <circle cx="120" cy="120" r="100" />
      <circle cx="120" cy="120" r="50" />
      <line x1="120" y1="20" x2="120" y2="220" />
      <line x1="20" y1="120" x2="220" y2="120" />
      <text x="116" y="16">N</text>
      <text x="224" y="124">W</text>
      <text x="116" y="236">S</text>
      <text x="4" y="124">E</text>
      {samples.map(sample => {
        const point = pointToSvg(sample);
        return (
          <g key={sample.body}>
            <circle className="planet-dot" cx={point.x} cy={point.y} r="4" />
            <text x={point.x + 6} y={point.y - 6}>{sample.body}</text>
          </g>
        );
      })}
    </svg>
  );
}

// Görünür noktaları kesintisiz parçalara böler. Arada görünmeyen bir bölüm
// varsa yeni parça "M" ile başlar; böylece iki ayrı görünür aralık düz bir
// çizgiyle birbirine bağlanmaz.
export function visibleSegmentsPath(points: { x: number; y: number; visible: boolean }[]): string {
  const parts: string[] = [];
  let drawing = false;
  for (const point of points) {
    if (!point.visible) {
      drawing = false;
      continue;
    }
    parts.push(`${drawing ? "L" : "M"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`);
    drawing = true;
  }
  return parts.join(" ");
}

function pointToSvg(point: { azimuth: number; elevation?: number; altitude?: number }): { x: number; y: number } {
  const alt = point.elevation ?? point.altitude ?? 0;
  const radius = ((90 - clamp(alt, 0, 90)) / 90) * 100;
  const angle = (point.azimuth * Math.PI) / 180;
  const x = 120 - radius * Math.sin(angle);
  const y = 120 - radius * Math.cos(angle);
  return { x, y };
}
