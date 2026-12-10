import { LAYER_IDS, type LayerId, type MapCommand } from "./mapCommands";

export interface TextCommandParseResult {
  matched: boolean;
  commands: MapCommand[];
  message?: string;
}

export const COMMAND_USAGE_MESSAGE =
  "使える言い方の例: 「海岸線を表示して」「海岸線を消して」「街道を表示して」「陰影を消して」「東京湾を見せて」「関東全体を表示して」";

const LAYER_KEYWORDS: ReadonlyArray<{ layerId: LayerId; keywords: string[] }> = [
  { layerId: "hillshade", keywords: ["陰影", "地形"] },
  { layerId: "edo-coast", keywords: ["海岸線"] },
  { layerId: "edo-roads", keywords: ["街道"] },
];

const PRESET_KEYWORDS = [
  { preset: "tokyo-bay", keyword: "東京湾" },
  { preset: "kanto", keyword: "関東" },
] as const;

const NEGATIVE_PATTERN = /(消して|非表示|消す|隠して|表示しない|消去)/;

export function parseTextToCommands(text: string): TextCommandParseResult {
  const normalized = text.trim();
  const commands: MapCommand[] = [];
  if (!normalized) {
    return { matched: false, commands, message: COMMAND_USAGE_MESSAGE };
  }

  const enabled = !NEGATIVE_PATTERN.test(normalized);
  const layerIds = LAYER_IDS.filter((layerId) => {
    const entry = LAYER_KEYWORDS.find((candidate) => candidate.layerId === layerId);
    return entry?.keywords.some((keyword) => normalized.includes(keyword));
  });

  if (layerIds.length > 0) {
    commands.push({ name: "set_layers", args: { layer_ids: layerIds, enabled } });
  }

  const presetMatches = PRESET_KEYWORDS.map((entry) => ({
    preset: entry.preset,
    index: normalized.indexOf(entry.keyword),
  }))
    .filter((entry) => entry.index >= 0)
    .sort((a, b) => a.index - b.index);

  for (const entry of presetMatches) {
    commands.push({ name: "fly_to_preset", args: { preset: entry.preset } });
  }

  if (commands.length === 0) {
    return { matched: false, commands, message: COMMAND_USAGE_MESSAGE };
  }
  return { matched: true, commands };
}
