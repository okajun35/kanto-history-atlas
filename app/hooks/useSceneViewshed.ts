"use client";

import { useEffect, type RefObject } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";

import { currentSceneBeat, type ChapterSceneState } from "@/lib/chapterScene";
import type { ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import {
  sceneViewshedJsonUrl,
  startSceneViewshedOverlay,
  type SceneViewshedMap,
} from "@/lib/sceneViewshed";

async function fetchViewshedJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

interface UseSceneViewshedOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  playback: ScenarioPlaybackState | null;
  sceneState: ChapterSceneState | null;
}

export function useSceneViewshed({ mapRef, mapReady, playback, sceneState }: UseSceneViewshedOptions): void {
  const currentStep = playback?.currentStep ?? null;
  const beat = currentStep && sceneState ? currentSceneBeat(currentStep, sceneState) : null;
  const viewshedSlug = beat?.viewshed?.slug ?? null;

  useEffect(() => {
    const map = mapRef.current as unknown as SceneViewshedMap | null;
    if (!mapReady || !map || viewshedSlug === null) return;

    const session = startSceneViewshedOverlay(map, viewshedSlug, fetchViewshedJson, () => {
      console.warn(`viewshed を読み込めなかったため重ねませんでした: ${sceneViewshedJsonUrl(viewshedSlug)}`);
    });

    return () => session.cancel();
  }, [mapReady, mapRef, viewshedSlug]);
}
