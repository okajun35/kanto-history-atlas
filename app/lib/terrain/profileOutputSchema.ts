import { z } from "zod";

import { isValidDayString } from "../seed/dates";
import { ellipsoidSchema, terrainDatasetSchema } from "./terrainDatasets";
import { terrainProfileDefinitionSchema } from "./terrainProfiles";

const nullableElevationSchema = z.number().finite().nullable();
const nullableDistanceSchema = z.number().finite().nonnegative().nullable();

export const profileStatisticsSchema = z
  .object({
    total_length_m: z.number().finite().nonnegative(),
    min_elevation_m: nullableElevationSchema,
    min_elevation_d_m: nullableDistanceSchema,
    max_elevation_m: nullableElevationSchema,
    max_elevation_d_m: nullableDistanceSchema,
    relief_m: nullableElevationSchema,
    start_elevation_m: nullableElevationSchema,
    end_elevation_m: nullableElevationSchema,
    cumulative_ascent_m: nullableElevationSchema,
    cumulative_descent_m: nullableElevationSchema,
    max_slope: z
      .object({
        percent: z.number().finite(),
        absolute_percent: z.number().finite().nonnegative(),
        direction: z.enum(["uphill", "downhill", "flat"]),
        start_d_m: z.number().finite().nonnegative(),
        end_d_m: z.number().finite().nonnegative(),
      })
      .strict()
      .nullable(),
    missing_sample_count: z.number().int().nonnegative(),
    missing_ranges: z.array(
      z
        .object({
          start_d_m: z.number().finite().nonnegative(),
          end_d_m: z.number().finite().nonnegative(),
        })
        .strict(),
    ),
  })
  .strict();

export const terrainProfileOutputSchema = terrainProfileDefinitionSchema
  .extend({
    dataset: terrainDatasetSchema,
    accessed_at: z.string().refine(isValidDayString, "accessed_at は存在する YYYY-MM-DD 形式の日付にしてください"),
    algorithm_version: z.string().min(1),
    interpolation: z.literal("bilinear"),
    smoothing: z.literal("none"),
    slope_window_m: z.number().finite().positive(),
    ellipsoid: ellipsoidSchema,
    samples: z
      .array(
        z
          .object({
            d_m: z.number().int().nonnegative(),
            lon: z.number().finite().min(-180).max(180),
            lat: z.number().finite().min(-90).max(90),
            elev_m: z.number().finite().nullable(),
          })
          .strict(),
      )
      .min(2),
    statistics: profileStatisticsSchema,
  })
  .strict();

export type TerrainProfileOutput = z.output<typeof terrainProfileOutputSchema>;
export type TerrainProfileSample = TerrainProfileOutput["samples"][number];
