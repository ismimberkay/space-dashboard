export type LoadState = "idle" | "loading" | "ready" | "error";

export interface LocationInfo {
  name: string;
  latitude: number;
  longitude: number;
  elevationMeters: number;
  timezone: string;
  source: "default" | "geolocation" | "manual" | "city";
}

export interface CachedResult<T> {
  data: T | null;
  fetchedAt: number | null;
  fromCache: boolean;
  stale: boolean;
  error: string | null;
  retryAt?: number | undefined;
}

export type ThemePreference = "system" | "light" | "dark";

export interface DashboardContextData {
  location: LocationInfo;
  timezone: string;
  upcomingLaunches: LaunchItem[];
  issPasses: IssPass[];
  visibleIssPasses: IssPass[];
  planetReport: PlanetReport;
  weather: WeatherData | null;
  generatedAt: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
}

export interface LaunchStatus {
  id: number;
  name: string;
  abbrev: string;
  description: string;
}

export interface LaunchItem {
  id: string;
  name: string;
  provider: string;
  rocket: string;
  pad: string;
  country: string;
  net: string | null;
  netPrecision: string;
  status: LaunchStatus;
  orbit: string | null;
  missionDescription: string | null;
  imageUrl: string | null;
  webcastUrl: string | null;
}

export interface LaunchData {
  launches: LaunchItem[];
  fetchedAt: number;
}

export interface WeatherHour {
  time: number;
  cloudCover: number | null;
  low: number | null;
  mid: number | null;
  high: number | null;
}

export interface WeatherData {
  timezone: string;
  elevationMeters: number;
  hours: WeatherHour[];
  fetchedAt: number;
}

export interface OmmRecord {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  EPHEMERIS_TYPE: number;
  CLASSIFICATION_TYPE: string;
  NORAD_CAT_ID: number;
  ELEMENT_SET_NO: number;
  REV_AT_EPOCH: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT: number;
}

export interface LookPoint {
  time: number;
  azimuth: number;
  elevation: number;
  illuminated: boolean;
  visible: boolean;
}

export interface IssPass {
  id: string;
  start: number;
  peak: number;
  end: number;
  startAzimuth: number;
  peakAzimuth: number;
  endAzimuth: number;
  maxElevation: number;
  visibleDurationSeconds: number;
  visibleStart: number | null;
  visibleEnd: number | null;
  quality: "Excellent" | "Good" | "Low";
  cloudCover: number | null;
  path: LookPoint[];
  hasVisibleSegment: boolean;
}

export interface IssStateVector {
  latitude: number;
  longitude: number;
  altitudeKm: number;
  speedKmS: number;
}

export interface WorkerRequest {
  type: "predict";
  omm: OmmRecord;
  location: LocationInfo;
  weather: WeatherData | null;
  now: number;
}

export interface WorkerSuccess {
  type: "success";
  passes: IssPass[];
}

export interface WorkerFailure {
  type: "error";
  message: string;
}

export type WorkerResponse = WorkerSuccess | WorkerFailure;

export interface PlanetWorkerRequest {
  type: "build";
  location: LocationInfo;
  now: number;
}

export interface PlanetWorkerSuccess {
  type: "success";
  report: PlanetReport;
}

export interface PlanetWorkerFailure {
  type: "error";
  message: string;
}

export type PlanetWorkerResponse = PlanetWorkerSuccess | PlanetWorkerFailure;

export interface TonightWindow {
  start: number;
  end: number;
  status: "normal" | "polar-day" | "polar-night";
  message: string | null;
}

export interface ObservationInterval {
  start: number;
  end: number;
}

export interface BodyObservation {
  body: PlanetBody;
  observable: boolean;
  reason: string | null;
  intervals: ObservationInterval[];
  windowStart: number | null;
  windowEnd: number | null;
  bestTime: number | null;
  bestAltitude: number | null;
  bestAzimuth: number | null;
  rise: number | null;
  set: number | null;
  magnitude: number | null;
  equipment: string;
  lowOnHorizon: boolean;
  phaseName?: string | undefined;
  illuminatedPercent?: number | undefined;
  samples: BodySample[];
}

export interface BodySample {
  time: number;
  altitude: number;
  azimuth: number;
  observable: boolean;
}

export type PlanetBody = "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn" | "Uranus" | "Neptune" | "Moon";

export interface PlanetReport {
  tonight: TonightWindow;
  bodies: BodyObservation[];
  current: BodySampleWithBody[];
}

export interface BodySampleWithBody extends BodySample {
  body: PlanetBody;
}