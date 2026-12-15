import { LAYER_IDS, type LayerId } from "./map/layerCatalog";

export { LAYER_IDS };
export type { LayerId };

export type CameraPreset = string;

export const PLAYBACK_ACTIONS = ["play", "pause", "next", "prev"] as const;
export type PlaybackAction = (typeof PLAYBACK_ACTIONS)[number];

export const TERRAIN_MODES = ["2d", "3d"] as const;
export type TerrainMode = (typeof TERRAIN_MODES)[number];

export type MapCommand =
  | {
      name: "set_layers";
      args: { layer_ids: LayerId[]; enabled: boolean };
    }
  | {
      name: "fly_to_preset";
      args: { preset: CameraPreset };
    }
  | {
      name: "select_region";
      args: { region_slug: string };
    }
  | {
      name: "control_playback";
      args: { action: PlaybackAction };
    }
  | {
      name: "select_step";
      args: { seq: number };
    }
  | {
      name: "select_chapter";
      args: { chapter_slug: string };
    }
  | {
      name: "focus_site";
      args: { site_slug: string };
    }
  | {
      name: "set_terrain_mode";
      args: { mode: TerrainMode };
    }
  | {
      name: "show_elevation_profile";
      args: { profile_id: string };
    }
  | {
      name: "compare_historical_roads";
      args: { road_slugs: string[] };
    };

export interface HistoricalRoadComparisonTarget {
  road_slug: string;
  terrain_profile_slug: string;
  region_slug: string;
}

export interface MapCommandValidationContext {
  stepSeqs?: readonly number[];
  chapterSlugs?: readonly string[];
  siteSlugs?: readonly string[];
  layerIds?: readonly LayerId[];
  cameraPresets?: readonly string[];
  regionSlugs?: readonly string[];
  regionSlug?: string;
  terrainProfileSlugs?: readonly string[];
  historicalRoadTargets?: readonly HistoricalRoadComparisonTarget[];
}

export type ValidationResult =
  | { ok: true; command: MapCommand }
  | { ok: false; reason: string };

export interface MapActions {
  setLayers(layerIds: LayerId[], enabled: boolean): void;
  flyToPreset(preset: CameraPreset): void;
  selectRegion?(regionSlug: string): void;
  controlPlayback?(action: PlaybackAction): void;
  selectStep?(seq: number): void;
  selectChapter?(chapterSlug: string): void;
  focusSite?(siteSlug: string): void;
  setTerrainMode?(mode: TerrainMode): void;
  showElevationProfile?(profileId: string): void;
  compareHistoricalRoads?(roadSlugs: string[]): void;
}

export type CommandExecutionResult =
  | { status: "executed"; command: MapCommand }
  | { status: "rejected"; reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function reject(reason: string): ValidationResult {
  return { ok: false, reason };
}

function hasOnlyKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key)) && keys.every((key) => key in value);
}

function validateSetLayers(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["layer_ids", "enabled"])) {
    return reject("set_layers の引数は layer_ids と enabled だけです");
  }
  if (!Array.isArray(args.layer_ids) || args.layer_ids.length === 0) {
    return reject("layer_ids は 1 件以上の配列である必要があります");
  }
  const invalidLayer = args.layer_ids.find(
    (layerId) => typeof layerId !== "string" || !LAYER_IDS.includes(layerId as LayerId),
  );
  if (invalidLayer !== undefined) {
    return reject(`許可されていないレイヤー ID です: ${String(invalidLayer)}`);
  }
  if (new Set(args.layer_ids).size !== args.layer_ids.length) {
    return reject("layer_ids に重複があります");
  }
  if (context.layerIds) {
    const outsideRegion = args.layer_ids.find((layerId) => !context.layerIds?.includes(layerId as LayerId));
    if (outsideRegion !== undefined) {
      return reject(`選択中の地域では利用できないレイヤー ID です: ${String(outsideRegion)}`);
    }
  }
  if (typeof args.enabled !== "boolean") {
    return reject("enabled は boolean である必要があります");
  }
  return {
    ok: true,
    command: {
      name: "set_layers",
      args: { layer_ids: args.layer_ids as LayerId[], enabled: args.enabled },
    },
  };
}

function validateFlyToPreset(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["preset"])) {
    return reject("fly_to_preset の引数は preset だけです");
  }
  if (typeof args.preset !== "string" || args.preset.length === 0) {
    return reject("preset は空でない文字列である必要があります");
  }
  if (!context.cameraPresets) {
    return reject("fly_to_preset を検証するには地域のカメラプリセットの一覧が必要です");
  }
  if (!context.cameraPresets.includes(args.preset)) {
    return reject(`選択中の地域では利用できないカメラプリセットです: ${args.preset}`);
  }
  return {
    ok: true,
    command: { name: "fly_to_preset", args: { preset: args.preset } },
  };
}

