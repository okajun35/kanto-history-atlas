import type { SeedData } from "../seed/schema";

export type VertexResolver = (dataset: string, feature: string) => readonly [number, number][] | null;

export interface RoadGeometryMismatch {
  scenarioSlug: string;
  roadSlug: string;
  segmentId: string;
  feature: string;
  message: string;
}

export interface RoadGeometryVerificationResult {
  ok: boolean;
  checkedCount: number;
  mismatchCount: number;
  mismatches: RoadGeometryMismatch[];
}

function roundCoordinate(value: number): number {
  const rounded = Number(value.toFixed(7));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function sameCoordinates(left: readonly (readonly [number, number])[], right: readonly (readonly [number, number])[]): boolean {
  if (left.length !== right.length) return false;
  return left.every((coordinate, index) => {
    const other = right[index];
    return roundCoordinate(coordinate[0]) === roundCoordinate(other[0]) && roundCoordinate(coordinate[1]) === roundCoordinate(other[1]);
  });
}

export function verifyDatasetExtracts(seeds: readonly SeedData[], resolveVertices: VertexResolver): RoadGeometryVerificationResult {
  const mismatches: RoadGeometryMismatch[] = [];
  let checkedCount = 0;

  for (const seed of seeds) {
    for (const road of seed.roads ?? []) {
      for (const segment of road.segments) {
        if (segment.origin.kind !== "dataset_extract") continue;
        checkedCount += 1;
        const origin = segment.origin;
        const base = {
          scenarioSlug: seed.scenario.slug,
          roadSlug: road.slug,
          segmentId: segment.id,
          feature: origin.feature,
        };
        let vertices: readonly [number, number][] | null;
        try {
          vertices = resolveVertices(origin.dataset, origin.feature);
        } catch (error) {
          mismatches.push({
            ...base,
            message: `データセット ${origin.dataset} の読み取りに失敗しました: ${error instanceof Error ? error.message : String(error)}`,
          });
          continue;
        }
        if (vertices === null) {
          mismatches.push({ ...base, message: `データセット ${origin.dataset} に feature "${origin.feature}" がありません` });
          continue;
        }
        const [startVertex, endVertex] = origin.vertex_range;
        if (!Number.isInteger(startVertex) || !Number.isInteger(endVertex) || startVertex < 0 || startVertex >= endVertex || endVertex >= vertices.length) {
          mismatches.push({
            ...base,
            message: `vertex_range [${startVertex}, ${endVertex}] は feature "${origin.feature}" の頂点数 ${vertices.length} に対して不正です`,
          });
          continue;
        }
        const extracted = vertices.slice(startVertex, endVertex + 1);
        if (!sameCoordinates(extracted, segment.coordinates)) {
          mismatches.push({
            ...base,
            message: `seed の座標列は vertex_range [${startVertex}, ${endVertex}] から再抽出した座標列と一致しません（seed ${segment.coordinates.length} 点、再抽出 ${extracted.length} 点）`,
          });
        }
      }
    }
  }

  return {
    ok: mismatches.length === 0,
    checkedCount,
    mismatchCount: mismatches.length,
    mismatches,
  };
}
