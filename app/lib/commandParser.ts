import type { Region } from "./history/regions";
import { LAYER_IDS, type LayerId, type MapCommand, type PlaybackAction } from "./mapCommands";
import type { EventSeed, SeedData, SiteSeed, StepSeed } from "./seed/schema";

export interface TextCommandParseResult {
  matched: boolean;
  commands: MapCommand[];
  message?: string;
}

export interface TerrainProfileCommandTarget {
  slug: string;
  region_slug: string;
  keywords: readonly string[];
  mode?: "cross_section" | "route";
  road_slug?: string | null;
}

export interface TextCommandParseOptions {
  scenario?: SeedData;
  region?: Region;
  regions?: readonly Region[];
  terrainProfiles?: readonly TerrainProfileCommandTarget[];
}

export const COMMAND_USAGE_MESSAGE =
  "使える言い方の例: 「海岸線を表示して」「海岸線を消して」「史跡を消して」「東京湾を見せて」「再生」「次へ」「久里浜を見せて」「3D」「断面を見せて」「街道を比較」";

const LAYER_KEYWORDS: ReadonlyArray<{ layerId: LayerId; keywords: string[] }> = [
  { layerId: "hillshade", keywords: ["陰影", "地形"] },
  { layerId: "elevation-tint", keywords: ["標高", "段彩"] },
  { layerId: "edo-coast", keywords: ["海岸線"] },
  { layerId: "edo-roads", keywords: [] },
  { layerId: "historical-roads", keywords: [] },
  { layerId: "sites", keywords: ["史跡"] },
];

const NEGATIVE_PATTERN = /(消して|非表示|消す|隠して|表示しない|消去)/;

const PLAYBACK_KEYWORDS: ReadonlyArray<{ keyword: string; action: PlaybackAction; weak: boolean }> = [
  { keyword: "一時停止", action: "pause", weak: false },
  { keyword: "戻って", action: "prev", weak: false },
  { keyword: "始めて", action: "play", weak: true },
  { keyword: "止めて", action: "pause", weak: true },
  { keyword: "再生", action: "play", weak: false },
  { keyword: "次へ", action: "next", weak: false },
  { keyword: "次に", action: "next", weak: false },
  { keyword: "前へ", action: "prev", weak: false },
  { keyword: "前に", action: "prev", weak: false },
  { keyword: "停止", action: "pause", weak: true },
  { keyword: "次", action: "next", weak: true },
  { keyword: "前", action: "prev", weak: true },
];

const TRAILING_GENERIC_SITE_WORDS = ["記念碑", "資料館", "公園", "跡地", "跡"] as const;

type AliasSource = "base" | "inner" | "keyword" | "event";

interface SiteAlias {
  alias: string;
  source: AliasSource;
  eventLinked: boolean;
}

interface SiteMatch {
  site: SiteSeed;
  index: number;
  score: number;
  alias: string;
  siteOrder: number;
}

function keywordStopRequested(text: string, keyword: string): boolean {
  let searchFrom = 0;
  while (searchFrom < text.length) {
    const keywordIndex = text.indexOf(keyword, searchFrom);
    if (keywordIndex < 0) return false;
    const afterKeyword = text.slice(keywordIndex + keyword.length);
    if (/^[^。、，,]{0,8}止めて/.test(afterKeyword)) return true;
    searchFrom = keywordIndex + keyword.length;
  }
  return false;
}

function layerStopRequested(text: string, layerIds: readonly LayerId[]): boolean {
  return layerIds.some((layerId) => {
    const entry = LAYER_KEYWORDS.find((candidate) => candidate.layerId === layerId);
    return entry?.keywords.some((keyword) => keywordStopRequested(text, keyword));
  });
}

function roadLayerCommandTargets(text: string, region: Region | undefined): LayerId[] {
  const mentionsHistoricalRoads = text.includes("歴史街道");
  const mentionsRoads = mentionsHistoricalRoads || text.includes("街道");
  if (!mentionsRoads) return [];
  const hasHistoricalRoads = region?.layer_ids.includes("historical-roads") === true;
  if (hasHistoricalRoads) return ["historical-roads"];
  return ["edo-roads"];
}