function validateSelectRegion(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["region_slug"])) {
    return reject("select_region の引数は region_slug だけです");
  }
  if (typeof args.region_slug !== "string" || args.region_slug.length === 0) {
    return reject("region_slug は空でない文字列である必要があります");
  }
  if (!context.regionSlugs) {
    return reject("select_region を検証するには登録済み地域の一覧が必要です");
  }
  if (!context.regionSlugs.includes(args.region_slug)) {
    return reject(`登録されていない地域です: ${args.region_slug}`);
  }
  return {
    ok: true,
    command: { name: "select_region", args: { region_slug: args.region_slug } },
  };
}

function validateControlPlayback(args: unknown): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["action"])) {
    return reject("control_playback の引数は action だけです");
  }
  if (typeof args.action !== "string" || !PLAYBACK_ACTIONS.includes(args.action as PlaybackAction)) {
    return reject(`許可されていない再生操作です: ${String(args.action)}`);
  }
  return {
    ok: true,
    command: { name: "control_playback", args: { action: args.action as PlaybackAction } },
  };
}

function validateSelectStep(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["seq"])) {
    return reject("select_step の引数は seq だけです");
  }
  if (!context.stepSeqs || context.stepSeqs.length === 0) {
    return reject("select_step を検証するには存在する seq の一覧が必要です");
  }
  if (typeof args.seq !== "number" || !Number.isInteger(args.seq)) {
    return reject("seq は整数である必要があります");
  }
  if (!context.stepSeqs.includes(args.seq)) {
    return reject(`存在しない step の seq です: ${args.seq}`);
  }
  return {
    ok: true,
    command: { name: "select_step", args: { seq: args.seq } },
  };
}


function validateSelectChapter(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["chapter_slug"])) {
    return reject("select_chapter の引数は chapter_slug だけです");
  }
  if (!context.chapterSlugs || context.chapterSlugs.length === 0) {
    return reject("select_chapter を検証するには存在する章の chapter_slug の一覧が必要です");
  }
  if (typeof args.chapter_slug !== "string" || args.chapter_slug.length === 0) {
    return reject("chapter_slug は空でない文字列である必要があります");
  }
  if (!context.chapterSlugs.includes(args.chapter_slug)) {
    return reject(`シナリオに存在しない章の slug です: ${args.chapter_slug}`);
  }
  return {
    ok: true,
    command: { name: "select_chapter", args: { chapter_slug: args.chapter_slug } },
  };
}

function validateFocusSite(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["site_slug"])) {
    return reject("focus_site の引数は site_slug だけです");
  }
  if (!context.siteSlugs || context.siteSlugs.length === 0) {
    return reject("focus_site を検証するには存在する史跡 slug の一覧が必要です");
  }
  if (typeof args.site_slug !== "string" || args.site_slug.length === 0) {
    return reject("site_slug は空でない文字列である必要があります");
  }
  if (!context.siteSlugs.includes(args.site_slug)) {
    return reject(`シナリオに存在しない史跡 slug です: ${args.site_slug}`);
  }
  return {
    ok: true,
    command: { name: "focus_site", args: { site_slug: args.site_slug } },
  };
}

function validateSetTerrainMode(args: unknown): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["mode"])) {
    return reject("set_terrain_mode の引数は mode だけです");
  }
  if (typeof args.mode !== "string" || !TERRAIN_MODES.includes(args.mode as TerrainMode)) {
    return reject(`許可されていない地形表示モードです: ${String(args.mode)}`);
  }
  return {
    ok: true,
    command: { name: "set_terrain_mode", args: { mode: args.mode as TerrainMode } },
  };
}

function validateShowElevationProfile(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["profile_id"])) {
    return reject("show_elevation_profile の引数は profile_id だけです");
  }
  if (!context.terrainProfileSlugs) {
    return reject("show_elevation_profile を検証するには選択中の地域の断面一覧が必要です");
  }
  if (typeof args.profile_id !== "string" || args.profile_id.length === 0) {
    return reject("profile_id は空でない文字列である必要があります");
  }
  if (!context.terrainProfileSlugs.includes(args.profile_id)) {
    return reject(`選択中の地域では利用できない断面です: ${args.profile_id}`);
  }
  return {
    ok: true,
    command: { name: "show_elevation_profile", args: { profile_id: args.profile_id } },
  };
}

