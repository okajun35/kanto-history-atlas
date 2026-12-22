import type { MapCamera } from "./map/camera";
import { LAYER_IDS, type LayerId } from "./map/layerCatalog";
import type { LayerVisibility } from "./map/layerState";
import type { TerrainMode } from "./mapCommands";
import type { StepSeed } from "./seed/schema";

export interface ChapterDisplaySettings {
  camera: MapCamera;
  layerIds: readonly LayerId[] | undefined;
  terrainMode: TerrainMode | undefined;
  profileSlug: string | undefined;
  profileSlugs: readonly string[] | undefined;
  profileView: "single" | "compare";
  radialSlug: string | undefined;
  clearProfile: boolean;
}

export function chapterDisplaySettings(step: StepSeed): ChapterDisplaySettings {
  return {
    camera: step.scene?.beats[0]?.camera ?? step.camera,
    layerIds: step.layer_ids,
    terrainMode: step.terrain_mode,
    profileSlug: step.profile_slugs?.[0],
    profileSlugs: step.profile_slugs,
    profileView: step.profile_view ?? "single",
    radialSlug: step.radial_slug,
    clearProfile: step.profile_slugs !== undefined && step.profile_slugs.length === 0,
  };
}

export function chapterLayerVisibility(
  current: LayerVisibility,
  chapterLayerIds: readonly LayerId[] | undefined,
): LayerVisibility | null {
  if (!chapterLayerIds) return null;
  const chapterLayers = new Set(chapterLayerIds);
  const next = Object.fromEntries(LAYER_IDS.map((layerId) => [layerId, chapterLayers.has(layerId)])) as LayerVisibility;
  if (!chapterLayers.has("profile-lines")) next["profile-lines"] = current["profile-lines"];
  return LAYER_IDS.some((layerId) => current[layerId] !== next[layerId]) ? next : null;
}

export function stepToDisplayOnPlay(steps: readonly StepSeed[], currentStep: StepSeed, canNext: boolean): StepSeed {
  return !canNext && steps.length > 1 ? steps[0] : currentStep;
}

export function isUserInitiatedMapMovement(event: { originalEvent?: unknown }): boolean {
  return event.originalEvent !== undefined && event.originalEvent !== null;
}

export function shouldPauseForFreeExploration(playing: boolean, userInitiated: boolean): boolean {
  return playing && userInitiated;
}