function roadLayerStopRequested(text: string, layerIds: readonly LayerId[]): boolean {
  return layerIds.some((layerId) => layerId === "edo-roads" || layerId === "historical-roads") && keywordStopRequested(text, "街道");
}

function playbackCommands(text: string, skipWeakPause: boolean): MapCommand[] {
  interface KeywordMatch {
    keyword: string;
    action: PlaybackAction;
    weak: boolean;
    index: number;
  }

  const matches: KeywordMatch[] = [];
  for (const entry of PLAYBACK_KEYWORDS) {
    let searchFrom = 0;
    while (searchFrom < text.length) {
      const index = text.indexOf(entry.keyword, searchFrom);
      if (index < 0) break;
      matches.push({ ...entry, index });
      searchFrom = index + entry.keyword.length;
    }
  }

  matches.sort((left, right) => left.index - right.index || right.keyword.length - left.keyword.length);
  const selected: KeywordMatch[] = [];
  let coveredEnd = -1;
  for (const match of matches) {
    if (match.index < coveredEnd) continue;
    selected.push(match);
    coveredEnd = match.index + match.keyword.length;
  }

  return selected
    .filter((match) => !(skipWeakPause && match.weak && match.action === "pause"))
    .map((match) => ({ name: "control_playback", args: { action: match.action } }));
}

function addAlias(aliases: Map<string, SiteAlias>, value: string, source: AliasSource, eventLinked = false): void {
  const alias = value.trim();
  if (alias.length < 2) return;
  const existing = aliases.get(alias);
  if (!existing) {
    aliases.set(alias, { alias, source, eventLinked });
    return;
  }
  aliases.set(alias, { ...existing, eventLinked: existing.eventLinked || eventLinked });
}

function suffixVariants(value: string): string[] {
  const variants = [value];
  let current = value;
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of TRAILING_GENERIC_SITE_WORDS) {
      if (current.endsWith(suffix) && current.length > suffix.length) {
        current = current.slice(0, -suffix.length);
        variants.push(current);
        changed = true;
      }
    }
  }
  return variants;
}

function splitSiteName(name: string): { base: string; inners: string[] } {
  const inners = [...name.matchAll(/[（(]([^）)]+)[）)]/g)].map((match) => match[1].trim()).filter(Boolean);
  const base = name.replace(/[（(][^）)]*[）)]/g, "").trim();
  return { base, inners };
}

function locationPrefixFromTitle(title: string): string | null {
  const match = title.match(/^([^にでがをはの、。]{2,12})[にでがをはの]/u);
  return match?.[1] ?? null;
}

function addTreatyAliases(aliases: Map<string, SiteAlias>, text: string, source: AliasSource, eventLinked: boolean): void {
  if (!text.includes("条約")) return;
  addAlias(aliases, "条約", source, eventLinked);
  const match = text.match(/[^\s（）()の]*条約/u);
  if (match) addAlias(aliases, match[0], source, eventLinked);
}

function siteAliases(site: SiteSeed, events: readonly EventSeed[]): SiteAlias[] {
  const aliases = new Map<string, SiteAlias>();
  const { base, inners } = splitSiteName(site.name);

  for (const variant of suffixVariants(base)) addAlias(aliases, variant, "base");
  for (const inner of inners) {
    if (inner.length < 3) continue;
    for (const variant of suffixVariants(inner)) addAlias(aliases, variant, "inner");
  }

  if (base.includes("台場")) addAlias(aliases, "台場", "keyword");
  addTreatyAliases(aliases, base, "keyword", false);
  for (const inner of inners) addTreatyAliases(aliases, inner, "keyword", false);

  const linkedEvents = events.filter((event) => event.site_slug === site.slug);
  for (const event of linkedEvents) {
    const prefix = locationPrefixFromTitle(event.title);
    if (prefix) addAlias(aliases, prefix, "event", true);
    addTreatyAliases(aliases, event.title, "event", true);
  }

  return [...aliases.values()];
}

