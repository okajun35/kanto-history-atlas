export interface Ellipsoid {
  name: string;
  semi_major_axis_m: number;
  inverse_flattening: number;
}

export const GRS80: Ellipsoid = {
  name: "GRS80",
  semi_major_axis_m: 6378137,
  inverse_flattening: 298.257222101,
};

const MAX_ITERATIONS = 200;
const CONVERGENCE_THRESHOLD = 1e-12;

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function degrees(radiansValue: number): number {
  return (radiansValue * 180) / Math.PI;
}

function normalizeDegrees(value: number): number {
  return ((value % 360) + 360) % 360;
}

function ellipsoidParameters(ellipsoid: Ellipsoid): { a: number; b: number; f: number } {
  const a = ellipsoid.semi_major_axis_m;
  const f = 1 / ellipsoid.inverse_flattening;
  return { a, b: a * (1 - f), f };
}

export interface VincentyInverseResult {
  distance_m: number;
  initial_bearing_deg: number;
  final_bearing_deg: number;
}

export function vincentyInverse(start: readonly [number, number], end: readonly [number, number], ellipsoid: Ellipsoid): VincentyInverseResult {
  const { a, b, f } = ellipsoidParameters(ellipsoid);
  const longitude1 = radians(start[0]);
  const latitude1 = radians(start[1]);
  const longitude2 = radians(end[0]);
  const latitude2 = radians(end[1]);
  const longitudeDifference = longitude2 - longitude1;

  if (longitudeDifference === 0 && latitude1 === latitude2) {
    return { distance_m: 0, initial_bearing_deg: 0, final_bearing_deg: 0 };
  }

  const reducedLatitude1 = Math.atan((1 - f) * Math.tan(latitude1));
  const reducedLatitude2 = Math.atan((1 - f) * Math.tan(latitude2));
  const sinU1 = Math.sin(reducedLatitude1);
  const cosU1 = Math.cos(reducedLatitude1);
  const sinU2 = Math.sin(reducedLatitude2);
  const cosU2 = Math.cos(reducedLatitude2);

  let lambda = longitudeDifference;
  let sinSigma = 0;
  let cosSigma = 0;
  let sigma = 0;
  let cos2SigmaM = 0;
  let cos2Alpha = 0;
  let iterations = 0;
  let lambdaDifference = 0;

  do {
    const sinLambda = Math.sin(lambda);
    const cosLambda = Math.cos(lambda);
    sinSigma = Math.sqrt(
      (cosU2 * sinLambda) ** 2 + (cosU1 * sinU2 - sinU1 * cosU2 * cosLambda) ** 2,
    );
    if (sinSigma === 0) return { distance_m: 0, initial_bearing_deg: 0, final_bearing_deg: 0 };
    cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
    sigma = Math.atan2(sinSigma, cosSigma);
    const sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
    cos2Alpha = 1 - sinAlpha ** 2;
    cos2SigmaM = cos2Alpha === 0 ? 0 : cosSigma - (2 * sinU1 * sinU2) / cos2Alpha;
    const c = (f / 16) * cos2Alpha * (4 + f * (4 - 3 * cos2Alpha));
    const previousLambda = lambda;
    lambda =
      longitudeDifference +
      (1 - c) * f * sinAlpha *
        (sigma + c * sinSigma * (cos2SigmaM + c * cosSigma * (-1 + 2 * cos2SigmaM ** 2)));
    lambdaDifference = Math.abs(lambda - previousLambda);
    iterations += 1;
  } while (lambdaDifference > CONVERGENCE_THRESHOLD && iterations < MAX_ITERATIONS);

  if (iterations >= MAX_ITERATIONS) {
    throw new Error("Vincenty inverse failed to converge / Vincenty の逆解法が収束しませんでした");
  }

  const uSquared = (cos2Alpha * (a ** 2 - b ** 2)) / b ** 2;
  const coefficientA = 1 + (uSquared / 16384) * (4096 + uSquared * (-768 + uSquared * (320 - 175 * uSquared)));
  const coefficientB = (uSquared / 1024) * (256 + uSquared * (-128 + uSquared * (74 - 47 * uSquared)));
  const deltaSigma =
    coefficientB * sinSigma *
    (cos2SigmaM +
      (coefficientB / 4) *
        (cosSigma * (-1 + 2 * cos2SigmaM ** 2) -
          (coefficientB / 6) * cos2SigmaM * (-3 + 4 * sinSigma ** 2) * (-3 + 4 * cos2SigmaM ** 2)));
  const distance = b * coefficientA * (sigma - deltaSigma);

  const finalLambda = lambda;
  const initialBearing = Math.atan2(
    cosU2 * Math.sin(finalLambda),
    cosU1 * sinU2 - sinU1 * cosU2 * Math.cos(finalLambda),
  );
  const finalBearing = Math.atan2(
    cosU1 * Math.sin(finalLambda),
    -sinU1 * cosU2 + cosU1 * sinU2 * Math.cos(finalLambda),
  );

  return {
    distance_m: distance,
    initial_bearing_deg: normalizeDegrees(degrees(initialBearing)),
    final_bearing_deg: normalizeDegrees(degrees(finalBearing)),
  };
}

