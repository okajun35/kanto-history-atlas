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

export const scenarioIntroSchema = z
  .object({
    question: nonEmptyString,
    overview: nonEmptyString,
    highlights: z.array(nonEmptyString).min(1).max(8),
    how_to: z.array(nonEmptyString).max(6),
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
    intro: scenarioIntroSchema.optional(),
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
    parent_event_slug: slugSchema.nullable().default(null),
    summary: z.string(),
    publish_status: z.enum(["draft", "published"]),
  })
  .strict();

export const ROAD_TYPES = ["edo_highway", "medieval_road", "ancient_road", "other"] as const;

const integerOrNull = z.number().int().nullish().default(null);

export const roadSegmentOriginSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("dataset_extract"),
      dataset: nonEmptyString,
      feature: nonEmptyString,
      vertex_range: z.tuple([z.number().int(), z.number().int()]),
    })
    .strict(),
  z
    .object({
      kind: z.literal("points_connected"),
      note: nonEmptyString,
    })
    .strict(),
]);

export const roadSegmentSchema = z
  .object({
    id: nonEmptyString,
    certainty: z.enum(["confirmed", "estimated", "disputed"]),
    coordinates: z
      .array(z.tuple([longitudeSchema, latitudeSchema]))
      .min(2, "区間の座標列は 2 点以上にしてください"),
    origin: roadSegmentOriginSchema,
  })
  .strict();

export const roadSchema = z
  .object({
    slug: slugSchema,
    name: nonEmptyString,
    road_type: z.enum(ROAD_TYPES, "road_type は edo_highway・medieval_road・ancient_road・other のいずれかにしてください"),
    period_label: z.string(),
    valid_from_year: integerOrNull,
    valid_to_year: integerOrNull,
    description: z.string(),
    publish_status: z.enum(["draft", "published"]),
    segments: z.array(roadSegmentSchema).min(1, "道には 1 件以上の区間が必要です"),
  })
  .strict();

export const CLAIM_TYPES = ["historical_fact", "geographic_observation", "interpretation", "tradition"] as const;

export const stepHighlightedSiteSchema = z
  .object({
    site_slug: slugSchema,
    label: nonEmptyString,
  })
  .strict();

function boundedNonEmptyString(maxLength: number, maxMessage: string) {
  return z.string().max(maxLength, maxMessage).refine((value) => value.trim().length > 0, "空文字にできません");
}

export const sceneBeatGuessSchema = z
  .object({
    candidate_site_slugs: z
      .array(slugSchema)
      .min(2, "予想の候補は 2 件以上にしてください")
      .max(10, "予想の候補は 10 件以内にしてください"),
  })
  .strict();

export const sceneBeatRevealSchema = z
  .object({
    label: boundedNonEmptyString(24, "reveal の label は 24 字以内にしてください"),
  })
  .strict();

export const SCENE_MAP_SIDES = ["attacker", "defender"] as const;
export const SCENE_MAP_UNIT_STATES = ["advancing", "fighting", "holding", "defeated", "retreated"] as const;

const sceneMapSideSchema = z.enum(SCENE_MAP_SIDES, "side は attacker・defender のいずれかにしてください");
const sceneMapCoordinateSchema = z.tuple([longitudeSchema, latitudeSchema]);

export const sceneMapMovementSchema = z
  .object({
    side: sceneMapSideSchema,
    label: boundedNonEmptyString(24, "進路の label は 24 字以内にしてください"),
    coordinates: z
      .array(sceneMapCoordinateSchema)
      .min(2, "進路の座標列は 2 点以上にしてください")
      .max(20, "進路の座標列は 20 点以内にしてください"),
  })
  .strict();

export const sceneMapUnitSchema = z
  .object({
    side: sceneMapSideSchema,
    name: boundedNonEmptyString(20, "部隊の name は 20 字以内にしてください"),
    strength: boundedNonEmptyString(16, "部隊の strength は 16 字以内にしてください").optional(),
    state: z.enum(SCENE_MAP_UNIT_STATES, "state は advancing・fighting・holding・defeated・retreated のいずれかにしてください"),
    coordinates: sceneMapCoordinateSchema,
  })
  .strict();

