import { z } from "zod";

import { isValidDayString } from "../seed/dates";
import { ROAD_TYPES, roadSegmentOriginSchema } from "../seed/schema";
import { ellipsoidSchema, terrainDatasetSchema } from "./terrainDatasets";
import { terrainProfileDefinitionSchema } from "./terrainProfiles";

const nullableElevationSchema = z.number().finite().nullable();
const nullableDistanceSchema = z.number().finite().nonnegative().nullable();
const lonLatSchema = z.tuple([z.number().finite().min(-180).max(180), z.number().finite().min(-90).max(90)]);
const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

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

export const terrainProfileRoadOutputSchema = z
  .object({
    scenario_slug: slugSchema,
    road_slug: slugSchema,
    segment_id: z.string().min(1),
    road_name: z.string().min(1),
    road_type: z.enum(ROAD_TYPES),
    period_label: z.string(),
    segment_certainty: z.enum(["confirmed", "estimated", "disputed"]),
    origin: roadSegmentOriginSchema,
    reverse: z.boolean(),
    geometry_hash: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();

const terrainProfileOutputObjectSchema = terrainProfileDefinitionSchema
  .extend({
    geometry: z.array(lonLatSchema).min(2),
    road: terrainProfileRoadOutputSchema.optional(),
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

export const terrainProfileOutputSchema = terrainProfileOutputObjectSchema.superRefine((profile, context) => {
  if (profile.mode === "route") {
    if (profile.road === undefined) {
      context.addIssue({ code: "custom", path: ["road"], message: "route の生成断面には road が必要です" });
    }
    if (profile.endpoints === undefined) {
      context.addIssue({ code: "custom", path: ["endpoints"], message: "route の生成断面には endpoints が必要です" });
    }
    if (profile.scenario_slug === undefined) {
      context.addIssue({ code: "custom", path: ["scenario_slug"], message: "route の生成断面には scenario_slug が必要です" });
    }
    if (profile.segment_id === undefined) {
      context.addIssue({ code: "custom", path: ["segment_id"], message: "route の生成断面には segment_id が必要です" });
    }
    return;
  }

  if (profile.road !== undefined) {
    context.addIssue({ code: "custom", path: ["road"], message: "cross_section の生成断面には road を入れられません" });
  }
  if (profile.endpoints !== undefined) {
    context.addIssue({ code: "custom", path: ["endpoints"], message: "cross_section の生成断面には endpoints を入れられません" });
  }
  if (profile.scenario_slug !== undefined) {
    context.addIssue({ code: "custom", path: ["scenario_slug"], message: "cross_section の生成断面には scenario_slug を入れられません" });
  }
  if (profile.segment_id !== undefined) {
    context.addIssue({ code: "custom", path: ["segment_id"], message: "cross_section の生成断面には segment_id を入れられません" });
  }
  if (profile.reverse !== undefined) {
    context.addIssue({ code: "custom", path: ["reverse"], message: "cross_section の生成断面には reverse を入れられません" });
  }
});

export type TerrainProfileOutput = z.output<typeof terrainProfileOutputSchema>;
export type TerrainProfileSample = TerrainProfileOutput["samples"][number];
export type TerrainProfileRoadOutput = z.output<typeof terrainProfileRoadOutputSchema>;
