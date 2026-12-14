import { GRS80, vincentyInverse, type Ellipsoid } from "../terrain/geodesy";

export type Vertex = [number, number];

export interface VertexRangeExtraction {
  vertexRange: [number, number];
  coordinates: Vertex[];
  endpointsSwapped: boolean;
  startSnapDistanceM: number;
  endSnapDistanceM: number;
  lengthM: number;
}

function geodesicDistanceM(start: readonly [number, number], end: readonly [number, number], ellipsoid: Ellipsoid): number {
  return vincentyInverse(start, end, ellipsoid).distance_m;
}

export function findNearestVertexIndex(
  vertices: readonly Vertex[],
  target: readonly [number, number],
  ellipsoid: Ellipsoid = GRS80,
): number {
  if (vertices.length === 0) throw new Error("頂点列が空です");
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  vertices.forEach((vertex, index) => {
    const distance = geodesicDistanceM(vertex, target, ellipsoid);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });
  return nearestIndex;
}

export function pathLengthMeters(vertices: readonly Vertex[], ellipsoid: Ellipsoid = GRS80): number {
  let total = 0;
  for (let index = 1; index < vertices.length; index += 1) {
    total += geodesicDistanceM(vertices[index - 1], vertices[index], ellipsoid);
  }
  return total;
}

export function extractVertexRange(
  vertices: readonly Vertex[],
  start: readonly [number, number],
  end: readonly [number, number],
  maxSnapM = 200,
  ellipsoid: Ellipsoid = GRS80,
): VertexRangeExtraction {
  if (!Number.isFinite(maxSnapM) || maxSnapM < 0) throw new Error("max snap distance は 0 以上の数値にしてください");
  const startIndex = findNearestVertexIndex(vertices, start, ellipsoid);
  const endIndex = findNearestVertexIndex(vertices, end, ellipsoid);
  const startSnapDistanceM = geodesicDistanceM(vertices[startIndex], start, ellipsoid);
  const endSnapDistanceM = geodesicDistanceM(vertices[endIndex], end, ellipsoid);
  if (startSnapDistanceM > maxSnapM) {
    throw new Error(`始点に最も近い頂点までの距離 ${startSnapDistanceM.toFixed(1)} m が上限 ${maxSnapM} m を超えています`);
  }
  if (endSnapDistanceM > maxSnapM) {
    throw new Error(`終点に最も近い頂点までの距離 ${endSnapDistanceM.toFixed(1)} m が上限 ${maxSnapM} m を超えています`);
  }
  if (startIndex === endIndex) throw new Error("始点と終点が同じ頂点にスナップしたため、i < j の頂点範囲を作れません");

  const lowerIndex = Math.min(startIndex, endIndex);
  const upperIndex = Math.max(startIndex, endIndex);
  const coordinates = vertices.slice(lowerIndex, upperIndex + 1).map((vertex) => [...vertex] as Vertex);
  return {
    vertexRange: [lowerIndex, upperIndex],
    coordinates,
    endpointsSwapped: startIndex > endIndex,
    startSnapDistanceM,
    endSnapDistanceM,
    lengthM: pathLengthMeters(coordinates, ellipsoid),
  };
}
