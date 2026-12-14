import { z } from "zod";

import { SLUG_PATTERN } from "../seed/schema";

const slugSchema = z.string().regex(SLUG_PATTERN);
const localizedRequiredSchema = z.object({ ja: z.string().min(1), en: z.string().min(1) }).strict();
const tileTemplateSchema = z.string().regex(/^https:\/\/.*\{z\}.*\{x\}.*\{y\}.*$/);

export const ellipsoidSchema = z
  .object({
    name: z.string().min(1),
    semi_major_axis_m: z.number().finite().positive(),
    inverse_flattening: z.number().finite().positive(),
  })
  .strict();

export const terrainDatasetSchema = z
  .object({
    id: slugSchema,
    provider: z.string().min(1),
    name: localizedRequiredSchema,
    resolution_m: z.number().finite().positive(),
    survey_period: localizedRequiredSchema,
    attribution: z.string().min(1),
    license_url: z.string().regex(/^https:\/\//),
    tile_urls: z
      .object({
        png: tileTemplateSchema,
        text: tileTemplateSchema,
      })
      .strict(),
    png_zoom_range: z
      .object({
        min: z.number().int().min(0),
        max: z.number().int().min(0),
      })
      .strict(),
    text_zoom: z.number().int().min(0).max(24),
    ellipsoid: ellipsoidSchema,
  })
  .strict();

export const terrainDatasetRegistrySchema = z
  .object({
    datasets: z.array(terrainDatasetSchema).min(1),
  })
  .strict();

export type TerrainDataset = z.output<typeof terrainDatasetSchema>;
export type TerrainDatasetRegistry = z.output<typeof terrainDatasetRegistrySchema>;

export interface TerrainValidationIssue {
  path: string;
  message: string;
}

export type TerrainDatasetValidationResult =
  | { ok: true; data: TerrainDatasetRegistry; errors: [] }
  | { ok: false; errors: TerrainValidationIssue[] };

export function formatZodPath(path: PropertyKey[]): string {
  let formatted = "";
  for (const part of path) {
    if (typeof part === "number") formatted += `[${part}]`;
    else formatted += formatted.length === 0 ? String(part) : `.${String(part)}`;
  }
  return formatted.length === 0 ? "(root)" : formatted;
}

export function zodIssues(error: z.ZodError): TerrainValidationIssue[] {
  return error.issues.map((issue) => ({ path: formatZodPath(issue.path), message: issue.message }));
}

export function validateTerrainDatasets(input: unknown): TerrainDatasetValidationResult {
  const parsed = terrainDatasetRegistrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodIssues(parsed.error) };

  const errors: TerrainValidationIssue[] = [];
  const seen = new Map<string, number>();
  parsed.data.datasets.forEach((dataset, index) => {
    const first = seen.get(dataset.id);
    if (first === undefined) seen.set(dataset.id, index);
    else errors.push({ path: `datasets[${index}].id`, message: `dataset id "${dataset.id}" は datasets[${first}] と重複しています` });
    if (dataset.png_zoom_range.min > dataset.png_zoom_range.max) {
      errors.push({ path: `datasets[${index}].png_zoom_range`, message: "png_zoom_range.min は max 以下にしてください" });
    }
    if (!dataset.attribution.includes("加工して作成")) {
      errors.push({ path: `datasets[${index}].attribution`, message: "加工して作成したことを attribution に明記してください" });
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: parsed.data, errors: [] };
}

export function formatTerrainValidationErrors(errors: readonly TerrainValidationIssue[]): string {
  return errors.map((error) => `${error.path}: ${error.message}`).join("\n");
}
