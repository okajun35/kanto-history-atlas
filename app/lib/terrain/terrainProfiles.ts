import { z } from "zod";

import { pointInBounds, type Region } from "../history/regions";
import { SLUG_PATTERN } from "../seed/schema";
import type { RouteSegmentCatalogEntry } from "./routeSegments";
import type { TerrainDataset } from "./terrainDatasets";
import { formatZodPath, zodIssues, type TerrainValidationIssue } from "./terrainDatasets";

const slugSchema = z.string().regex(SLUG_PATTERN);
const localizedRequiredSchema = z.object({ ja: z.string().min(1), en: z.string().min(1) }).strict();
const lonLatSchema = z.tuple([z.number().finite().min(-180).max(180), z.number().finite().min(-90).max(90)]);

export const terrainProfileEndpointsSchema = z
  .object({
    start: localizedRequiredSchema,
    end: localizedRequiredSchema,
  })
  .strict();

export const terrainProfileDefinitionSchema = z
  .object({
    slug: slugSchema,
    region_slug: slugSchema,
    mode: z.enum(["cross_section", "route"]),
    road_slug: slugSchema.nullable(),
    scenario_slug: slugSchema.optional(),
    segment_id: z.string().min(1).optional(),
    reverse: z.boolean().optional(),
    endpoints: terrainProfileEndpointsSchema.optional(),
    name: localizedRequiredSchema,
    description: localizedRequiredSchema,
    keywords: z.array(z.string().min(1)).min(1),
    geometry: z.array(lonLatSchema).min(2).optional(),
    dataset_id: slugSchema,
    sampling_interval_m: z.number().finite().positive(),
  })
  .strict();

export const terrainProfileDefinitionsSchema = z
  .object({
    profiles: z.array(terrainProfileDefinitionSchema),
  })
  .strict();

export type TerrainProfileDefinition = z.output<typeof terrainProfileDefinitionSchema>;
export type TerrainProfileDefinitions = z.output<typeof terrainProfileDefinitionsSchema>;
export type TerrainProfileEndpoints = z.output<typeof terrainProfileEndpointsSchema>;

export type TerrainProfileValidationResult =
  | { ok: true; data: TerrainProfileDefinitions; errors: [] }
  | { ok: false; errors: TerrainValidationIssue[] };

const ROUTE_ONLY_KEYS = ["scenario_slug", "segment_id", "reverse", "endpoints"] as const;

type ParsedProfile = TerrainProfileDefinitions["profiles"][number];

function pushRouteOnlyKeyErrors(profile: ParsedProfile, basePath: string, errors: TerrainValidationIssue[]): void {
  if (profile.road_slug !== null) {
    errors.push({ path: `${basePath}.road_slug`, message: "cross_section では road_slug は使えません（null にしてください）" });
  }
  for (const key of ROUTE_ONLY_KEYS) {
    if (profile[key] !== undefined) {
      errors.push({ path: `${basePath}.${key}`, message: `${key} は cross_section では使えません` });
    }
  }
}

function validateCrossSectionGeometry(
  profile: ParsedProfile,
  basePath: string,
  region: Region | undefined,
  errors: TerrainValidationIssue[],
): void {
  if (profile.geometry === undefined) {
    errors.push({ path: `${basePath}.geometry`, message: "cross_section の geometry は必須です" });
    return;
  }
  if (profile.geometry.length !== 2) {
    errors.push({ path: `${basePath}.geometry`, message: "cross_section の geometry はちょうど 2 地点にしてください" });
  }
  if (!region) return;
  profile.geometry.forEach((point, pointIndex) => {
    if (!pointInBounds(point, region.max_bounds)) {
      errors.push({
        path: `${basePath}.geometry[${pointIndex}]`,
        message: `断面の頂点は地域 "${region.slug}" の max_bounds 内にしてください`,
      });
    }
  });
}

