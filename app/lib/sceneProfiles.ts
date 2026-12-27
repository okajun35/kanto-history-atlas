import { buildProfileChartGeometry, type ProfileChartGeometry, type ProfileChartSample } from "./terrain/profileChart";
import { unitBadgeParts } from "./sceneMapItems";
import type { SceneBeat, SceneBeatProfile, SceneProfileBattle, SceneProfileRange, SceneProfileUnit, StepScene } from "./seed/schema";

export interface SceneProfileElevationProfile {
  slug: string;
  samples: readonly ProfileChartSample[];
  statistics: {
    total_length_m: number;
  };
}

export function collectSceneProfileSlugs(scene: Pick<StepScene, "beats"> | null | undefined): string[] {
  const slugs: string[] = [];
  const seen = new Set<string>();
  for (const beat of scene?.beats ?? []) {
    for (const profile of beat.profiles ?? []) {
      if (seen.has(profile.profile_slug)) continue;
      seen.add(profile.profile_slug);
      slugs.push(profile.profile_slug);
    }
  }
  return slugs;
}

export function sceneSingleProfileMapEnabled({
  sceneActive,
  focus,
}: {
  sceneActive: boolean;
  focus: SceneBeat["focus"] | undefined;
}): boolean {
  return !(sceneActive && focus === "map");
}

export function sceneMapProfileLineSlugs({
  sceneActive,
  focus,
  beatProfileSlugs,
  stepProfileSlugs,
  profileRevealOpen,
}: {
  sceneActive: boolean;
  focus: SceneBeat["focus"] | undefined;
  beatProfileSlugs: readonly string[];
  stepProfileSlugs: readonly string[];
  profileRevealOpen: boolean;
}): readonly string[] | null {
  if (!sceneActive) return null;
  if (focus === "map") return profileRevealOpen ? beatProfileSlugs : [];
  return beatProfileSlugs.length > 0 ? beatProfileSlugs : stepProfileSlugs;
}

type ElevationSample = Pick<ProfileChartSample, "d_m" | "elev_m">;

function nearestValidSample(samples: readonly ElevationSample[], distanceM: number): ElevationSample & { elev_m: number } {
  let nearest: (ElevationSample & { elev_m: number }) | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const sample of samples) {
    if (sample.elev_m === null) continue;
    const distance = Math.abs(sample.d_m - distanceM);
    if (
      nearest === null ||
      distance < nearestDistance ||
      (distance === nearestDistance && sample.d_m < nearest.d_m)
    ) {
      nearest = sample as ElevationSample & { elev_m: number };
      nearestDistance = distance;
    }
  }
  if (nearest === null) throw new Error("no valid elevation sample");
  return nearest;
}

export function interpolateElevationAtDistance(samples: readonly ElevationSample[], distanceM: number): number | null {
  if (!Number.isFinite(distanceM) || samples.length === 0 || samples.every((sample) => sample.elev_m === null)) return null;
  const sorted = [...samples].sort((left, right) => left.d_m - right.d_m);
  const exact = sorted.find((sample) => sample.d_m === distanceM);
  if (exact?.elev_m !== null && exact?.elev_m !== undefined) return exact.elev_m;
  if (exact) return nearestValidSample(sorted, distanceM).elev_m;

  let lowerIndex = -1;
  let upperIndex = -1;
  for (let index = 0; index < sorted.length; index += 1) {
    if (sorted[index].d_m < distanceM) lowerIndex = index;
    if (sorted[index].d_m > distanceM) {
      upperIndex = index;
      break;
    }
  }

  if (lowerIndex >= 0 && upperIndex >= 0) {
    const lower = sorted[lowerIndex];
    const upper = sorted[upperIndex];
    if (lower.elev_m !== null && upper.elev_m !== null) {
      const ratio = (distanceM - lower.d_m) / (upper.d_m - lower.d_m);
      return lower.elev_m + (upper.elev_m - lower.elev_m) * ratio;
    }
    if (lower.elev_m !== null) return lower.elev_m;
    if (upper.elev_m !== null) return upper.elev_m;
  }
  return nearestValidSample(sorted, distanceM).elev_m;
}

