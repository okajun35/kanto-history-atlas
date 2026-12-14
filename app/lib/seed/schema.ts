import { z } from "zod";

import { LAYER_IDS } from "../map/layerCatalog";
import { isValidDayString } from "./dates";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const slugSchema = z
  .string()
  .regex(SLUG_PATTERN, "slug は英小文字・数字・ハイフンだけを使い、ハイフンで区切ってください");

const nonEmptyString = z.string().refine((value) => value.trim().length > 0, "空文字にできません");

const longitudeSchema = z
  .number()
  .finite()
  .min(-180, "経度は -180 以上にしてください")
  .max(180, "経度は 180 以下にしてください");

const latitudeSchema = z
  .number()
  .finite()
  .min(-90, "緯度は -90 以上にしてください")
  .max(90, "緯度は 90 以下にしてください");

export const cameraSchema = z
  .object({
    center: z.tuple([longitudeSchema, latitudeSchema]),
    zoom: z.number().finite().min(0, "zoom は 0 以上にしてください").max(24, "zoom は 24 以下にしてください"),
    pitch: z.number().finite().min(0, "pitch は 0 以上にしてください").max(85, "pitch は 85 以下にしてください").optional(),
    bearing: z
      .number()
      .finite()
      .min(-180, "bearing は -180 以上にしてください")
      .max(180, "bearing は 180 以下にしてください")
      .optional(),
  })
  .strict();

export const scenarioSchema = z
  .object({
    slug: slugSchema,
    region_slug: slugSchema,
    title: nonEmptyString,
    summary: z.string(),
    start_year: z.number().int(),
    end_year: z.number().int(),
    default_camera: cameraSchema,
    publish_status: z.enum(["draft", "published"]).optional(),
  })
  .strict();

export const sourceSchema = z
  .object({
    slug: slugSchema,
    title: nonEmptyString,
    publisher: nonEmptyString,
    url: z.url().refine((value) => value.startsWith("https://"), "url は https にしてください"),
    published: nonEmptyString,
    accessed_at: z.string().refine(isValidDayString, "accessed_at は存在する YYYY-MM-DD 形式の日付にしてください"),
    license: nonEmptyString,
    kind: z.enum(["primary", "secondary", "dataset"]),
    citation: nonEmptyString,
  })
  .strict();

export const siteSchema = z
  .object({
    slug: slugSchema,
    name: nonEmptyString,
    site_type: nonEmptyString,
    lon: longitudeSchema,
    lat: latitudeSchema,
    location_basis: z.enum(["original_site", "ruins", "monument", "reconstructed", "estimated"]),
    description: z.string(),
    publish_status: z.enum(["draft", "published"]),
  })
  .strict();

export const eventSchema = z
  .object({
    slug: slugSchema,
    title: nonEmptyString,
    start_date: z.string(),
    end_date: z.string().nullable(),
    date_precision: z.enum(["day", "month", "year"]),
    japanese_date: z.string().nullable().default(null),
    site_slug: slugSchema.nullable(),
    summary: z.string(),
    publish_status: z.enum(["draft", "published"]),
  })
  .strict();

export const stepNarrativeSchema = z
  .object({
    terrain: nonEmptyString.optional(),
    evidence: nonEmptyString.optional(),
    interpretation: nonEmptyString.optional(),
  })
  .strict();

export const stepSchema = z
  .object({
    seq: z.number().int().positive("seq は 1 以上の整数にしてください"),
    slug: slugSchema.optional(),
    event_slug: slugSchema.nullable(),
    display_year: z.number().int(),
    title: nonEmptyString.optional(),
    question: nonEmptyString.optional(),
    narrative: stepNarrativeSchema.optional(),
    layer_ids: z.array(z.enum(LAYER_IDS, "layer_ids には登録されているレイヤー ID を指定してください")).optional(),
    terrain_mode: z.enum(["2d", "3d"], "terrain_mode は 2d または 3d にしてください").optional(),
    profile_slugs: z.array(slugSchema).optional(),
    camera: cameraSchema,
  })
  .strict();

export const CLAIM_TYPES = ["historical_fact", "geographic_observation", "interpretation", "tradition"] as const;

export const claimSchema = z
  .object({
    entity_type: z.enum(["site", "event", "step"], "entity_type は site・event・step のいずれかにしてください"),
    entity_slug: slugSchema,
    claim_type: z.enum(CLAIM_TYPES, "claim_type は historical_fact・geographic_observation・interpretation・tradition のいずれかにしてください"),
    source_slug: slugSchema,
    locator: nonEmptyString,
    assertion: nonEmptyString,
    certainty: z.enum(["confirmed", "estimated", "disputed"]),
    aspect: z.enum(["location", "date", "content"]).nullish(),
    profile_slug: slugSchema.optional(),
  })
  .strict();

export const seedDataSchema = z
  .object({
    scenario: scenarioSchema,
    sources: z.array(sourceSchema),
    sites: z.array(siteSchema),
    events: z.array(eventSchema),
    steps: z.array(stepSchema),
    claims: z.array(claimSchema),
  })
  .strict();

export type SeedDataInput = z.input<typeof seedDataSchema>;
export type SeedData = z.output<typeof seedDataSchema>;
export type ScenarioSeed = z.output<typeof scenarioSchema>;
export type SourceSeed = z.output<typeof sourceSchema>;
export type SiteSeed = z.output<typeof siteSchema>;
export type EventSeed = z.output<typeof eventSchema>;
export type StepNarrative = z.output<typeof stepNarrativeSchema>;
export type StepSeed = z.output<typeof stepSchema>;
export type ClaimSeed = z.output<typeof claimSchema>;
