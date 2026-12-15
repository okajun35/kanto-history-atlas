import { vincentyDirect, vincentyInverse, type Ellipsoid } from "./geodesy";
import { radialAzimuths, type RadialSectionDefinition } from "./radialDefinitions";
import { radialGeometryHash } from "./radialGeometryHash";
import type { RadialSectionOutput } from "./radialOutputSchema";
import type { TerrainDataset } from "./terrainDatasets";

export interface RadialSamplePlan {
  d_m: number;
  lon: number;
  lat: number;
}

export interface RadialRayStatisticsInputSample {
  d_m: number;
  elev_m: number | null;
}

export interface RadialMarkerComputationInput {
  site_slug: string;
  name: string;
  site_type: string;
  lon: number;
  lat: number;
  publish_status?: "draft" | "published";
}

function roundDistance(distanceM: number): number {
  return Math.round(distanceM * 1000) / 1000;
}

function roundAngle(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

export function radialSampleDistances(radiusM: number, samplingIntervalM: number): number[] {
  const distances: number[] = [];
  for (let distance = 0; distance < radiusM; distance += samplingIntervalM) {
    distances.push(roundDistance(distance));
  }
  if (distances.length === 0 || Math.abs(distances[distances.length - 1] - radiusM) > 1e-8) {
    distances.push(roundDistance(radiusM));
  } else {
    distances[distances.length - 1] = roundDistance(radiusM);
  }
  return distances;
}

export function planRadialRay(
  center: readonly [number, number],
  radiusM: number,
  samplingIntervalM: number,
  azimuthDeg: number,
  ellipsoid: Ellipsoid,
): RadialSamplePlan[] {
  return radialSampleDistances(radiusM, samplingIntervalM).map((distanceM) => {
    if (distanceM === 0) return { d_m: 0, lon: center[0], lat: center[1] };
    const point = vincentyDirect(center, distanceM, azimuthDeg, ellipsoid);
    return { d_m: distanceM, lon: point.lon, lat: point.lat };
  });
}

export function computeRadialRayStatistics(
  samples: readonly RadialRayStatisticsInputSample[],
  centerElevationM: number,
): RadialSectionOutput["rays"][number]["statistics"] {
  let maxElevation: number | null = null;
  let maxElevationDistance: number | null = null;
  let maxAngle: number | null = null;
  let maxAngleDistance: number | null = null;
  let missingCount = 0;

  for (const sample of samples) {
    if (sample.elev_m === null) {
      missingCount += 1;
      continue;
    }
    if (maxElevation === null || sample.elev_m > maxElevation) {
      maxElevation = sample.elev_m;
      maxElevationDistance = sample.d_m;
    }
    if (sample.d_m <= 0) continue;
    const angleDeg = (Math.atan((sample.elev_m - centerElevationM) / sample.d_m) * 180) / Math.PI;
    if (maxAngle === null || angleDeg > maxAngle) {
      maxAngle = angleDeg;
      maxAngleDistance = sample.d_m;
    }
  }

  return {
    max_elevation_m: maxElevation === null ? null : Math.round(maxElevation * 10) / 10,
    max_elevation_d_m: maxElevationDistance,
    max_elevation_angle_deg: maxAngle === null ? null : roundAngle(maxAngle),
    max_elevation_angle_d_m: maxAngleDistance,
    missing_sample_count: missingCount,
  };
}

function orderedMarkers(
  definition: RadialSectionDefinition,
  markers: readonly RadialMarkerComputationInput[],
): RadialMarkerComputationInput[] {
  const bySlug = new Map(markers.map((marker) => [marker.site_slug, marker]));
  const slugs = definition.marker_site_slugs ?? markers.map((marker) => marker.site_slug);
  return slugs.map((slug) => {
    const marker = bySlug.get(slug);
    if (!marker) throw new Error(`marker の史跡 "${slug}" の座標が見つかりません`);
    return marker;
  });
}

export function buildRadialSection(options: {
  definition: RadialSectionDefinition;
  dataset: TerrainDataset;
  accessedAt: string;
  sampleElevation(lon: number, lat: number): number | null;
  markers: readonly RadialMarkerComputationInput[];
}): RadialSectionOutput {
  const { definition, dataset } = options;
  const ellipsoid = dataset.ellipsoid;
  const centerElevation = options.sampleElevation(definition.center[0], definition.center[1]);
  if (centerElevation === null) {
    throw new Error(`放射断面 "${definition.slug}" の中心の標高が欠損しています`);
  }

  const rays = radialAzimuths(definition.azimuth_step_deg).map((azimuthDeg) => {
    const samples = planRadialRay(definition.center, definition.radius_m, definition.sampling_interval_m, azimuthDeg, ellipsoid).map(
      (sample) => ({
        ...sample,
        elev_m: options.sampleElevation(sample.lon, sample.lat),
      }),
    );
    return {
      azimuth_deg: azimuthDeg,
      samples,
      statistics: computeRadialRayStatistics(samples, centerElevation),
    };
  });

  const ordered = orderedMarkers(definition, options.markers);
  const markers = ordered.map((marker) => {
    const inverse = vincentyInverse(definition.center, [marker.lon, marker.lat], ellipsoid);
    return {
      site_slug: marker.site_slug,
      name: marker.name,
      site_type: marker.site_type,
      lon: marker.lon,
      lat: marker.lat,
      azimuth_deg: roundAngle(inverse.initial_bearing_deg),
      distance_m: Math.round(inverse.distance_m * 10) / 10,
    };
  });

  const validAngles = rays.flatMap((ray) =>
    ray.statistics.max_elevation_angle_deg === null
      ? []
      : [{ azimuth_deg: ray.azimuth_deg, angle_deg: ray.statistics.max_elevation_angle_deg }],
  );
  const highest = validAngles.reduce<(typeof validAngles)[number] | null>(
    (current, candidate) => (current === null || candidate.angle_deg > current.angle_deg ? candidate : current),
    null,
  );
  const lowest = validAngles.reduce<(typeof validAngles)[number] | null>(
    (current, candidate) => (current === null || candidate.angle_deg < current.angle_deg ? candidate : current),
    null,
  );

  return {
    ...definition,
    dataset,
    accessed_at: options.accessedAt,
    algorithm_version: "radial-v1",
    ellipsoid,
    interpolation: "bilinear",
    smoothing: "none",
    center_elevation_m: Math.round(centerElevation * 10) / 10,
    rays,
    markers,
    statistics: {
      ray_count: rays.length,
      highest_max_elevation_angle_deg: highest?.angle_deg ?? null,
      highest_max_elevation_angle_azimuth_deg: highest?.azimuth_deg ?? null,
      lowest_max_elevation_angle_deg: lowest?.angle_deg ?? null,
      lowest_max_elevation_angle_azimuth_deg: lowest?.azimuth_deg ?? null,
      missing_ray_azimuths_deg: rays.flatMap((ray) => (ray.statistics.max_elevation_angle_deg === null ? [ray.azimuth_deg] : [])),
    },
    geometry_hash: radialGeometryHash(definition, ordered),
  };
}