function validateCompareHistoricalRoads(args: unknown, context: MapCommandValidationContext): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["road_slugs"])) {
    return reject("compare_historical_roads の引数は road_slugs だけです");
  }
  if (!Array.isArray(args.road_slugs) || args.road_slugs.length < 2 || args.road_slugs.length > 4) {
    return reject("road_slugs は 2〜4 件の配列である必要があります");
  }
  if (args.road_slugs.some((roadSlug) => typeof roadSlug !== "string" || roadSlug.length === 0)) {
    return reject("road_slugs は空でない文字列だけを含む必要があります");
  }
  const roadSlugs = args.road_slugs as string[];
  if (new Set(roadSlugs).size !== roadSlugs.length) {
    return reject("road_slugs に重複があります");
  }
  if (!context.historicalRoadTargets) {
    return reject("compare_historical_roads を検証するには route 断面を持つ道の一覧が必要です");
  }
  const targetsByRoadSlug = new Map<string, (typeof context.historicalRoadTargets)[number]>();
  for (const target of context.historicalRoadTargets) {
    if (!targetsByRoadSlug.has(target.road_slug)) targetsByRoadSlug.set(target.road_slug, target);
  }
  for (const roadSlug of roadSlugs) {
    const target = targetsByRoadSlug.get(roadSlug);
    if (!target) {
      return reject(`選択中の地域で route 断面が登録・公開済みの道ではありません: ${roadSlug}`);
    }
    if (context.regionSlug && target.region_slug !== context.regionSlug) {
      return reject(`選択中の地域で route 断面が登録・公開済みの道ではありません: ${roadSlug}`);
    }
    if (context.terrainProfileSlugs && !context.terrainProfileSlugs.includes(target.terrain_profile_slug)) {
      return reject(`道 "${roadSlug}" の route 断面は選択中の地域で公開されていません`);
    }
  }
  return {
    ok: true,
    command: { name: "compare_historical_roads", args: { road_slugs: roadSlugs } },
  };
}

export function validateMapCommand(input: unknown, context: MapCommandValidationContext = {}): ValidationResult {
  if (!isRecord(input) || !hasOnlyKeys(input, ["name", "args"])) {
    return reject("コマンドは name と args を持つオブジェクトである必要があります");
  }
  if (input.name === "set_layers") {
    return validateSetLayers(input.args, context);
  }
  if (input.name === "fly_to_preset") {
    return validateFlyToPreset(input.args, context);
  }
  if (input.name === "select_region") {
    return validateSelectRegion(input.args, context);
  }
  if (input.name === "control_playback") {
    return validateControlPlayback(input.args);
  }
  if (input.name === "select_step") {
    return validateSelectStep(input.args, context);
  }
  if (input.name === "select_chapter") {
    return validateSelectChapter(input.args, context);
  }
  if (input.name === "focus_site") {
    return validateFocusSite(input.args, context);
  }
  if (input.name === "set_terrain_mode") {
    return validateSetTerrainMode(input.args);
  }
  if (input.name === "show_elevation_profile") {
    return validateShowElevationProfile(input.args, context);
  }
  if (input.name === "compare_historical_roads") {
    return validateCompareHistoricalRoads(input.args, context);
  }
  return reject(`許可されていないコマンドです: ${String(input.name)}`);
}

export class MapController {
  constructor(
    private readonly actions: MapActions,
    private readonly context: MapCommandValidationContext = {},
  ) {}

  execute(input: unknown): CommandExecutionResult {
    const validation = validateMapCommand(input, this.context);
    if (!validation.ok) {
      return { status: "rejected", reason: validation.reason };
    }

    const command = validation.command;
    if (command.name === "set_layers") {
      this.actions.setLayers(command.args.layer_ids, command.args.enabled);
    } else if (command.name === "fly_to_preset") {
      this.actions.flyToPreset(command.args.preset);
    } else if (command.name === "select_region") {
      if (!this.actions.selectRegion) return { status: "rejected", reason: "地域選択は現在利用できません" };
      this.actions.selectRegion(command.args.region_slug);
    } else if (command.name === "control_playback") {
      if (!this.actions.controlPlayback) return { status: "rejected", reason: "再生操作は現在利用できません" };
      this.actions.controlPlayback(command.args.action);
    } else if (command.name === "select_step") {
      if (!this.actions.selectStep) return { status: "rejected", reason: "step 選択は現在利用できません" };
      this.actions.selectStep(command.args.seq);
    } else if (command.name === "select_chapter") {
      if (!this.actions.selectChapter) return { status: "rejected", reason: "章の選択は現在利用できません" };
      this.actions.selectChapter(command.args.chapter_slug);
    } else if (command.name === "focus_site") {
      if (!this.actions.focusSite) return { status: "rejected", reason: "史跡フォーカスは現在利用できません" };
      this.actions.focusSite(command.args.site_slug);
    } else if (command.name === "set_terrain_mode") {
      if (!this.actions.setTerrainMode) return { status: "rejected", reason: "地形表示モードの切り替えは現在利用できません" };
      this.actions.setTerrainMode(command.args.mode);
    } else if (command.name === "show_elevation_profile") {
      if (!this.actions.showElevationProfile) return { status: "rejected", reason: "断面図の表示は現在利用できません" };
      this.actions.showElevationProfile(command.args.profile_id);
    } else {
      if (!this.actions.compareHistoricalRoads) return { status: "rejected", reason: "街道断面の比較は現在利用できません" };
      this.actions.compareHistoricalRoads(command.args.road_slugs);
    }
    return { status: "executed", command };
  }
}
