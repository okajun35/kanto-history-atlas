import { z } from "zod";

import { LAYER_IDS, type LayerId } from "../map/layerCatalog";
import { cameraSchema, SLUG_PATTERN } from "../seed/schema";

const slugSchema = z
  .string()
  .regex(SLUG_PATTERN, "slug は英小文字・数字・ハイフンだけを使い、ハイフンで区切ってください");
const nonEmptyString = z.string().refine((value) => value.trim().length > 0, "空文字にできません");
const localizedRequiredSchema = z
  .object({
    ja: nonEmptyString,
    en: nonEmptyString,
  })
  .strict();
const localizedTextSchema = z
  .object({
    ja: z.string(),
    en: z.string(),
  })
  .strict();
const lonLatSchema = z.tuple([
  z.number().finite().min(-180).max(180),
  z.number().finite().min(-90).max(90),
]);
const boundsSchema = z.tuple([lonLatSchema, lonLatSchema]);

export const cameraPresetSchema = z
  .object({
    id: slugSchema,
    name: localizedRequiredSchema,
    keywords: z.array(z.string().min(1)),
    camera: cameraSchema,
  })
  .strict();

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "色は #rrggbb 形式にしてください");

export const elevationRampSchema = z
  .object({
    stops_m: z.array(z.number().finite()).min(2),
    colors: z.array(hexColorSchema).min(2),
  })
  .strict();

export const regionSchema = z
  .object({
    slug: slugSchema,
    name: localizedRequiredSchema,
    description: localizedTextSchema,
    notice: localizedTextSchema,
    validation_bounds: boundsSchema,
    max_bounds: boundsSchema,
    min_zoom: z.number().finite().min(0).max(24),
    default_camera: cameraSchema,
    camera_presets: z.array(cameraPresetSchema),
    layer_ids: z.array(z.string().min(1)).min(1),
    default_layer_ids: z.array(z.string().min(1)),
    elevation_ramp: elevationRampSchema.optional(),
  })
  .strict();

export const regionRegistrySchema = z
  .object({
    regions: z.array(regionSchema).min(1),
  })
  .strict();

type RegionSchemaOutput = z.output<typeof regionSchema>;

export type Region = Omit<RegionSchemaOutput, "layer_ids" | "default_layer_ids"> & {
  layer_ids: LayerId[];
  default_layer_ids: LayerId[];
};
export type RegionInput = z.input<typeof regionSchema>;
export type RegionRegistry = {
  regions: Region[];
};

export type RegionValidationIssue = {
  path: string;
  message: string;
};

export type RegionRegistryValidationResult =
  | { ok: true; data: RegionRegistry; errors: [] }
  | { ok: false; errors: RegionValidationIssue[] };

function formatZodPath(path: PropertyKey[]): string {
  let formatted = "";
  for (const part of path) {
    if (typeof part === "number") {
      formatted += `[${part}]`;
    } else {
      formatted += formatted.length === 0 ? String(part) : `.${String(part)}`;
    }
  }
  return formatted.length === 0 ? "(root)" : formatted;
}

function zodIssues(error: z.ZodError): RegionValidationIssue[] {
  return error.issues.map((issue) => ({
    path: formatZodPath(issue.path),
    message: issue.message,
  }));
}

type Bounds = Region["max_bounds"];

function boundsText(bounds: Bounds): string {
  return `経度 ${bounds[0][0]}〜${bounds[1][0]}、緯度 ${bounds[0][1]}〜${bounds[1][1]}`;
}

function boundsMinBeforeMax(bounds: Bounds): boolean {
  return bounds[0][0] < bounds[1][0] && bounds[0][1] < bounds[1][1];
}

function boundsContains(outer: Bounds, inner: Bounds): boolean {
  return (
    inner[0][0] >= outer[0][0] &&
    inner[1][0] <= outer[1][0] &&
    inner[0][1] >= outer[0][1] &&
    inner[1][1] <= outer[1][1]
  );
}

export function pointInBounds(point: readonly [number, number], bounds: Bounds): boolean {
  return point[0] >= bounds[0][0] && point[0] <= bounds[1][0] && point[1] >= bounds[0][1] && point[1] <= bounds[1][1];
}

export function formatBounds(bounds: Bounds): string {
  return boundsText(bounds);
}

