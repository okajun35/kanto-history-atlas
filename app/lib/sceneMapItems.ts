import type { Feature, FeatureCollection, LineString, Point, Polygon } from "geojson";

import type { SceneBeatMapItems, SceneMapMovement, SceneMapSide, SceneMapUnit, SceneMapUnitState } from "./seed/schema";

export const SCENE_MAP_SIDE_LABELS: Record<SceneMapSide, string> = {
  attacker: "攻め手",
  defender: "守り手",
};

export const SCENE_MAP_UNIT_STATE_LABELS: Record<SceneMapUnitState, string> = {
  advancing: "進む",
  fighting: "戦う",
  holding: "守る",
  defeated: "敗れる",
  retreated: "退く",
};

export const SCENE_MAP_UNIT_STATE_SYMBOLS: Record<SceneMapUnitState, string> = {
  advancing: "▶",
  fighting: "⚔",
  holding: "■",
  defeated: "×",
  retreated: "↩",
};

export interface SceneMovementFeatureProperties {
  side: SceneMapSide;
  label: string;
  display_label: string;
}

export interface SceneMovementArrowFeatureProperties extends SceneMovementFeatureProperties {
  bearing: number;
}

export type SceneMovementLineFeatureCollection = FeatureCollection<LineString, SceneMovementFeatureProperties>;
export type SceneMovementArrowFeatureCollection = FeatureCollection<Polygon, SceneMovementArrowFeatureProperties>;
export type SceneMovementLabelFeatureCollection = FeatureCollection<Point, SceneMovementFeatureProperties>;

type Coordinate = [number, number];

const METERS_PER_LON_DEGREE_AT_EQUATOR = 111_320;
const METERS_PER_LAT_DEGREE = 110_540;
const ARROW_LENGTH_M = 170;
const ARROW_WIDTH_M = 105;

function clampProgress(progress: number): number {
  return Math.min(1, Math.max(0, progress));
}

function copyCoordinate(coordinate: readonly number[]): Coordinate {
  return [coordinate[0], coordinate[1]];
}

function planarDistanceMeters(left: readonly number[], right: readonly number[]): number {
  const meanLatitudeRad = (((left[1] + right[1]) / 2) * Math.PI) / 180;
  const dxM = (right[0] - left[0]) * Math.cos(meanLatitudeRad) * METERS_PER_LON_DEGREE_AT_EQUATOR;
  const dyM = (right[1] - left[1]) * METERS_PER_LAT_DEGREE;
  return Math.hypot(dxM, dyM);
}

function interpolateCoordinate(left: readonly number[], right: readonly number[], ratio: number): Coordinate {
  return [left[0] + (right[0] - left[0]) * ratio, left[1] + (right[1] - left[1]) * ratio];
}

export function trimLineCoordinates(coordinates: readonly Coordinate[], progress: number): Coordinate[] {
  if (coordinates.length === 0) return [];
  const clamped = clampProgress(progress);
  if (clamped <= 0) return [copyCoordinate(coordinates[0])];
  if (clamped >= 1) return coordinates.map(copyCoordinate);

  const segmentLengths: number[] = [];
  let totalLength = 0;
  for (let index = 1; index < coordinates.length; index += 1) {
    const length = planarDistanceMeters(coordinates[index - 1], coordinates[index]);
    segmentLengths.push(length);
    totalLength += length;
  }
  if (totalLength === 0) return [copyCoordinate(coordinates[0])];

  const targetLength = totalLength * clamped;
  const result: Coordinate[] = [copyCoordinate(coordinates[0])];
  let coveredLength = 0;
  for (let index = 1; index < coordinates.length; index += 1) {
    const segmentLength = segmentLengths[index - 1];
    if (segmentLength === 0) continue;
    if (coveredLength + segmentLength >= targetLength) {
      result.push(interpolateCoordinate(coordinates[index - 1], coordinates[index], (targetLength - coveredLength) / segmentLength));
      return result;
    }
    result.push(copyCoordinate(coordinates[index]));
    coveredLength += segmentLength;
  }
  return coordinates.map(copyCoordinate);
}

export function movementEndBearing(coordinates: readonly Coordinate[]): number {
  for (let index = coordinates.length - 1; index > 0; index -= 1) {
    const start = coordinates[index - 1];
    const end = coordinates[index];
    if (start[0] === end[0] && start[1] === end[1]) continue;
    const meanLatitudeRad = (((start[1] + end[1]) / 2) * Math.PI) / 180;
    const dxM = (end[0] - start[0]) * Math.cos(meanLatitudeRad) * METERS_PER_LON_DEGREE_AT_EQUATOR;
    const dyM = (end[1] - start[1]) * METERS_PER_LAT_DEGREE;
    return (Math.atan2(dxM, dyM) * 180) / Math.PI < 0
      ? ((Math.atan2(dxM, dyM) * 180) / Math.PI) + 360
      : (Math.atan2(dxM, dyM) * 180) / Math.PI;
  }
  return 0;
}

export function formatMovementLabel(movement: Pick<SceneMapMovement, "side" | "label">): string {
  return `${SCENE_MAP_SIDE_LABELS[movement.side]} ${movement.label}`;
}

function movementFeatureProperties(movement: SceneMapMovement): SceneMovementFeatureProperties {
  return {
    side: movement.side,
    label: movement.label,
    display_label: formatMovementLabel(movement),
  };
}