export const sceneMapBattleSchema = z
  .object({
    coordinates: sceneMapCoordinateSchema,
    label: boundedNonEmptyString(16, "戦闘の label は 16 字以内にしてください").optional(),
  })
  .strict();

export const sceneBeatMapItemsSchema = z
  .object({
    movements: z.array(sceneMapMovementSchema).optional(),
    units: z.array(sceneMapUnitSchema).optional(),
    battles: z.array(sceneMapBattleSchema).optional(),
  })
  .strict();

const sceneProfileDistanceSchema = z.number().finite().min(0, "d_m は 0 以上にしてください");

export const sceneProfileUnitSchema = z
  .object({
    side: sceneMapSideSchema,
    name: boundedNonEmptyString(20, "断面の部隊の name は 20 字以内にしてください"),
    strength: boundedNonEmptyString(16, "断面の部隊の strength は 16 字以内にしてください").optional(),
    state: z.enum(SCENE_MAP_UNIT_STATES, "state は advancing・fighting・holding・defeated・retreated のいずれかにしてください"),
    d_m: sceneProfileDistanceSchema,
  })
  .strict();

export const sceneProfileBattleSchema = z
  .object({
    d_m: sceneProfileDistanceSchema,
    label: boundedNonEmptyString(16, "断面の戦闘の label は 16 字以内にしてください").optional(),
  })
  .strict();

export const sceneProfileRangeSchema = z
  .object({
    start_d_m: sceneProfileDistanceSchema,
    end_d_m: sceneProfileDistanceSchema,
    label: boundedNonEmptyString(24, "断面の範囲の label は 24 字以内にしてください"),
  })
  .strict();

export const sceneBeatProfileSchema = z
  .object({
    profile_slug: slugSchema,
    title: boundedNonEmptyString(24, "断面の title は 24 字以内にしてください"),
    start_label: boundedNonEmptyString(12, "断面の start_label は 12 字以内にしてください"),
    end_label: boundedNonEmptyString(12, "断面の end_label は 12 字以内にしてください"),
    units: z.array(sceneProfileUnitSchema).max(6, "断面の部隊は 6 件以内にしてください").optional(),
    battles: z.array(sceneProfileBattleSchema).max(4, "断面の戦闘は 4 件以内にしてください").optional(),
    ranges: z.array(sceneProfileRangeSchema).max(2, "断面の範囲は 2 件以内にしてください").optional(),
  })
  .strict();

export const sceneBeatReadingSchema = z
  .object({
    text: boundedNonEmptyString(400, "reading の text は 400 字以内にしてください"),
    source_slugs: z.array(slugSchema).min(1, "reading の出典は 1 件以上にしてください").max(12, "reading の出典は 12 件以内にしてください"),
    claim_ids: z
      .array(z.string().regex(/^K[CH]\d+-\d{2}$/u, "claim id は KH1-04 や KC4-09 の形式にしてください"))
      .max(16, "reading の claim_ids は 16 件以内にしてください"),
  })
  .strict();

export const sceneBeatViewshedSchema = z
  .object({
    slug: slugSchema,
    label: boundedNonEmptyString(30, "viewshed の label は 30 字以内にしてください"),
  })
  .strict();

export const sceneBeatNarrationSchema = z
  .object({
    audio_src: z
      .string()
      .regex(
        /^\/audio\/scenes\/[a-z0-9/_-]+\.mp3$/,
        "audio_src は /audio/scenes/ で始まり、英小文字・数字・ハイフン・アンダースコア・スラッシュだけを使う .mp3 のパスにしてください",
      ),
    duration_s: z
      .number()
      .finite()
      .positive("duration_s は 0 より大きくしてください")
      .max(120, "duration_s は 120 以下にしてください"),
  })
  .strict();

