export const LAYER_IDS = ["hillshade", "edo-coast", "edo-roads"] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export const CAMERA_PRESETS = ["tokyo-bay", "kanto"] as const;
export type CameraPreset = (typeof CAMERA_PRESETS)[number];

export type MapCommand =
  | {
      name: "set_layers";
      args: { layer_ids: LayerId[]; enabled: boolean };
    }
  | {
      name: "fly_to_preset";
      args: { preset: CameraPreset };
    };

export type ValidationResult =
  | { ok: true; command: MapCommand }
  | { ok: false; reason: string };

export interface MapActions {
  setLayers(layerIds: LayerId[], enabled: boolean): void;
  flyToPreset(preset: CameraPreset): void;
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

export function validateMapCommand(input: unknown): ValidationResult {
  if (!isRecord(input) || !hasOnlyKeys(input, ["name", "args"])) {
    return reject("コマンドは name と args を持つオブジェクトである必要があります");
  }
  if (input.name === "set_layers") {
    return validateSetLayers(input.args);
  }
  if (input.name === "fly_to_preset") {
    return validateFlyToPreset(input.args);
  }
  return reject(`許可されていないコマンドです: ${String(input.name)}`);
}

export class MapController {
  constructor(private readonly actions: MapActions) {}

  execute(input: unknown): CommandExecutionResult {
    const validation = validateMapCommand(input);
    if (!validation.ok) {
      return { status: "rejected", reason: validation.reason };
    }
    if (validation.command.name === "set_layers") {
      this.actions.setLayers(validation.command.args.layer_ids, validation.command.args.enabled);
    } else {
      this.actions.flyToPreset(validation.command.args.preset);
    }
    return { status: "executed", command: validation.command };
  }
}