function aliasScore(alias: SiteAlias, site: SiteSeed, events: readonly EventSeed[]): number {
  const sourceScore: Record<AliasSource, number> = { base: 8, inner: 6, event: 5, keyword: 3 };
  const linkedEventBonus = events.some((event) => event.site_slug === site.slug && event.title.includes(alias.alias)) ? 15 : 0;
  return alias.alias.length * 10 + sourceScore[alias.source] + linkedEventBonus + (alias.eventLinked ? 4 : 0);
}

function findSiteMatch(text: string, scenario: SeedData): SiteMatch | null {
  const matches: SiteMatch[] = [];
  scenario.sites.forEach((site, siteOrder) => {
    for (const alias of siteAliases(site, scenario.events)) {
      const index = text.indexOf(alias.alias);
      if (index < 0) continue;
      matches.push({
        site,
        index,
        score: aliasScore(alias, site, scenario.events),
        alias: alias.alias,
        siteOrder,
      });
    }
  });

  if (matches.length === 0) return null;
  matches.sort(
    (left, right) =>
      right.score - left.score ||
      left.index - right.index ||
      left.siteOrder - right.siteOrder ||
      (left.site.slug < right.site.slug ? -1 : left.site.slug > right.site.slug ? 1 : 0),
  );
  const bestScore = matches[0].score;
  const bestIndex = matches[0].index;
  const best = matches.find((match) => match.score === bestScore && match.index === bestIndex);
  return best ?? matches[0];
}

function stepForSite(scenario: SeedData, siteSlug: string): StepSeed | undefined {
  const eventsBySlug = new Map(scenario.events.map((event) => [event.slug, event]));
  return [...scenario.steps]
    .sort((left, right) => left.seq - right.seq)
    .find((step) => step.event_slug !== null && eventsBySlug.get(step.event_slug)?.site_slug === siteSlug);
}

function yearStepCommands(text: string, scenario: SeedData, existingSeqs: Set<number>): MapCommand[] {
  const commands: MapCommand[] = [];
  const yearPattern = /(^|\D)(\d{4})(?=年|\D|$)/g;
  for (const match of text.matchAll(yearPattern)) {
    const year = Number(match[2]);
    if (year < scenario.scenario.start_year || year > scenario.scenario.end_year) continue;
    const step = [...scenario.steps].sort((left, right) => left.seq - right.seq).find((candidate) => candidate.display_year === year);
    if (!step || existingSeqs.has(step.seq)) continue;
    existingSeqs.add(step.seq);
    commands.push({ name: "select_step", args: { seq: step.seq } });
  }
  return commands;
}

function rangesOverlap(leftStart: number, leftLength: number, rightStart: number, rightLength: number): boolean {
  return leftStart < rightStart + rightLength && rightStart < leftStart + leftLength;
}

interface PresetKeywordMatch {
  preset: string;
  keyword: string;
  index: number;
}

function presetKeywordMatches(text: string, region: Region | undefined): PresetKeywordMatch[] {
  if (!region) return [];
  const matches: PresetKeywordMatch[] = [];
  for (const preset of region.camera_presets) {
    for (const keyword of preset.keywords) {
      const index = text.indexOf(keyword);
      if (index >= 0) matches.push({ preset: preset.id, keyword, index });
    }
  }
  return matches.sort((left, right) => left.index - right.index || right.keyword.length - left.keyword.length);
}

interface RegionKeywordMatch {
  region: Region;
  keyword: string;
  index: number;
}

const REGION_KEYWORD_BLOCKLIST = ["時代", "幕府"] as const;

function regionKeywordMatches(text: string, regions: readonly Region[] | undefined): RegionKeywordMatch[] {
  if (!regions) return [];
  const matches: RegionKeywordMatch[] = [];
  for (const region of regions) {
    const keywords = [region.name.ja, ...(region.slug === "tokyo-bay" ? ["黒船"] : [])];
    for (const keyword of keywords) {
      let searchFrom = 0;
      while (searchFrom < text.length) {
        const index = text.indexOf(keyword, searchFrom);
        if (index < 0) break;
        const afterKeyword = text.slice(index + keyword.length);
        if (!REGION_KEYWORD_BLOCKLIST.some((blocked) => afterKeyword.startsWith(blocked))) {
          matches.push({ region, keyword, index });
        }
        searchFrom = index + keyword.length;
      }
    }
  }
  return matches.sort((left, right) => left.index - right.index || right.keyword.length - left.keyword.length);
}

