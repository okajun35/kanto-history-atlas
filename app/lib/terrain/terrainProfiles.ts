import { z } from "zod";

import { pointInBounds, type Region } from "../history/regions";
import { SLUG_PATTERN } from "../seed/schema";
import type { TerrainDataset } from "./terrainDatasets";
import { formatZodPath, zodIssues, type TerrainValidationIssue } from "./terrainDatasets";

const slugSchema = z.string().regex(SLUG_PATTERN);
const localizedRequiredSchema = z.object({ ja: z.string().min(1), en: z.string().min(1) }).strict();
const lonLatSchema = z.tuple([z.number().finite().min(-180).max(180), z.number().finite().min(-90).max(90)]);

export const terrainProfileDefinitionSchema = z
  .object({
    slug: slugSchema,
    region_slug: slugSchema,
    mode: z.enum(["cross_section", "route"]),
    road_slug: slugSchema.nullable(),
    name: localizedRequiredSchema,
    description: localizedRequiredSchema,
    keywords: z.array(z.string().min(1)).min(1),
    geometry: z.array(lonLatSchema).min(2),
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

export type TerrainProfileValidationResult =
  | { ok: true; data: TerrainProfileDefinitions; errors: [] }
  | { ok: false; errors: TerrainValidationIssue[] };

export function validateTerrainProfiles(
  input: unknown,
  context: { regions: readonly Region[]; datasets: readonly TerrainDataset[] },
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
    if (profile.mode === "cross_section" && profile.geometry.length !== 2) {
      errors.push({ path: `${basePath}.geometry`, message: "cross_section の geometry はちょうど 2 地点にしてください" });
    }
    if (region) {
      profile.geometry.forEach((point, pointIndex) => {
        if (!pointInBounds(point, region.max_bounds)) {
          errors.push({
            path: `${basePath}.geometry[${pointIndex}]`,
            message: `断面の頂点は地域 "${region.slug}" の max_bounds 内にしてください`,
          });
        }
      });
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: parsed.data, errors: [] };
}

// Re-exported for callers that format errors from both terrain schemas.
export { formatZodPath, zodIssues };
