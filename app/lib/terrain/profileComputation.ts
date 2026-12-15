import { vincentyDirect, vincentyInverse, type Ellipsoid } from "./geodesy";

export interface PlannedProfileSample {
  d_m: number;
  lon: number;
  lat: number;
}

export interface ProfileStatisticSample {
  d_m: number;
  elev_m: number | null;
}

export function planProfileSamples(
  geometry: readonly (readonly [number, number])[],
  samplingIntervalM: number,
  ellipsoid: Ellipsoid,
): PlannedProfileSample[] {
  if (geometry.length < 2) throw new Error("profile geometry must contain at least two points");
  if (!Number.isFinite(samplingIntervalM) || samplingIntervalM <= 0) {
    throw new Error("sampling interval must be a positive finite number");
  }

  const samples: PlannedProfileSample[] = [{ d_m: 0, lon: geometry[0][0], lat: geometry[0][1] }];
  const epsilon = 1e-7;
  let cumulativeDistance = 0;
  let nextIntervalDistance = samplingIntervalM;

  function pushSample(sample: PlannedProfileSample, isVertex: boolean): void {
    const last = samples.at(-1);
    if (last && Math.round(last.d_m) === Math.round(sample.d_m)) {
      if (isVertex) samples[samples.length - 1] = sample;
      return;
    }
    samples.push(sample);
  }

  for (let segmentIndex = 0; segmentIndex < geometry.length - 1; segmentIndex += 1) {
    const start = geometry[segmentIndex];
    const end = geometry[segmentIndex + 1];
    const inverse = vincentyInverse(start, end, ellipsoid);
    const segmentDistance = inverse.distance_m;
    const segmentStartDistance = cumulativeDistance;
    const segmentEndDistance = segmentStartDistance + segmentDistance;

    if (segmentDistance > 0) {
      while (nextIntervalDistance < segmentEndDistance - epsilon) {
        const offset = nextIntervalDistance - segmentStartDistance;
        if (offset > epsilon) {
          const point = vincentyDirect(start, offset, inverse.initial_bearing_deg, ellipsoid);
          pushSample({ d_m: nextIntervalDistance, lon: point.lon, lat: point.lat }, false);
        }
        nextIntervalDistance += samplingIntervalM;
      }
    }

    cumulativeDistance = segmentEndDistance;
    pushSample({ d_m: cumulativeDistance, lon: end[0], lat: end[1] }, true);
    while (nextIntervalDistance <= cumulativeDistance + epsilon) {
      nextIntervalDistance += samplingIntervalM;
    }
  }
  return samples;
}

export interface MissingRange {
  start_d_m: number;
  end_d_m: number;
}

export interface MaxSlopeStatistic {
  percent: number;
  absolute_percent: number;
  direction: "uphill" | "downhill" | "flat";
  start_d_m: number;
  end_d_m: number;
}

export interface ProfileStatistics {
  total_length_m: number;
  min_elevation_m: number | null;
  min_elevation_d_m: number | null;
  max_elevation_m: number | null;
  max_elevation_d_m: number | null;
  relief_m: number | null;
  start_elevation_m: number | null;
  end_elevation_m: number | null;
  cumulative_ascent_m: number | null;
  cumulative_descent_m: number | null;
  max_slope: MaxSlopeStatistic | null;
  missing_sample_count: number;
  missing_ranges: MissingRange[];
}

function roundTo(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round((value + Number.EPSILON) * scale) / scale;
}

function roundDistance(value: number): number {
  return roundTo(value, 0);
}

function roundElevation(value: number): number {
  return roundTo(value, 1);
}

