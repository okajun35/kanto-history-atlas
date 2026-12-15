import { z } from "zod";

import { isValidDayString } from "../seed/dates";
import { radialSectionDefinitionSchema } from "./radialDefinitions";
import { ellipsoidSchema, terrainDatasetSchema } from "./terrainDatasets";

const lonSchema = z.number().finite().min(-180).max(180);
const latSchema = z.number().finite().min(-90).max(90);
const nullableElevationSchema = z.number().finite().nullable();
const nullableDistanceSchema = z.number().finite().nonnegative().nullable();
const azimuthSchema = z.number().finite().min(0).max(360);

export const radialSampleSchema = z
  .object({
    d_m: z.number().finite().nonnegative(),
    lon: lonSchema,
    lat: latSchema,
    elev_m: z.number().finite().nullable(),
  })
  .strict();

export const radialRayStatisticsSchema = z
  .object({
    max_elevation_m: nullableElevationSchema,
    max_elevation_d_m: nullableDistanceSchema,
    max_elevation_angle_deg: z.number().finite().nullable(),
    max_elevation_angle_d_m: nullableDistanceSchema,
    missing_sample_count: z.number().int().nonnegative(),
  })
  .strict();

export const radialRaySchema = z
  .object({
    azimuth_deg: z.number().finite().min(0).lt(360),
    samples: z.array(radialSampleSchema).min(2),
    statistics: radialRayStatisticsSchema,
  })
  .strict();

export const radialMarkerSchema = z
  .object({
    site_slug: z.string().min(1),
    name: z.string().min(1),
    site_type: z.string().min(1),
    lon: lonSchema,
    lat: latSchema,
    azimuth_deg: azimuthSchema,
    distance_m: z.number().finite().nonnegative(),
  })
  .strict();

export const radialSectionStatisticsSchema = z
  .object({
    ray_count: z.number().int().positive(),
    highest_max_elevation_angle_deg: z.number().finite().nullable(),
    highest_max_elevation_angle_azimuth_deg: azimuthSchema.nullable(),
    lowest_max_elevation_angle_deg: z.number().finite().nullable(),
    lowest_max_elevation_angle_azimuth_deg: azimuthSchema.nullable(),
    missing_ray_azimuths_deg: z.array(z.number().finite().min(0).lt(360)),
  })
  .strict();

export const radialSectionOutputSchema = radialSectionDefinitionSchema
  .extend({
    dataset: terrainDatasetSchema,
    accessed_at: z.string().refine(isValidDayString, "accessed_at は存在する YYYY-MM-DD 形式の日付にしてください"),
    algorithm_version: z.string().min(1),
    ellipsoid: ellipsoidSchema,
    interpolation: z.literal("bilinear"),
    smoothing: z.literal("none"),
    center_elevation_m: z.number().finite(),
    rays: z.array(radialRaySchema).min(2),
    markers: z.array(radialMarkerSchema),
    statistics: radialSectionStatisticsSchema,
    geometry_hash: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();

export type RadialSectionOutput = z.output<typeof radialSectionOutputSchema>;
export type RadialRayOutput = z.output<typeof radialRaySchema>;
export type RadialSampleOutput = z.output<typeof radialSampleSchema>;
export type RadialMarkerOutput = z.output<typeof radialMarkerSchema>;