export function sharedSceneProfileElevationDomain(
  profiles: readonly { samples: readonly ElevationSample[] }[],
): [number, number] {
  const elevations = profiles.flatMap((profile) =>
    profile.samples.map((sample) => sample.elev_m).filter((value): value is number => value !== null),
  );
  if (elevations.length === 0) return [0, 10];
  const maxElevation = Math.max(...elevations);
  const padding = Math.max(3, maxElevation * 0.08);
  return [0, Math.max(1, Math.ceil(maxElevation + padding))];
}

export function sceneProfileElevationTicks(domain: readonly [number, number]): number[] {
  const max = Math.ceil(domain[1]);
  const middle = Math.round(max / 2);
  return [...new Set([0, middle, max])];
}

export type SceneCaptionTab = "description" | "profiles";

export function effectiveSceneCaptionTab(selectedTab: SceneCaptionTab, hasProfiles: boolean): SceneCaptionTab {
  return hasProfiles ? selectedTab : "description";
}

export function sceneCaptionTabAfterArrowKey(currentTab: SceneCaptionTab, key: string): SceneCaptionTab {
  if (key === "Home") return "description";
  if (key === "End") return "profiles";
  if (key === "ArrowLeft" || key === "ArrowRight") return currentTab === "description" ? "profiles" : "description";
  return currentTab;
}

export function formatSceneProfileDistance(distanceM: number): string {
  if (distanceM >= 1000) {
    const km = (distanceM / 1000).toFixed(1).replace(/\.0$/, "");
    return `約${km} km`;
  }
  return `約${Math.round(distanceM)} m`;
}

export function formatSceneProfileDistanceTick(distanceM: number): string {
  if (distanceM === 0) return "0";
  if (distanceM >= 1000) {
    const km = (distanceM / 1000).toFixed(1).replace(/\.0$/, "");
    return `${km} km`;
  }
  return `${Math.round(distanceM)} m`;
}

export interface SceneProfileDistanceTick {
  distanceM: number;
  label: string;
}

function sceneProfileDistanceTickStep(totalLengthM: number): number {
  const roughStep = totalLengthM / 5;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const stepMultiplier = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return stepMultiplier * magnitude;
}

export function sceneProfileDistanceTicks(totalLengthM: number): SceneProfileDistanceTick[] {
  if (!Number.isFinite(totalLengthM) || totalLengthM <= 0) return [];
  const step = sceneProfileDistanceTickStep(totalLengthM);
  const distances: number[] = [];
  for (let distanceM = 0; distanceM <= totalLengthM + 1e-9; distanceM += step) {
    distances.push(Math.round(distanceM * 1000) / 1000);
  }
  if ((distances.at(-1) ?? 0) < totalLengthM - 1e-9) distances.push(totalLengthM);
  return distances.map((distanceM) => ({ distanceM, label: formatSceneProfileDistanceTick(distanceM) }));
}

export function formatSceneProfileElevation(elevationM: number | null): string {
  return elevationM === null ? "標高不明" : `約${Math.round(elevationM)} m`;
}

function joinPresent(parts: readonly (string | undefined)[]): string {
  return parts.filter((part): part is string => part !== undefined).join(" ");
}

export function buildSceneProfileUnitA11yText(unit: SceneProfileUnit, elevationM: number | null): string {
  const parts = unitBadgeParts(unit);
  return joinPresent([parts.sideLabel, parts.name, parts.strength, parts.stateLabel, formatSceneProfileElevation(elevationM)]);
}

export function buildSceneProfileBattleA11yText(battle: SceneProfileBattle, elevationM: number | null): string {
  return joinPresent(["戦闘", battle.label ?? `d_m ${battle.d_m}`, formatSceneProfileElevation(elevationM)]);
}

export function buildSceneProfileA11yText(
  beatProfile: SceneBeatProfile,
  profile: Pick<SceneProfileElevationProfile, "samples">,
): string | null {
  const entries: string[] = [];
  for (const unit of beatProfile.units ?? []) {
    entries.push(buildSceneProfileUnitA11yText(unit, interpolateElevationAtDistance(profile.samples, unit.d_m)));
  }
  for (const battle of beatProfile.battles ?? []) {
    entries.push(buildSceneProfileBattleA11yText(battle, interpolateElevationAtDistance(profile.samples, battle.d_m)));
  }
  for (const range of beatProfile.ranges ?? []) {
    entries.push(`範囲 ${range.label}`);
  }
  return entries.length > 0 ? `${beatProfile.title}: ${entries.join("、")}` : null;
}