interface TerrainModeMatch {
  keyword: string;
  mode: "2d" | "3d";
  index: number;
}

function terrainModeCommands(text: string): { commands: MapCommand[]; hasExplicit3d: boolean } {
  const lowered = text.toLowerCase();
  const entries: Array<{ keyword: string; mode: "2d" | "3d" }> = [
    { keyword: "3d", mode: "3d" },
    { keyword: "立体", mode: "3d" },
    { keyword: "2d", mode: "2d" },
    { keyword: "平面", mode: "2d" },
  ];
  const matches: TerrainModeMatch[] = [];
  for (const entry of entries) {
    let searchFrom = 0;
    while (searchFrom < lowered.length) {
      const index = lowered.indexOf(entry.keyword, searchFrom);
      if (index < 0) break;
      matches.push({ ...entry, index });
      searchFrom = index + entry.keyword.length;
    }
  }
  matches.sort((left, right) => left.index - right.index || right.keyword.length - left.keyword.length);
  const selected: TerrainModeMatch[] = [];
  let coveredEnd = -1;
  for (const match of matches) {
    if (match.index < coveredEnd) continue;
    selected.push(match);
    coveredEnd = match.index + match.keyword.length;
  }
  return {
    commands: selected.map((match) => ({ name: "set_terrain_mode", args: { mode: match.mode } })),
    hasExplicit3d: selected.some((match) => match.mode === "3d"),
  };
}


function roadComparisonRequested(text: string): boolean {
  return text.includes("道") && (text.includes("比較") || text.includes("比べ"));
}

function routeComparisonCandidates(
  region: Region | undefined,
  profiles: readonly TerrainProfileCommandTarget[] | undefined,
): Array<{ road_slug: string; terrain_profile_slug: string }> {
  if (!region || !profiles) return [];
  const seenRoadSlugs = new Set<string>();
  const candidates: Array<{ road_slug: string; terrain_profile_slug: string }> = [];
  for (const profile of profiles) {
    if (profile.region_slug !== region.slug || profile.mode !== "route" || typeof profile.road_slug !== "string") continue;
    if (seenRoadSlugs.has(profile.road_slug)) continue;
    seenRoadSlugs.add(profile.road_slug);
    candidates.push({ road_slug: profile.road_slug, terrain_profile_slug: profile.slug });
  }
  return candidates;
}

function elevationProfileCommand(
  text: string,
  region: Region | undefined,
  profiles: readonly TerrainProfileCommandTarget[] | undefined,
): MapCommand | null {
  if (!region || !profiles || !text.includes("断面")) return null;
  const candidates = profiles.filter((profile) => profile.region_slug === region.slug);
  if (candidates.length === 0) return null;

  let matched: TerrainProfileCommandTarget | null = null;
  let matchedIndex = Number.POSITIVE_INFINITY;
  let matchedKeywordLength = 0;
  for (const profile of candidates) {
    for (const keyword of profile.keywords) {
      const index = text.indexOf(keyword);
      if (index < 0) continue;
      if (index < matchedIndex || (index === matchedIndex && keyword.length > matchedKeywordLength)) {
        matched = profile;
        matchedIndex = index;
        matchedKeywordLength = keyword.length;
      }
    }
  }
  const genericProfileRequest = /^(?:標高|地形)?の?断面図?(?:を)?(?:見せて|表示して|出して|ください)?[。！!]?$/.test(text);
  const selected = matched ?? (genericProfileRequest ? candidates[0] : null);
  if (!selected) return null;
  return { name: "show_elevation_profile", args: { profile_id: selected.slug } };
}