export function validateRegionRegistry(input: unknown): RegionRegistryValidationResult {
  const parsed = regionRegistrySchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: zodIssues(parsed.error) };

  const errors: RegionValidationIssue[] = [];
  const add = (path: string, message: string) => errors.push({ path, message });
  const seenRegionSlugs = new Map<string, number>();

  parsed.data.regions.forEach((region, regionIndex) => {
    const basePath = `regions[${regionIndex}]`;
    const firstSlugIndex = seenRegionSlugs.get(region.slug);
    if (firstSlugIndex === undefined) {
      seenRegionSlugs.set(region.slug, regionIndex);
    } else {
      add(`${basePath}.slug`, `slug "${region.slug}" は regions[${firstSlugIndex}] と重複しています`);
    }

    for (const key of ["validation_bounds", "max_bounds"] as const) {
      if (!boundsMinBeforeMax(region[key])) {
        add(`${basePath}.${key}`, `${key} は min < max になるようにしてください`);
      }
    }
    if (!boundsContains(region.max_bounds, region.validation_bounds)) {
      add(
        `${basePath}.validation_bounds`,
        `validation_bounds（${boundsText(region.validation_bounds)}）は max_bounds（${boundsText(region.max_bounds)}）の内側にしてください`,
      );
    }
    if (!pointInBounds(region.default_camera.center, region.max_bounds)) {
      add(
        `${basePath}.default_camera.center`,
        `default_camera の中心は max_bounds（${boundsText(region.max_bounds)}）の内側にしてください`,
      );
    }

    const seenPresetIds = new Map<string, number>();
    region.camera_presets.forEach((preset, presetIndex) => {
      const presetPath = `${basePath}.camera_presets[${presetIndex}]`;
      const firstPresetIndex = seenPresetIds.get(preset.id);
      if (firstPresetIndex === undefined) {
        seenPresetIds.set(preset.id, presetIndex);
      } else {
        add(`${presetPath}.id`, `プリセット id "${preset.id}" は camera_presets[${firstPresetIndex}] と重複しています`);
      }
      if (!pointInBounds(preset.camera.center, region.max_bounds)) {
        add(
          `${presetPath}.camera.center`,
          `カメラプリセット "${preset.id}" の中心は max_bounds（${boundsText(region.max_bounds)}）の内側にしてください`,
        );
      }
    });

    const catalogLayerIds = new Set<string>(LAYER_IDS);
    const layerIds = new Set<string>();
    region.layer_ids.forEach((layerId, layerIndex) => {
      const layerPath = `${basePath}.layer_ids[${layerIndex}]`;
      if (!catalogLayerIds.has(layerId)) {
        add(layerPath, `レイヤーカタログに存在しないレイヤー ID です: ${layerId}`);
      }
      if (layerIds.has(layerId)) {
        add(layerPath, `レイヤー ID "${layerId}" が重複しています`);
      }
      layerIds.add(layerId);
    });

    const defaultLayerIds = new Set<string>();
    region.default_layer_ids.forEach((layerId, layerIndex) => {
      const layerPath = `${basePath}.default_layer_ids[${layerIndex}]`;
      if (!catalogLayerIds.has(layerId)) {
        add(layerPath, `レイヤーカタログに存在しないレイヤー ID です: ${layerId}`);
      }
      if (!layerIds.has(layerId)) {
        add(layerPath, `default_layer_ids は layer_ids の部分集合にしてください: ${layerId}`);
      }
      if (defaultLayerIds.has(layerId)) {
        add(layerPath, `default_layer_ids の "${layerId}" が重複しています`);
      }
      defaultLayerIds.add(layerId);
    });

    if (region.elevation_ramp) {
      const ramp = region.elevation_ramp;
      if (ramp.stops_m.length !== ramp.colors.length) {
        add(`${basePath}.elevation_ramp`, "elevation_ramp の stops_m と colors は同じ数にしてください");
      }
      for (let index = 1; index < ramp.stops_m.length; index += 1) {
        if (ramp.stops_m[index] <= ramp.stops_m[index - 1]) {
          add(`${basePath}.elevation_ramp.stops_m[${index}]`, "elevation_ramp の標高は狭い順（単調増加）にしてください");
        }
      }
      const highestColor = ramp.colors.at(-1)?.toLowerCase();
      if (highestColor === "#fff" || highestColor === "#ffffff") {
        add(`${basePath}.elevation_ramp.colors`, "最高値の色に白を使わないでください（欠損と区別するため）");
      }
    } else if (layerIds.has("elevation-tint")) {
      add(`${basePath}.elevation_ramp`, "elevation-tint を使う地域には elevation_ramp が必要です");
    }
  });

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, data: parsed.data as RegionRegistry, errors: [] };
}