function visualLength(text: string): number {
  return [...text].reduce((length, character) => length + (character.charCodeAt(0) < 128 ? 0.55 : 1), 0);
}

export function estimateSceneProfileUnitLabelWidth(unit: SceneProfileUnit, fontScale = 1): number {
  const longest = Math.max(...[unit.name, unit.strength ?? "", "約000 m"].map(visualLength));
  return Math.ceil(Math.min(210 * fontScale, Math.max(64 * fontScale, longest * 9 * fontScale + 18 * fontScale)));
}

export function sceneProfileUnitLabelHeight(unit: SceneProfileUnit, fontScale = 1): number {
  return Math.ceil((unit.strength === undefined ? 32 : 43) * fontScale);
}

export function sceneProfileUnitTextOffsets(unit: SceneProfileUnit, fontScale = 1): {
  name: number;
  strength: number;
  elevation: number;
} {
  return {
    name: 12 * fontScale,
    strength: 23 * fontScale,
    elevation: (unit.strength === undefined ? 23 : 34) * fontScale,
  };
}

export interface SceneProfileUnitLabelLayoutInput {
  key: string;
  x: number;
  terrainY: number;
  width: number;
  height: number;
}

export interface SceneProfileUnitLabelLayout extends SceneProfileUnitLabelLayoutInput {
  lane: number;
  centerX: number;
  centerY: number;
  offsetY: number;
}

export interface SceneProfileUnitLabelLayoutBounds {
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  gap?: number;
}

function clamp(value: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.min(max, Math.max(min, value));
}

export function layoutSceneProfileUnitLabels(
  inputs: readonly SceneProfileUnitLabelLayoutInput[],
  bounds: SceneProfileUnitLabelLayoutBounds,
): SceneProfileUnitLabelLayout[] {
  const gap = bounds.gap ?? 6;
  const laneEndX: number[] = [];
  const positioned: Array<{ layout: SceneProfileUnitLabelLayout; inputIndex: number }> = [];
  const sorted = inputs
    .map((input, inputIndex) => ({ input, inputIndex }))
    .sort((left, right) => left.input.x - right.input.x || left.inputIndex - right.inputIndex);

  const minCenterY = (input: SceneProfileUnitLabelLayoutInput) => bounds.plotTop + input.height / 2 + 1;
  const maxCenterY = (input: SceneProfileUnitLabelLayoutInput) => bounds.plotBottom - input.height / 2 - 1;
  const horizontalOverlap = (left: SceneProfileUnitLabelLayout, right: SceneProfileUnitLabelLayout) =>
    Math.abs(left.centerX - right.centerX) < (left.width + right.width) / 2 + 2;
  const verticalOverlap = (centerY: number, input: SceneProfileUnitLabelLayoutInput, other: SceneProfileUnitLabelLayout) =>
    Math.max(0, (input.height + other.height) / 2 + gap - Math.abs(centerY - other.centerY));

  for (const { input, inputIndex } of sorted) {
    const startX = input.x - input.width / 2;
    let lane = laneEndX.findIndex((endX) => startX > endX + gap);
    if (lane === -1) {
      lane = laneEndX.length;
      laneEndX.push(input.x + input.width / 2);
    } else {
      laneEndX[lane] = input.x + input.width / 2;
    }

    const centerX = clamp(input.x, bounds.plotLeft + input.width / 2, bounds.plotRight - input.width / 2);
    const layoutBase = { ...input, lane, centerX };
    const preferBelow = input.terrainY < (bounds.plotTop + bounds.plotBottom) / 2;
    const preferredDirection = preferBelow ? 1 : -1;
    const offsets = [30, 62, 94, 126];
    const directionalCandidates = (direction: number) =>
      offsets.map((offset) => clamp(input.terrainY + direction * offset, minCenterY(input), maxCenterY(input)));
    const candidates = [...directionalCandidates(preferredDirection), ...directionalCandidates(-preferredDirection)].filter(
      (centerY, index, values) => values.indexOf(centerY) === index,
    );

    let centerY = candidates[0];
    let leastOverlap = Number.POSITIVE_INFINITY;
    for (const candidateY of candidates) {
      const overlap = positioned.reduce(
        (sum, entry) =>
          horizontalOverlap({ ...layoutBase, centerY: candidateY, offsetY: 0 }, entry.layout)
            ? sum + verticalOverlap(candidateY, input, entry.layout)
            : sum,
        0,
      );
      if (overlap <= 0) {
        centerY = candidateY;
        leastOverlap = 0;
        break;
      }
      if (overlap < leastOverlap) {
        leastOverlap = overlap;
        centerY = candidateY;
      }
    }

    positioned.push({
      inputIndex,
      layout: { ...input, lane, centerX, centerY, offsetY: centerY - input.terrainY },
    });
  }

  return positioned.sort((left, right) => left.inputIndex - right.inputIndex).map((entry) => entry.layout);
}