export function buildMovementLineFeatureCollection(
  movements: readonly SceneMapMovement[],
  progress = 1,
): SceneMovementLineFeatureCollection {
  const features: Array<Feature<LineString, SceneMovementFeatureProperties>> = movements.flatMap((movement) => {
    const coordinates = trimLineCoordinates(movement.coordinates, progress);
    if (coordinates.length < 2) return [];
    return [
      {
        type: "Feature" as const,
        geometry: { type: "LineString" as const, coordinates },
        properties: movementFeatureProperties(movement),
      },
    ];
  });
  return { type: "FeatureCollection", features };
}

function coordinateAtMeterOffset(origin: readonly number[], eastM: number, northM: number): Coordinate {
  const latitudeRad = (origin[1] * Math.PI) / 180;
  return [
    origin[0] + eastM / (Math.cos(latitudeRad) * METERS_PER_LON_DEGREE_AT_EQUATOR),
    origin[1] + northM / METERS_PER_LAT_DEGREE,
  ];
}

export function buildMovementArrowheadPolygon(coordinates: readonly Coordinate[], bearing = movementEndBearing(coordinates)): Coordinate[] {
  const tip = copyCoordinate(coordinates[coordinates.length - 1]);
  const bearingRad = (bearing * Math.PI) / 180;
  const forwardEast = Math.sin(bearingRad);
  const forwardNorth = Math.cos(bearingRad);
  const perpendicularEast = forwardNorth;
  const perpendicularNorth = -forwardEast;
  const baseEast = -forwardEast * ARROW_LENGTH_M;
  const baseNorth = -forwardNorth * ARROW_LENGTH_M;
  const halfWidth = ARROW_WIDTH_M / 2;
  const left = coordinateAtMeterOffset(tip, baseEast + perpendicularEast * halfWidth, baseNorth + perpendicularNorth * halfWidth);
  const right = coordinateAtMeterOffset(tip, baseEast - perpendicularEast * halfWidth, baseNorth - perpendicularNorth * halfWidth);
  return [tip, left, right, tip];
}

export function buildMovementArrowFeatureCollection(
  movements: readonly SceneMapMovement[],
  progress = 1,
): SceneMovementArrowFeatureCollection {
  const features: Array<Feature<Polygon, SceneMovementArrowFeatureProperties>> = movements.flatMap((movement) => {
    const coordinates = trimLineCoordinates(movement.coordinates, progress);
    if (coordinates.length < 2) return [];
    const bearing = movementEndBearing(coordinates);
    return [
      {
        type: "Feature" as const,
        geometry: { type: "Polygon" as const, coordinates: [buildMovementArrowheadPolygon(coordinates, bearing)] },
        properties: { ...movementFeatureProperties(movement), bearing },
      },
    ];
  });
  return { type: "FeatureCollection", features };
}

export function buildMovementLabelFeatureCollection(
  movements: readonly SceneMapMovement[],
  progress = 1,
): SceneMovementLabelFeatureCollection {
  if (progress <= 0) return { type: "FeatureCollection", features: [] };
  const features: Array<Feature<Point, SceneMovementFeatureProperties>> = movements.flatMap((movement) => {
    const labelPoint = trimLineCoordinates(movement.coordinates, Math.min(0.3, progress)).at(-1);
    if (!labelPoint) return [];
    return [
      {
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: labelPoint },
        properties: movementFeatureProperties(movement),
      },
    ];
  });
  return { type: "FeatureCollection", features };
}

export interface UnitBadgeParts {
  sideLabel: string;
  name: string;
  strength?: string;
  stateLabel: string;
  stateSymbol: string;
}

export function unitBadgeParts(unit: Pick<SceneMapUnit, "side" | "name" | "strength" | "state">): UnitBadgeParts {
  return {
    sideLabel: SCENE_MAP_SIDE_LABELS[unit.side],
    name: unit.name,
    ...(unit.strength === undefined ? {} : { strength: unit.strength }),
    stateLabel: SCENE_MAP_UNIT_STATE_LABELS[unit.state],
    stateSymbol: SCENE_MAP_UNIT_STATE_SYMBOLS[unit.state],
  };
}

export function formatUnitBadgeText(unit: Pick<SceneMapUnit, "side" | "name" | "strength" | "state">): string {
  const parts = unitBadgeParts(unit);
  return [parts.stateSymbol, parts.sideLabel, parts.name, parts.strength, parts.stateLabel].filter((part) => part !== undefined).join(" ");
}

function formatUnitA11yText(unit: Pick<SceneMapUnit, "side" | "name" | "strength" | "state">): string {
  const parts = unitBadgeParts(unit);
  return [parts.sideLabel, parts.name, parts.strength, parts.stateLabel].filter((part) => part !== undefined).join(" ");
}

export function buildSceneMapItemsA11yText(mapItems: SceneBeatMapItems | null | undefined): string | null {
  if (!mapItems) return null;
  const sections: string[] = [];
  const movements = (mapItems.movements ?? []).map((movement) => formatMovementLabel(movement));
  if (movements.length > 0) sections.push(`この図の進路: ${movements.join("、")}。`);
  const units = (mapItems.units ?? []).map((unit) => formatUnitA11yText(unit));
  if (units.length > 0) sections.push(`この図の部隊: ${units.join("、")}。`);
  const battles = (mapItems.battles ?? []).map((battle) => battle.label ?? `座標 [${battle.coordinates.join(", ")}] の戦闘`);
  if (battles.length > 0) sections.push(`この図の戦闘: ${battles.join("、")}。`);
  return sections.length > 0 ? sections.join("") : null;
}
