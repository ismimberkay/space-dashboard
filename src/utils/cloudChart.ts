import type { WeatherHour } from "../types";
import { formatCloud } from "./format";
import { formatTime } from "./time";

export interface CloudChartPoint {
  time: number;
  label: string;
  cloudLabel: string;
  cloudCover: number | null;
}

export function cloudChartPoints(
  hours: WeatherHour[],
  start: number,
  end: number,
  timezone: string
): CloudChartPoint[] {
  return hours
    .filter(hour => hour.time >= start && hour.time <= end)
    .map(hour => ({
      time: hour.time,
      label: formatTime(hour.time, timezone).slice(0, 5),
      cloudLabel: formatCloud(hour.cloudCover),
      cloudCover: hour.cloudCover
    }));
}