export function computeProfileStatistics(samples: readonly ProfileStatisticSample[], slopeWindowM: number): ProfileStatistics {
  if (samples.length === 0) throw new Error("at least one profile sample is required");
  const validSamples = samples.filter((sample): sample is { d_m: number; elev_m: number } => sample.elev_m !== null);

  let min: { d_m: number; elev_m: number } | null = null;
  let max: { d_m: number; elev_m: number } | null = null;
  for (const sample of validSamples) {
    if (!min || sample.elev_m < min.elev_m) min = sample;
    if (!max || sample.elev_m > max.elev_m) max = sample;
  }

  let ascent: number | null = null;
  let descent: number | null = null;
  let hasContinuousValidPair = false;
  for (let index = 1; index < samples.length; index += 1) {
    const previous = samples[index - 1];
    const current = samples[index];
    if (previous.elev_m === null || current.elev_m === null) continue;
    hasContinuousValidPair = true;
    const difference = current.elev_m - previous.elev_m;
    if (difference > 0) ascent = (ascent ?? 0) + difference;
    if (difference < 0) descent = (descent ?? 0) + -difference;
  }

  const missingRanges: MissingRange[] = [];
  let missingStart: number | null = null;
  let missingEnd: number | null = null;
  for (const sample of samples) {
    if (sample.elev_m === null) {
      if (missingStart === null) missingStart = sample.d_m;
      missingEnd = sample.d_m;
    } else if (missingStart !== null && missingEnd !== null) {
      missingRanges.push({ start_d_m: roundDistance(missingStart), end_d_m: roundDistance(missingEnd) });
      missingStart = null;
      missingEnd = null;
    }
  }
  if (missingStart !== null && missingEnd !== null) {
    missingRanges.push({ start_d_m: roundDistance(missingStart), end_d_m: roundDistance(missingEnd) });
  }

  let maxSlope: MaxSlopeStatistic | null = null;
  for (let startIndex = 0; startIndex < samples.length - 1; startIndex += 1) {
    const start = samples[startIndex];
    let endIndex = startIndex + 1;
    while (endIndex < samples.length && samples[endIndex].d_m - start.d_m < slopeWindowM - 1e-7) {
      endIndex += 1;
    }
    if (endIndex >= samples.length) break;
    const end = samples[endIndex];
    const horizontalDistance = end.d_m - start.d_m;
    if (horizontalDistance <= 0) continue;
    const windowSamples = samples.slice(startIndex, endIndex + 1);
    if (windowSamples.some((sample) => sample.elev_m === null)) continue;
    const elevationDifference = (end.elev_m as number) - (start.elev_m as number);
    const percent = (elevationDifference / horizontalDistance) * 100;
    if (!maxSlope || Math.abs(percent) > Math.abs(maxSlope.percent)) {
      maxSlope = {
        percent: roundTo(percent, 1),
        absolute_percent: roundTo(Math.abs(percent), 1),
        direction: percent > 0 ? "uphill" : percent < 0 ? "downhill" : "flat",
        start_d_m: roundDistance(start.d_m),
        end_d_m: roundDistance(end.d_m),
      };
    }
  }

  return {
    total_length_m: roundDistance(samples.at(-1)?.d_m ?? 0),
    min_elevation_m: min ? roundElevation(min.elev_m) : null,
    min_elevation_d_m: min ? roundDistance(min.d_m) : null,
    max_elevation_m: max ? roundElevation(max.elev_m) : null,
    max_elevation_d_m: max ? roundDistance(max.d_m) : null,
    relief_m: min && max ? roundElevation(max.elev_m - min.elev_m) : null,
    start_elevation_m: samples[0].elev_m === null ? null : roundElevation(samples[0].elev_m),
    end_elevation_m: samples.at(-1)?.elev_m == null ? null : roundElevation(samples.at(-1)?.elev_m ?? 0),
    cumulative_ascent_m: hasContinuousValidPair ? roundElevation(ascent ?? 0) : null,
    cumulative_descent_m: hasContinuousValidPair ? roundElevation(descent ?? 0) : null,
    max_slope: maxSlope,
    missing_sample_count: samples.filter((sample) => sample.elev_m === null).length,
    missing_ranges: missingRanges,
  };
}
