import * as Astronomy from "astronomy-engine";

const earthRadiusKm = 6378.137;
const sunRadiusKm = 695700;
const auKm = 149597870.7;

export interface CartesianKilometers {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface UnitVector3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface SunGeometry {
  readonly direction: UnitVector3;
  readonly distanceKm: number;
}

export type ShadowState = "sunlit" | "penumbra" | "umbra";

export function sunGeometryEquatorOfDate(time: number): SunGeometry {
  const date = new Date(time);
  const sunJ2000 = Astronomy.GeoVector(Astronomy.Body.Sun, date, true);
  const rotation = Astronomy.Rotation_EQJ_EQD(date);
  const sunOfDate = Astronomy.RotateVector(rotation, sunJ2000);
  const vector = {
    x: sunOfDate.x * auKm,
    y: sunOfDate.y * auKm,
    z: sunOfDate.z * auKm
  };
  return { direction: normalize(vector), distanceKm: magnitude(vector) };
}

export function sunDirectionEquatorOfDate(time: number): UnitVector3 {
  return sunGeometryEquatorOfDate(time).direction;
}

export function umbraRadiusKm(behindEarthKm: number, sunDistanceKm: number): number {
  const halfAngle = Math.asin(clampUnit((sunRadiusKm - earthRadiusKm) / sunDistanceKm));
  return earthRadiusKm - behindEarthKm * Math.tan(halfAngle);
}

export function penumbraRadiusKm(behindEarthKm: number, sunDistanceKm: number): number {
  const halfAngle = Math.asin(clampUnit((sunRadiusKm + earthRadiusKm) / sunDistanceKm));
  return earthRadiusKm + behindEarthKm * Math.tan(halfAngle);
}

export function shadowStateFor(
  satelliteEciKm: CartesianKilometers,
  sun: SunGeometry
): ShadowState {
  const projection = dot(satelliteEciKm, sun.direction);

  if (projection > 0) {
    return "sunlit";
  }

  const behindEarthKm = -projection;
  const perpendicular = {
    x: satelliteEciKm.x - projection * sun.direction.x,
    y: satelliteEciKm.y - projection * sun.direction.y,
    z: satelliteEciKm.z - projection * sun.direction.z
  };
  const distance = magnitude(perpendicular);

  if (distance < umbraRadiusKm(behindEarthKm, sun.distanceKm)) {
    return "umbra";
  }

  if (distance < penumbraRadiusKm(behindEarthKm, sun.distanceKm)) {
    return "penumbra";
  }

  return "sunlit";
}

export function earthShadowState(time: number, satelliteEciKm: CartesianKilometers): ShadowState {
  return shadowStateFor(satelliteEciKm, sunGeometryEquatorOfDate(time));
}

export function isInEarthShadow(time: number, satelliteEciKm: CartesianKilometers): boolean {
  return earthShadowState(time, satelliteEciKm) === "umbra";
}

function clampUnit(value: number): number {
  return Math.min(1, Math.max(-1, value));
}

function normalize(vector: CartesianKilometers): UnitVector3 {
  const length = magnitude(vector);

  if (length === 0) {
    return { x: 1, y: 0, z: 0 };
  }

  return {
    x: vector.x / length,
    y: vector.y / length,
    z: vector.z / length
  };
}

function magnitude(vector: CartesianKilometers): number {
  return Math.hypot(vector.x, vector.y, vector.z);
}

function dot(left: CartesianKilometers, right: CartesianKilometers): number {
  return left.x * right.x + left.y * right.y + left.z * right.z;
}
