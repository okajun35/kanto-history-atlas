export const LAYER_IDS = ["hillshade", "edo-coast", "edo-roads", "sites"] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export const CAMERA_PRESETS = ["tokyo-bay", "kanto"] as const;
export type CameraPreset = (typeof CAMERA_PRESETS)[number];

export const PLAYBACK_ACTIONS = ["play", "pause", "next", "prev"] as const;
export type PlaybackAction = (typeof PLAYBACK_ACTIONS)[number];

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
      name: "control_playback";
      args: { action: PlaybackAction };
    }
  | {
      name: "select_step";
      args: { seq: number };
    }
  | {
      name: "focus_site";
      args: { site_slug: string };
    };

export interface MapCommandValidationContext {
  stepSeqs?: readonly number[];
  siteSlugs?: readonly string[];
}

export type ValidationResult =
  | { ok: true; command: MapCommand }
  | { ok: false; reason: string };

export interface MapActions {
  setLayers(layerIds: LayerId[], enabled: boolean): void;
  flyToPreset(preset: CameraPreset): void;
  controlPlayback?(action: PlaybackAction): void;
  selectStep?(seq: number): void;
  focusSite?(siteSlug: string): void;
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

function validateSetLayers(args: unknown): ValidationResult {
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

function validateFlyToPreset(args: unknown): ValidationResult {
  if (!isRecord(args) || !hasOnlyKeys(args, ["preset"])) {
    return reject("fly_to_preset の引数は preset だけです");
  }
  if (typeof args.preset !== "string" || !CAMERA_PRESETS.includes(args.preset as CameraPreset)) {
    return reject(`許可されていないカメラプリセットです: ${String(args.preset)}`);
  }
  return {
    ok: true,
    command: { name: "fly_to_preset", args: { preset: args.preset as CameraPreset } },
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

export function validateMapCommand(input: unknown, context: MapCommandValidationContext = {}): ValidationResult {
  if (!isRecord(input) || !hasOnlyKeys(input, ["name", "args"])) {
    return reject("コマンドは name と args を持つオブジェクトである必要があります");
  }
  if (input.name === "set_layers") {
    return validateSetLayers(input.args);
  }
  if (input.name === "fly_to_preset") {
    return validateFlyToPreset(input.args);
  }
  if (input.name === "control_playback") {
    return validateControlPlayback(input.args);
  }
  if (input.name === "select_step") {
    return validateSelectStep(input.args, context);
  }
  if (input.name === "focus_site") {
    return validateFocusSite(input.args, context);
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
    } else if (command.name === "control_playback") {
      if (!this.actions.controlPlayback) return { status: "rejected", reason: "再生操作は現在利用できません" };
      this.actions.controlPlayback(command.args.action);
    } else if (command.name === "select_step") {
      if (!this.actions.selectStep) return { status: "rejected", reason: "step 選択は現在利用できません" };
      this.actions.selectStep(command.args.seq);
    } else {
      if (!this.actions.focusSite) return { status: "rejected", reason: "史跡フォーカスは現在利用できません" };
      this.actions.focusSite(command.args.site_slug);
    }
    return { status: "executed", command };
  }
}
