import type { Feature, FeatureCollection, LineString, Point } from "geojson";

import type { TerrainProfileOutput, TerrainProfileSample } from "./profileOutputSchema";
import type { RoadComparisonSeries } from "./roadComparison";

export interface ScreenPoint {
  x: number;
  y: number;
}

export type ProjectLonLat = (lonLat: [number, number]) => ScreenPoint;

function squaredDistance(left: ScreenPoint, right: ScreenPoint): number {
  return (left.x - right.x) ** 2 + (left.y - right.y) ** 2;
}

function distanceToSegment(point: ScreenPoint, start: ScreenPoint, end: ScreenPoint): number {
  const lengthSquared = squaredDistance(start, end);
  if (lengthSquared === 0) return Math.sqrt(squaredDistance(point, start));
  const t = Math.max(
    0,
    Math.min(
      1,
      ((point.x - start.x) * (end.x - start.x) + (point.y - start.y) * (end.y - start.y)) / lengthSquared,
    ),
  );
  const projection = { x: start.x + t * (end.x - start.x), y: start.y + t * (end.y - start.y) };
  return Math.sqrt(squaredDistance(point, projection));
}

function nearestProjectedLineSample(
  samples: readonly Pick<TerrainProfileSample, "lon" | "lat">[],
  point: ScreenPoint,
  project: ProjectLonLat,
): { sampleIndex: number; distancePx: number } | null {
  if (samples.length === 0) return null;
  const projected = samples.map((sample) => project([sample.lon, sample.lat]));
  let nearestIndex = 0;
  let nearestDistanceSquared = Number.POSITIVE_INFINITY;
  projected.forEach((samplePoint, index) => {
    const distanceSquared = squaredDistance(point, samplePoint);
    if (distanceSquared < nearestDistanceSquared) {
      nearestDistanceSquared = distanceSquared;
      nearestIndex = index;
    }
  });

  let nearestLineDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < projected.length - 1; index += 1) {
    nearestLineDistance = Math.min(nearestLineDistance, distanceToSegment(point, projected[index], projected[index + 1]));
  }
  return { sampleIndex: nearestIndex, distancePx: nearestLineDistance };
}

export function findNearestProfileSampleIndex(
  samples: readonly Pick<TerrainProfileSample, "lon" | "lat">[],
  point: ScreenPoint,
  project: ProjectLonLat,
  tolerancePx: number,
): number | null {
  const nearest = nearestProjectedLineSample(samples, point, project);
  if (!nearest || nearest.distancePx > tolerancePx) return null;
  return nearest.sampleIndex;
}

export interface ComparisonMapSampleTarget {
  profileSlug: string;
  samples: readonly Pick<TerrainProfileSample, "lon" | "lat">[];
}

export function findNearestComparisonSample(
  targets: readonly ComparisonMapSampleTarget[],
  point: ScreenPoint,
  project: ProjectLonLat,
  tolerancePx: number,
): { profileSlug: string; sampleIndex: number } | null {
  let nearest: { profileSlug: string; sampleIndex: number; distancePx: number } | null = null;
  for (const target of targets) {
    const candidate = nearestProjectedLineSample(target.samples, point, project);
    if (!candidate) continue;
    if (!nearest || candidate.distancePx < nearest.distancePx) {
      nearest = { profileSlug: target.profileSlug, ...candidate };
    }
  }
  if (!nearest || nearest.distancePx > tolerancePx) return null;
  return { profileSlug: nearest.profileSlug, sampleIndex: nearest.sampleIndex };
}

export function buildProfileLineFeatureCollection(
  profile: Pick<TerrainProfileOutput, "geometry">,
): FeatureCollection {
  const line: Feature<LineString> = {
    type: "Feature",
    geometry: { type: "LineString", coordinates: profile.geometry.map((point) => [...point]) },
    properties: { role: "line" },
  };
  const endpoints: Feature<Point>[] = profile.geometry.length >= 2
    ? [
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [...profile.geometry[0]] },
          properties: { role: "endpoint", endpoint: "A", label: "A" },
        },
        {
          type: "Feature",
          geometry: { type: "Point", coordinates: [...profile.geometry[profile.geometry.length - 1]] },
          properties: { role: "endpoint", endpoint: "B", label: "B" },
        },
      ]
    : [];
  return { type: "FeatureCollection", features: [line, ...endpoints] };
}

export function buildComparisonLineFeatureCollection(
  series: readonly RoadComparisonSeries[],
): FeatureCollection {
  const features: Feature[] = [];
  for (const entry of series) {
    features.push({
      type: "Feature",
      geometry: { type: "LineString", coordinates: entry.profile.geometry.map((point) => [...point]) },
      properties: {
        role: "line",
        slug: entry.slug,
        color: entry.color,
        certainty: entry.profile.road?.segment_certainty ?? "confirmed",
      },
    });
    if (entry.profile.geometry.length >= 2) {
      for (const [endpoint, coordinates] of [
        ["start", entry.profile.geometry[0]],
        ["end", entry.profile.geometry[entry.profile.geometry.length - 1]],
      ] as const) {
        features.push({
          type: "Feature",
          geometry: { type: "Point", coordinates: [...coordinates] },
          properties: {
            role: "endpoint",
            endpoint,
            slug: entry.slug,
            color: entry.color,
            marker: entry.markerSymbol,
            label: entry.profile.endpoints?.[endpoint].ja ?? endpoint,
          },
        });
      }
    }
  }
  return { type: "FeatureCollection", features };
}

export function buildComparisonCursorFeatureCollection(
  entry: RoadComparisonSeries | null,
  sample: Pick<TerrainProfileSample, "d_m" | "lon" | "lat" | "elev_m"> | null,
): FeatureCollection {
  if (!entry || !sample) return { type: "FeatureCollection", features: [] };
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [sample.lon, sample.lat] },
        properties: {
          role: "cursor",
          slug: entry.slug,
          color: entry.color,
          marker: entry.markerSymbol,
          d_m: sample.d_m,
          elev_m: sample.elev_m,
        },
      },
    ],
  };
}

export function buildProfileCursorFeatureCollection(
  sample: Pick<TerrainProfileSample, "d_m" | "lon" | "lat" | "elev_m"> | null,
): FeatureCollection {
  if (!sample) return { type: "FeatureCollection", features: [] };
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [sample.lon, sample.lat] },
        properties: {
          role: "cursor",
          d_m: sample.d_m,
          elev_m: sample.elev_m,
        },
      },
    ],
  };
}