export interface VincentyDirectResult {
  lon: number;
  lat: number;
  final_bearing_deg: number;
}

export function vincentyDirect(
  start: readonly [number, number],
  distanceM: number,
  initialBearingDeg: number,
  ellipsoid: Ellipsoid,
): VincentyDirectResult {
  if (!Number.isFinite(distanceM) || distanceM < 0) throw new Error("distance must be a non-negative finite number");
  const { a, b, f } = ellipsoidParameters(ellipsoid);
  const alpha1 = radians(initialBearingDeg);
  const latitude1 = radians(start[1]);
  const longitude1 = radians(start[0]);
  const reducedLatitude1 = Math.atan((1 - f) * Math.tan(latitude1));
  const sinU1 = Math.sin(reducedLatitude1);
  const cosU1 = Math.cos(reducedLatitude1);
  const sigma1 = Math.atan2(Math.tan(reducedLatitude1), Math.cos(alpha1));
  const sinAlpha = cosU1 * Math.sin(alpha1);
  const cos2Alpha = 1 - sinAlpha ** 2;
  const uSquared = (cos2Alpha * (a ** 2 - b ** 2)) / b ** 2;
  const coefficientA = 1 + (uSquared / 16384) * (4096 + uSquared * (-768 + uSquared * (320 - 175 * uSquared)));
  const coefficientB = (uSquared / 1024) * (256 + uSquared * (-128 + uSquared * (74 - 47 * uSquared)));

  let sigma = distanceM / (b * coefficientA);
  let sigmaDifference = 0;
  let iterations = 0;
  let cos2SigmaM = 0;
  let sinSigma = 0;
  let cosSigma = 0;
  let deltaSigma = 0;
  do {
    cos2SigmaM = Math.cos(2 * sigma1 + sigma);
    sinSigma = Math.sin(sigma);
    cosSigma = Math.cos(sigma);
    deltaSigma =
      coefficientB * sinSigma *
      (cos2SigmaM +
        (coefficientB / 4) *
          (cosSigma * (-1 + 2 * cos2SigmaM ** 2) -
            (coefficientB / 6) * cos2SigmaM * (-3 + 4 * sinSigma ** 2) * (-3 + 4 * cos2SigmaM ** 2)));
    const previousSigma = sigma;
    sigma = distanceM / (b * coefficientA) + deltaSigma;
    sigmaDifference = Math.abs(sigma - previousSigma);
    iterations += 1;
  } while (sigmaDifference > CONVERGENCE_THRESHOLD && iterations < MAX_ITERATIONS);

  if (iterations >= MAX_ITERATIONS) {
    throw new Error("Vincenty direct failed to converge / Vincenty の順解法が収束しませんでした");
  }

  const latitude2 = Math.atan2(
    sinU1 * cosSigma + cosU1 * sinSigma * Math.cos(alpha1),
    (1 - f) * Math.sqrt(sinAlpha ** 2 + (sinU1 * sinSigma - cosU1 * cosSigma * Math.cos(alpha1)) ** 2),
  );
  const lambda = Math.atan2(
    sinSigma * Math.sin(alpha1),
    cosU1 * cosSigma - sinU1 * sinSigma * Math.cos(alpha1),
  );
  const c = (f / 16) * cos2Alpha * (4 + f * (4 - 3 * cos2Alpha));
  const longitudeDifference =
    lambda -
    (1 - c) * f * sinAlpha *
      (sigma + c * sinSigma * (cos2SigmaM + c * cosSigma * (-1 + 2 * cos2SigmaM ** 2)));
  const longitude2 = longitude1 + longitudeDifference;
  const finalBearing = Math.atan2(sinAlpha, -sinU1 * sinSigma + cosU1 * cosSigma * Math.cos(alpha1));

  return {
    lon: degrees(longitude2),
    lat: degrees(latitude2),
    final_bearing_deg: normalizeDegrees(degrees(finalBearing)),
  };
}