export interface SceneProfileBattleLabelLayoutInput {
  x: number;
  y: number;
  label: string;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  chartHeight: number;
  fontScale?: number;
  unitLabels: readonly {
    labelCenterX: number;
    labelCenterY: number;
    labelWidth: number;
    labelHeight: number;
  }[];
}

export interface SceneProfileBattleLabelLayout {
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}

export function layoutSceneProfileBattleLabel(input: SceneProfileBattleLabelLayoutInput): SceneProfileBattleLabelLayout {
  const fontScale = input.fontScale ?? 1;
  const anchor = input.x < input.plotLeft + 55 ? "start" : input.x > input.plotRight - 55 ? "end" : "middle";
  const x = anchor === "start" ? input.x + 7 * fontScale : anchor === "end" ? input.x - 7 * fontScale : input.x;
  const labelWidth = Math.max(24 * fontScale, [...input.label].length * 9 * fontScale + 8 * fontScale);
  const textLeft = anchor === "start" ? x : anchor === "end" ? x - labelWidth : x - labelWidth / 2;
  const textRight = textLeft + labelWidth;
  const middleY = (input.plotTop + input.plotBottom) / 2;
  const preferredOffset = input.y < middleY ? 24 * fontScale : -14 * fontScale;
  const candidates = [
    input.y + preferredOffset,
    input.y - preferredOffset,
    input.y + (preferredOffset > 0 ? 38 * fontScale : -38 * fontScale),
    input.plotBottom + 15 * fontScale,
  ]
    .map((y) => clamp(y, input.plotTop + 9 * fontScale, input.chartHeight - 9 * fontScale))
    .filter((y, index, values) => values.indexOf(y) === index);

  const overlapsUnit = (y: number) => {
    const textTop = y - 9 * fontScale;
    const textBottom = y + 3 * fontScale;
    return input.unitLabels.some((unit) => {
      const unitLeft = unit.labelCenterX - unit.labelWidth / 2 - 2 * fontScale;
      const unitRight = unit.labelCenterX + unit.labelWidth / 2 + 2 * fontScale;
      const unitTop = unit.labelCenterY - unit.labelHeight / 2 - 2 * fontScale;
      const unitBottom = unit.labelCenterY + unit.labelHeight / 2 + 2 * fontScale;
      return textLeft < unitRight && textRight > unitLeft && textTop < unitBottom && textBottom > unitTop;
    });
  };

  return { x, y: candidates.find((y) => !overlapsUnit(y)) ?? candidates[candidates.length - 1], anchor };
}

export interface SceneProfileUnitMarker {
  key: string;
  unit: SceneProfileUnit;
  elevationM: number | null;
  x: number;
  y: number;
  labelWidth: number;
  labelHeight: number;
  labelCenterX: number;
  labelCenterY: number;
  lane: number;
  stateSymbol: string;
}

export interface SceneProfileBattleMarker {
  key: string;
  battle: SceneProfileBattle;
  elevationM: number | null;
  x: number;
  y: number;
}

export interface SceneProfileRangeBand {
  key: string;
  range: SceneProfileRange;
  x1: number;
  x2: number;
}

