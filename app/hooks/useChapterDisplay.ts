"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";

import { chapterDisplaySettings, chapterLayerVisibility } from "@/lib/chapterDisplay";
import type { Region } from "@/lib/history/regions";
import { flyMapTo, type MapCamera } from "@/lib/map/camera";
import type { LayerVisibility } from "@/lib/map/layerState";
import type { TerrainMode } from "@/lib/mapCommands";
import type { ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import type { StepSeed } from "@/lib/seed/schema";

export interface ChapterDisplayController {
  applyChapterDisplay(step: StepSeed): void;
  requestCamera(camera: MapCamera, duration?: number): void;
}

interface UseChapterDisplayOptions {
  playback: ScenarioPlaybackState | null;
  region: Region | null;
  layers: LayerVisibility | null;
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  reducedMotion: boolean;
  onLayersChange(layers: LayerVisibility): void;
  setTerrainMode(mode: TerrainMode): void;
  showElevationProfile(profileSlug: string | null): void;
  showElevationComparison(profileSlugs: readonly string[]): void;
  showRadialSection(radialSlug: string | null): void;
}

export function useChapterDisplay({
  playback,
  region,
  layers,
  mapRef,
  mapReady,
  reducedMotion,
  onLayersChange,
  setTerrainMode,
  showElevationProfile,
  showElevationComparison,
  showRadialSection,
}: UseChapterDisplayOptions): ChapterDisplayController {
  const latestRef = useRef({ region, layers, mapReady, reducedMotion, onLayersChange, setTerrainMode, showElevationProfile, showElevationComparison, showRadialSection });
  const cameraRequestIdRef = useRef(0);
  const [cameraRequest, setCameraRequest] = useState<{ id: number; camera: MapCamera; duration: number } | null>(null);
  useEffect(() => {
    latestRef.current = { region, layers, mapReady, reducedMotion, onLayersChange, setTerrainMode, showElevationProfile, showElevationComparison, showRadialSection };
  });

  const requestCamera = useCallback((camera: MapCamera, duration = 1400) => {
    cameraRequestIdRef.current += 1;
    setCameraRequest({ id: cameraRequestIdRef.current, camera, duration });
  }, []);

  const applyChapterDisplay = useCallback(
    (step: StepSeed) => {
      const latest = latestRef.current;
      if (!latest.region) return;
      const settings = chapterDisplaySettings(step);
      requestCamera(settings.camera);
      if (latest.layers) {
        const nextLayers = chapterLayerVisibility(latest.layers, settings.layerIds);
        if (nextLayers) latest.onLayersChange(nextLayers);
      }
      if (settings.terrainMode) latest.setTerrainMode(settings.terrainMode);
      if (settings.radialSlug) {
        latest.showRadialSection(settings.radialSlug);
      } else if (settings.profileView === "compare" && settings.profileSlugs && settings.profileSlugs.length >= 2) {
        latest.showElevationComparison(settings.profileSlugs);
      } else if (settings.profileSlug) {
        latest.showElevationProfile(settings.profileSlug);
      } else if (settings.clearProfile) {
        latest.showElevationProfile(null);
      }
    },
    [requestCamera],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !cameraRequest) return;
    flyMapTo(map, cameraRequest.camera, latestRef.current.reducedMotion, cameraRequest.duration);
  }, [cameraRequest, mapReady, mapRef]);

  const currentStep = playback?.currentStep;
  const stepDisplayRevision = playback?.stepDisplayRevision;
  useEffect(() => {
    if (!currentStep || !mapReady) return;
    applyChapterDisplay(currentStep);
  }, [applyChapterDisplay, currentStep, mapReady, stepDisplayRevision]);

  return { applyChapterDisplay, requestCamera };
}