function validateRouteDefinition(
  profile: ParsedProfile,
  basePath: string,
  region: Region | undefined,
  routeSegments: readonly RouteSegmentCatalogEntry[] | undefined,
  errors: TerrainValidationIssue[],
): void {
  if (profile.geometry !== undefined) {
    errors.push({
      path: `${basePath}.geometry`,
      message: "route の geometry は定義に書かず、シードの区間座標から生成してください",
    });
  }
  if (profile.road_slug === null) {
    errors.push({ path: `${basePath}.road_slug`, message: "route では road_slug が必須です" });
  }
  if (profile.scenario_slug === undefined) {
    errors.push({ path: `${basePath}.scenario_slug`, message: "route では scenario_slug が必須です" });
  }
  if (profile.segment_id === undefined) {
    errors.push({ path: `${basePath}.segment_id`, message: "route では segment_id が必須です" });
  }
  if (profile.endpoints === undefined) {
    errors.push({ path: `${basePath}.endpoints`, message: "route では endpoints が必須です" });
  }
  if (profile.road_slug === null || profile.scenario_slug === undefined || profile.segment_id === undefined) return;

  if (routeSegments === undefined) {
    errors.push({
      path: `${basePath}.scenario_slug`,
      message: "route 断面の検証には歴史街道を持つシナリオのシードが必要です",
    });
    return;
  }

  const scenarioSegments = routeSegments.filter((entry) => entry.scenario_slug === profile.scenario_slug);
  if (scenarioSegments.length === 0) {
    errors.push({
      path: `${basePath}.scenario_slug`,
      message: `scenario_slug "${profile.scenario_slug}" のシナリオが存在しません`,
    });
    return;
  }
  const roadSegments = scenarioSegments.filter((entry) => entry.road_slug === profile.road_slug);
  if (roadSegments.length === 0) {
    errors.push({
      path: `${basePath}.road_slug`,
      message: `road_slug "${profile.road_slug}" はシナリオ "${profile.scenario_slug}" に存在しません`,
    });
    return;
  }
  const segment = roadSegments.find((entry) => entry.segment_id === profile.segment_id);
  if (!segment) {
    errors.push({
      path: `${basePath}.segment_id`,
      message: `segment_id "${profile.segment_id}" は道 "${profile.road_slug}" に存在しません`,
    });
    return;
  }

  if (segment.scenario_region_slug !== profile.region_slug) {
    errors.push({
      path: `${basePath}.region_slug`,
      message: `道 "${profile.road_slug}" の地域 "${segment.scenario_region_slug}" と profile の region_slug "${profile.region_slug}" が一致しません`,
    });
  }
  if (region) {
    segment.coordinates.forEach((point, pointIndex) => {
      if (!pointInBounds(point, region.max_bounds)) {
        errors.push({
          path: `${basePath}.coordinates[${pointIndex}]`,
          message: `道 "${profile.road_slug}" の区間 "${profile.segment_id}" の座標は地域 "${region.slug}" の max_bounds 内にしてください`,
        });
      }
    });
  }
}

export function validateTerrainProfiles(
  input: unknown,
  context: { regions: readonly Region[]; datasets: readonly TerrainDataset[]; routeSegments?: readonly RouteSegmentCatalogEntry[] },
): TerrainProfileValidationResult {
  const parsed = terrainProfileDefinitionsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodIssues(parsed.error) };

  const errors: TerrainValidationIssue[] = [];
  const regions = new Map(context.regions.map((region) => [region.slug, region]));
  const datasets = new Map(context.datasets.map((dataset) => [dataset.id, dataset]));
  const seenSlugs = new Map<string, number>();

  parsed.data.profiles.forEach((profile, profileIndex) => {
    const basePath = `profiles[${profileIndex}]`;
    const firstSlugIndex = seenSlugs.get(profile.slug);
    if (firstSlugIndex === undefined) seenSlugs.set(profile.slug, profileIndex);
    else errors.push({ path: `${basePath}.slug`, message: `profile slug "${profile.slug}" は profiles[${firstSlugIndex}] と重複しています` });

    const region = regions.get(profile.region_slug);
    if (!region) {
      errors.push({ path: `${basePath}.region_slug`, message: `region_slug "${profile.region_slug}" は地域レジストリに登録されていません` });
    }
    const dataset = datasets.get(profile.dataset_id);
    if (!dataset) {
      errors.push({ path: `${basePath}.dataset_id`, message: `dataset_id "${profile.dataset_id}" は terrain datasets に登録されていません` });
    }
    if (dataset && profile.sampling_interval_m < dataset.resolution_m) {
      errors.push({
        path: `${basePath}.sampling_interval_m`,
        message: `sampling_interval_m はデータセット解像度 ${dataset.resolution_m}m 以上にしてください`,
      });
    }

    if (profile.mode === "cross_section") {
      pushRouteOnlyKeyErrors(profile, basePath, errors);
      validateCrossSectionGeometry(profile, basePath, region, errors);
    } else {
      validateRouteDefinition(profile, basePath, region, context.routeSegments, errors);
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: parsed.data, errors: [] };
}

// Re-exported for callers that format errors from both terrain schemas.
export { formatZodPath, zodIssues };
