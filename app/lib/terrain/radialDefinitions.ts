import { z } from "zod";

import { pointInBounds, type Region } from "../history/regions";
import { SLUG_PATTERN } from "../seed/schema";
import { GRS80, vincentyDirect } from "./geodesy";
import type { RadialMarkerScenarioReference } from "./radialMarkers";
import { zodIssues, type TerrainDataset, type TerrainValidationIssue } from "./terrainDatasets";

const slugSchema = z.string().regex(SLUG_PATTERN);
const localizedRequiredSchema = z.object({ ja: z.string().min(1), en: z.string().min(1) }).strict();
const lonLatSchema = z.tuple([z.number().finite().min(-180).max(180), z.number().finite().min(-90).max(90)]);

export const radialSectionDefinitionSchema = z
  .object({
    slug: slugSchema,
    region_slug: slugSchema,
    name: localizedRequiredSchema,
    description: localizedRequiredSchema,
    center: lonLatSchema,
    center_label: localizedRequiredSchema,
    azimuth_step_deg: z.number().finite().positive(),
    radius_m: z.number().finite().positive(),
    dataset_id: slugSchema,
    sampling_interval_m: z.number().finite().positive(),
    marker_scenario_slug: slugSchema.optional(),
    marker_site_slugs: z.array(slugSchema).optional(),
  })
  .strict();

export const radialSectionDefinitionsSchema = z
  .object({
    radials: z.array(radialSectionDefinitionSchema),
  })
  .strict();

export type RadialSectionDefinition = z.output<typeof radialSectionDefinitionSchema>;
export type RadialSectionDefinitions = z.output<typeof radialSectionDefinitionsSchema>;
export type { RadialMarkerScenarioReference } from "./radialMarkers";

export type RadialSectionValidationResult =
  | { ok: true; data: RadialSectionDefinitions; errors: [] }
  | { ok: false; errors: TerrainValidationIssue[] };

export function radialAzimuths(azimuthStepDeg: number): number[] {
  if (!Number.isInteger(azimuthStepDeg) || azimuthStepDeg <= 0 || 360 % azimuthStepDeg !== 0) return [];
  const count = 360 / azimuthStepDeg;
  return Array.from({ length: count }, (_, index) => index * azimuthStepDeg);
}

export function validateRadialDefinitions(
  input: unknown,
  context: {
    regions: readonly Region[];
    datasets: readonly TerrainDataset[];
    markerScenarios?: readonly RadialMarkerScenarioReference[];
  },
): RadialSectionValidationResult {
  const parsed = radialSectionDefinitionsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodIssues(parsed.error) };

  const errors: TerrainValidationIssue[] = [];
  const regions = new Map(context.regions.map((region) => [region.slug, region]));
  const datasets = new Map(context.datasets.map((dataset) => [dataset.id, dataset]));
  const markerScenarios = new Map((context.markerScenarios ?? []).map((scenario) => [scenario.scenario_slug, scenario]));
  const seenSlugs = new Map<string, number>();

  parsed.data.radials.forEach((radial, radialIndex) => {
    const basePath = `radials[${radialIndex}]`;
    const firstSlugIndex = seenSlugs.get(radial.slug);
    if (firstSlugIndex === undefined) seenSlugs.set(radial.slug, radialIndex);
    else errors.push({ path: `${basePath}.slug`, message: `radial slug "${radial.slug}" は radials[${firstSlugIndex}] と重複しています` });

    const region = regions.get(radial.region_slug);
    if (!region) {
      errors.push({ path: `${basePath}.region_slug`, message: `region_slug "${radial.region_slug}" は地域レジストリに登録されていません` });
    }
    const dataset = datasets.get(radial.dataset_id);
    if (!dataset) {
      errors.push({ path: `${basePath}.dataset_id`, message: `dataset_id "${radial.dataset_id}" は terrain datasets に登録されていません` });
    }

    if (!Number.isInteger(radial.azimuth_step_deg) || 360 % radial.azimuth_step_deg !== 0) {
      errors.push({ path: `${basePath}.azimuth_step_deg`, message: "azimuth_step_deg は 360 の約数の整数にしてください" });
    }
    if (dataset && radial.sampling_interval_m < dataset.resolution_m) {
      errors.push({
        path: `${basePath}.sampling_interval_m`,
        message: `sampling_interval_m はデータセット解像度 ${dataset.resolution_m}m 以上にしてください`,
      });
    }
    if (radial.sampling_interval_m > radial.radius_m) {
      errors.push({ path: `${basePath}.sampling_interval_m`, message: "sampling_interval_m は radius_m 以下にしてください" });
    }

    if (region) {
      if (!pointInBounds(radial.center, region.max_bounds)) {
        errors.push({ path: `${basePath}.center`, message: `放射断面の中心は地域 "${region.slug}" の max_bounds 内にしてください` });
      }
      const ellipsoid = dataset?.ellipsoid ?? GRS80;
      for (const azimuth of radialAzimuths(radial.azimuth_step_deg)) {
        const end = vincentyDirect(radial.center, radial.radius_m, azimuth, ellipsoid);
        if (!pointInBounds([end.lon, end.lat], region.max_bounds)) {
          errors.push({
            path: `${basePath}.radius_m`,
            message: `方位 ${azimuth} 度の端点は地域 "${region.slug}" の max_bounds 内にしてください`,
          });
        }
      }
    }

    if (radial.marker_site_slugs !== undefined && radial.marker_scenario_slug === undefined) {
      errors.push({ path: `${basePath}.marker_scenario_slug`, message: "marker_site_slugs を指定するときは marker_scenario_slug が必要です" });
    }
    if (radial.marker_scenario_slug !== undefined) {
      const markerScenario = markerScenarios.get(radial.marker_scenario_slug);
      if (!markerScenario) {
        errors.push({
          path: `${basePath}.marker_scenario_slug`,
          message: `marker_scenario_slug "${radial.marker_scenario_slug}" のシナリオが存在しません`,
        });
      } else {
        if (markerScenario.region_slug !== radial.region_slug) {
          errors.push({
            path: `${basePath}.marker_scenario_slug`,
            message: `marker のシナリオ "${radial.marker_scenario_slug}" の地域 "${markerScenario.region_slug}" と radial の region_slug "${radial.region_slug}" が一致しません`,
          });
        }
        const siteSlugs = new Set(markerScenario.sites.map((site) => site.site_slug));
        for (const [siteIndex, siteSlug] of (radial.marker_site_slugs ?? []).entries()) {
          if (!siteSlugs.has(siteSlug)) {
            errors.push({
              path: `${basePath}.marker_site_slugs[${siteIndex}]`,
              message: `marker の史跡が存在しません: ${siteSlug}`,
            });
          }
        }
      }
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: parsed.data, errors: [] };
}