export const sceneBeatSchema = z
  .object({
    label: boundedNonEmptyString(24, "コマの label は 24 字以内にしてください"),
    claim_type: z.enum(CLAIM_TYPES, "claim_type は historical_fact・geographic_observation・interpretation・tradition のいずれかにしてください"),
    caption: boundedNonEmptyString(140, "caption は 140 字以内にしてください"),
    source_slugs: z.array(slugSchema).min(1, "コマの出典は 1 件以上にしてください"),
    focus: z.enum(["map", "profile"], "focus は map・profile のいずれかにしてください").optional(),
    subtitle: boundedNonEmptyString(60, "subtitle は 60 字以内にしてください").optional(),
    viewshed: sceneBeatViewshedSchema.optional(),
    reading: sceneBeatReadingSchema.optional(),
    narration: sceneBeatNarrationSchema.optional(),
    camera: cameraSchema,
    highlighted_sites: z.array(stepHighlightedSiteSchema).optional(),
    map_items: sceneBeatMapItemsSchema.optional(),
    profiles: z
      .array(sceneBeatProfileSchema)
      .min(1, "コマの断面は 1 件以上にしてください")
      .max(3, "コマの断面は 3 件以内にしてください")
      .optional(),
    guess: sceneBeatGuessSchema.optional(),
    reveal: sceneBeatRevealSchema.optional(),
  })
  .strict();

export const stepSceneSchema = z
  .object({
    beats: z.array(sceneBeatSchema).min(2, "シーンのコマは 2 件以上にしてください").max(12, "シーンのコマは 12 件以内にしてください"),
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
    profile_view: z.enum(["single", "compare"], "profile_view は single または compare にしてください").optional(),
    radial_slug: slugSchema.optional(),
    road_slugs: z.array(slugSchema).optional(),
    highlighted_sites: z.array(stepHighlightedSiteSchema).optional(),
    scene: stepSceneSchema.optional(),
    camera: cameraSchema,
  })
  .strict();

export const claimSchema = z
  .object({
    entity_type: z.enum(["site", "event", "step", "road"], "entity_type は site・event・step・road のいずれかにしてください"),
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
    roads: z.array(roadSchema).optional(),
    steps: z.array(stepSchema),
    claims: z.array(claimSchema),
  })
  .strict();

export type SeedDataInput = z.input<typeof seedDataSchema>;
export type SeedData = z.output<typeof seedDataSchema>;
export type ScenarioIntro = z.output<typeof scenarioIntroSchema>;
export type ScenarioSeed = z.output<typeof scenarioSchema>;
export type SourceSeed = z.output<typeof sourceSchema>;
export type SiteSeed = z.output<typeof siteSchema>;
export type EventSeed = z.output<typeof eventSchema>;
export type RoadSegmentOrigin = z.output<typeof roadSegmentOriginSchema>;
export type RoadSegmentSeed = z.output<typeof roadSegmentSchema>;
export type RoadSeed = z.output<typeof roadSchema>;
export type StepNarrative = z.output<typeof stepNarrativeSchema>;
export type StepHighlightedSite = z.output<typeof stepHighlightedSiteSchema>;
export type SceneBeatGuess = z.output<typeof sceneBeatGuessSchema>;
export type SceneBeatReveal = z.output<typeof sceneBeatRevealSchema>;
export type SceneMapSide = z.output<typeof sceneMapSideSchema>;
export type SceneMapUnitState = z.output<typeof sceneMapUnitSchema>["state"];
export type SceneMapMovement = z.output<typeof sceneMapMovementSchema>;
export type SceneMapUnit = z.output<typeof sceneMapUnitSchema>;
export type SceneMapBattle = z.output<typeof sceneMapBattleSchema>;
export type SceneBeatMapItems = z.output<typeof sceneBeatMapItemsSchema>;
export type SceneProfileUnit = z.output<typeof sceneProfileUnitSchema>;
export type SceneProfileBattle = z.output<typeof sceneProfileBattleSchema>;
export type SceneProfileRange = z.output<typeof sceneProfileRangeSchema>;
export type SceneBeatProfile = z.output<typeof sceneBeatProfileSchema>;
export type SceneBeatReading = z.output<typeof sceneBeatReadingSchema>;
export type SceneBeatNarration = z.output<typeof sceneBeatNarrationSchema>;
export type SceneBeatViewshed = z.output<typeof sceneBeatViewshedSchema>;
export type SceneBeat = z.output<typeof sceneBeatSchema>;
export type StepScene = z.output<typeof stepSceneSchema>;
export type StepSeed = z.output<typeof stepSchema>;
export type ClaimSeed = z.output<typeof claimSchema>;
