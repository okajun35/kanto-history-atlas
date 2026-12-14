import type { Feature, FeatureCollection, LineString, Point } from "geojson";

import type { TerrainProfileOutput, TerrainProfileSample } from "./profileOutputSchema";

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

export function findNearestProfileSampleIndex(
  samples: readonly Pick<TerrainProfileSample, "lon" | "lat">[],
  point: ScreenPoint,
  project: ProjectLonLat,
  tolerancePx: number,
): number | null {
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
  if (nearestLineDistance > tolerancePx) return null;
  return nearestIndex;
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
