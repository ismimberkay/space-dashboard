import * as Astronomy from "astronomy-engine";

const earthRadiusKm = 6378.137;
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

export function sunDirectionEquatorOfDate(time: number): UnitVector3 {
  const date = new Date(time);
  const sunJ2000 = Astronomy.GeoVector(Astronomy.Body.Sun, date, true);
  const rotation = Astronomy.Rotation_EQJ_EQD(date);
  const sunOfDate = Astronomy.RotateVector(rotation, sunJ2000);
  return normalize({
    x: sunOfDate.x * auKm,
    y: sunOfDate.y * auKm,
    z: sunOfDate.z * auKm
  });
}

export function isInEarthShadow(time: number, satelliteEciKm: CartesianKilometers): boolean {
  const sun = sunDirectionEquatorOfDate(time);
  const projection = dot(satelliteEciKm, sun);

  if (projection > 0) {
    return false;
  }

  const closest = {
    x: satelliteEciKm.x - projection * sun.x,
    y: satelliteEciKm.y - projection * sun.y,
    z: satelliteEciKm.z - projection * sun.z
  };

  return magnitude(closest) < earthRadiusKm;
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