export function parseTextToCommands(text: string, options: TextCommandParseOptions = {}): TextCommandParseResult {
  const normalized = text.trim();
  const commands: MapCommand[] = [];
  if (!normalized) {
    return { matched: false, commands, message: COMMAND_USAGE_MESSAGE };
  }

  if (roadComparisonRequested(normalized)) {
    const candidates = routeComparisonCandidates(options.region, options.terrainProfiles);
    if (candidates.length < 2) {
      return {
        matched: false,
        commands: [],
        message: "この地域では比較できる route 断面を持つ道が 2 件未満です。先に街道断面を登録してください。",
      };
    }
    return {
      matched: true,
      commands: [
        {
          name: "compare_historical_roads",
          args: { road_slugs: candidates.slice(0, 4).map((candidate) => candidate.road_slug) },
        },
      ],
    };
  }

  const terrainModes = terrainModeCommands(normalized);
  commands.push(...terrainModes.commands);
  const profileCommand = elevationProfileCommand(normalized, options.region, options.terrainProfiles);
  if (profileCommand) commands.push(profileCommand);
  const suppressTerrainLayerWords = normalized.includes("断面");

  const layerIds = LAYER_IDS.filter((layerId) => {
    const entry = LAYER_KEYWORDS.find((candidate) => candidate.layerId === layerId);
    return entry?.keywords.some((keyword) => {
      if (!normalized.includes(keyword)) return false;
      if (terrainModes.hasExplicit3d && keyword === "地形") return false;
      if (suppressTerrainLayerWords && (keyword === "地形" || keyword === "標高")) return false;
      return true;
    });
  });
  for (const roadLayerId of roadLayerCommandTargets(normalized, options.region)) {
    if (!layerIds.includes(roadLayerId)) layerIds.push(roadLayerId);
  }
  const layerStopped = layerStopRequested(normalized, layerIds) || roadLayerStopRequested(normalized, layerIds);
  const enabled = !NEGATIVE_PATTERN.test(normalized) && !layerStopped;

  if (layerIds.length > 0) {
    commands.push({ name: "set_layers", args: { layer_ids: layerIds, enabled } });
  }

  const selectedStepSeqs = new Set<number>();
  let siteMatch: SiteMatch | null = null;
  let stepForMatchedSite: StepSeed | undefined;
  if (options.scenario) {
    siteMatch = findSiteMatch(normalized, options.scenario);
    if (siteMatch) {
      stepForMatchedSite = stepForSite(options.scenario, siteMatch.site.slug);
    }
  }
  const siteRange = siteMatch ? { index: siteMatch.index, length: siteMatch.alias.length } : null;
  const overlapsSite = (index: number, length: number) =>
    siteRange !== null && rangesOverlap(index, length, siteRange.index, siteRange.length);

  const presetMatches = presetKeywordMatches(normalized, options.region).filter(
    (match) => !overlapsSite(match.index, match.keyword.length),
  );
  const emittedPresets = new Set<string>();

  const regionMatch = regionKeywordMatches(normalized, options.regions).find(
    (match) => !overlapsSite(match.index, match.keyword.length),
  );
  const matchingPreset = regionMatch
    ? presetMatches.find(
        (match) =>
          match.preset === regionMatch.region.slug ||
          rangesOverlap(match.index, match.keyword.length, regionMatch.index, regionMatch.keyword.length),
      )
    : undefined;
  if (regionMatch && (!options.region || regionMatch.region.slug !== options.region.slug)) {
    commands.push({ name: "select_region", args: { region_slug: regionMatch.region.slug } });
  } else if (regionMatch && !matchingPreset) {
    commands.push({ name: "select_region", args: { region_slug: regionMatch.region.slug } });
  }

  for (const entry of presetMatches) {
    if (emittedPresets.has(entry.preset)) continue;
    emittedPresets.add(entry.preset);
    commands.push({ name: "fly_to_preset", args: { preset: entry.preset } });
  }

  if (options.scenario) {
    if (siteMatch && stepForMatchedSite) {
      selectedStepSeqs.add(stepForMatchedSite.seq);
      commands.push({ name: "select_step", args: { seq: stepForMatchedSite.seq } });
    }
    commands.push(...yearStepCommands(normalized, options.scenario, selectedStepSeqs));
    if (siteMatch) {
      commands.push({ name: "focus_site", args: { site_slug: siteMatch.site.slug } });
    }
  }

  commands.push(...playbackCommands(normalized, layerStopped));

  if (commands.length === 0) {
    return { matched: false, commands, message: COMMAND_USAGE_MESSAGE };
  }
  return { matched: true, commands };
}