export interface SceneProfileChartModel {
  definition: SceneBeatProfile;
  chart: ProfileChartGeometry;
  totalLengthM: number;
  fontScale: number;
  units: SceneProfileUnitMarker[];
  battles: SceneProfileBattleMarker[];
  ranges: SceneProfileRangeBand[];
}

export function buildSceneProfileChartModel(
  definition: SceneBeatProfile,
  profile: SceneProfileElevationProfile,
  yDomain: readonly [number, number],
  width: number,
  height: number,
  options: { fontScale?: number } = {},
): SceneProfileChartModel {
  const fontScale = options.fontScale ?? 1;
  const chart = buildProfileChartGeometry(profile.samples, width, height, yDomain);
  const terrainY = (elevationM: number | null) => (elevationM === null ? chart.plotBottom : chart.yForElevation(elevationM));

  const unitInputs = (definition.units ?? []).map((unit, index) => {
    const elevationM = interpolateElevationAtDistance(profile.samples, unit.d_m);
    const x = chart.xForDistance(unit.d_m);
    return {
      key: `unit-${index}`,
      unit,
      elevationM,
      x,
      terrainY: terrainY(elevationM),
      width: estimateSceneProfileUnitLabelWidth(unit, fontScale),
      height: sceneProfileUnitLabelHeight(unit, fontScale),
    };
  });
  const labelLayouts = new Map(
    layoutSceneProfileUnitLabels(unitInputs, {
      plotLeft: chart.plotLeft,
      plotRight: chart.plotRight,
      plotTop: chart.plotTop,
      plotBottom: chart.plotBottom,
      gap: 6 * fontScale,
    }).map((layout) => [layout.key, layout]),
  );
  const units = unitInputs.map((input) => {
    const layout = labelLayouts.get(input.key);
    return {
      key: input.key,
      unit: input.unit,
      elevationM: input.elevationM,
      x: input.x,
      y: input.terrainY,
      labelWidth: input.width,
      labelHeight: input.height,
      labelCenterX: layout?.centerX ?? input.x,
      labelCenterY: layout?.centerY ?? input.terrainY,
      lane: layout?.lane ?? 0,
      stateSymbol: unitBadgeParts(input.unit).stateSymbol,
    };
  });

  const battles = (definition.battles ?? []).map((battle, index) => {
    const elevationM = interpolateElevationAtDistance(profile.samples, battle.d_m);
    return {
      key: `battle-${index}`,
      battle,
      elevationM,
      x: chart.xForDistance(battle.d_m),
      y: terrainY(elevationM),
    };
  });

  const ranges = (definition.ranges ?? []).map((range, index) => ({
    key: `range-${index}`,
    range,
    x1: Math.max(chart.plotLeft, chart.xForDistance(range.start_d_m)),
    x2: Math.min(chart.plotRight, chart.xForDistance(range.end_d_m)),
  }));

  return {
    definition,
    chart,
    totalLengthM: profile.statistics.total_length_m,
    fontScale,
    units,
    battles,
    ranges,
  };
}

export function moveSceneProfileZoomIndex(currentIndex: number, direction: -1 | 1, totalCount: number): number {
  if (totalCount <= 0) return 0;
  return Math.min(totalCount - 1, Math.max(0, currentIndex + direction));
}

export function shouldCloseSceneOnEscape({
  key,
  defaultPrevented,
  zoomDialogOpen,
}: {
  key: string;
  defaultPrevented: boolean;
  zoomDialogOpen: boolean;
}): boolean {
  return key === "Escape" && !defaultPrevented && !zoomDialogOpen;
}

export function sceneBeatShowsAssumptionNote(beat: Pick<SceneBeat, "map_items" | "profiles">): boolean {
  return Boolean(beat.map_items || (beat.profiles ?? []).some((profile) => (profile.units ?? []).length > 0));
}

export function sceneBeatShowsStrengthNote(beat: Pick<SceneBeat, "map_items" | "profiles">): boolean {
  return (
    (beat.map_items?.units ?? []).some((unit) => unit.strength !== undefined) ||
    (beat.profiles ?? []).some((profile) => (profile.units ?? []).some((unit) => unit.strength !== undefined))
  );
}
