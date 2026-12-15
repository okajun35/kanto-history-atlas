import { roadSegmentGeometryHash } from "./geometryHash";
import { terrainProfileOutputSchema } from "./profileOutputSchema";
import { findRouteSegmentCatalogEntry, type RouteSegmentCatalogEntry } from "./routeSegments";
import type { TerrainProfileDefinition } from "./terrainProfiles";

export interface RouteGeometryVerificationIssue {
  slug: string;
  message: string;
}

export interface RouteGeometryVerificationResult {
  ok: boolean;
  checked: string[];
  skipped: string[];
  issues: RouteGeometryVerificationIssue[];
}

export async function verifyGeneratedRouteProfileGeometry(options: {
  definitions: readonly TerrainProfileDefinition[];
  routeSegments: readonly RouteSegmentCatalogEntry[];
  readOutput(slug: string): Promise<unknown | null>;
}): Promise<RouteGeometryVerificationResult> {
  const checked: string[] = [];
  const skipped: string[] = [];
  const issues: RouteGeometryVerificationIssue[] = [];

  for (const definition of options.definitions.filter((candidate) => candidate.mode === "route")) {
    const outputJson = await options.readOutput(definition.slug);
    if (outputJson === null) {
      skipped.push(definition.slug);
      continue;
    }
    const output = terrainProfileOutputSchema.safeParse(outputJson);
    if (!output.success) {
      issues.push({ slug: definition.slug, message: "生成済み JSON が断面出力スキーマに合いません" });
      continue;
    }
    if (!definition.scenario_slug || !definition.road_slug || !definition.segment_id) {
      issues.push({ slug: definition.slug, message: "route 断面定義の scenario_slug・road_slug・segment_id が不足しています" });
      continue;
    }
    const segment = findRouteSegmentCatalogEntry(
      options.routeSegments,
      definition.scenario_slug,
      definition.road_slug,
      definition.segment_id,
    );
    if (!segment) {
      issues.push({
        slug: definition.slug,
        message: `参照する区間（${definition.scenario_slug}/${definition.road_slug}/${definition.segment_id}）がシードに見つかりません`,
      });
      continue;
    }
    const expectedHash = roadSegmentGeometryHash(segment.coordinates);
    if (output.data.road?.geometry_hash !== expectedHash) {
      issues.push({
        slug: definition.slug,
        message: `geometry_hash がシードの現在の区間座標と一致しません。npm run data:terrain を再実行してください（expected: ${expectedHash}, actual: ${output.data.road?.geometry_hash ?? "なし"}）`,
      });
      continue;
    }
    checked.push(definition.slug);
  }

  return { ok: issues.length === 0, checked, skipped, issues };
}
