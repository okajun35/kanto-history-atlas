"use client";

import { useEffect, type RefObject } from "react";
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent, MapMovementEvent } from "maplibre-gl";
import type { FilterSpecification } from "@maplibre/maplibre-gl-style-spec";

import { isUserInitiatedMapMovement, shouldPauseForFreeExploration } from "@/lib/chapterDisplay";
import { currentSceneBeat, currentSceneHighlights, type ChapterSceneState } from "@/lib/chapterScene";
import type { Region } from "@/lib/history/regions";
import { MAP_LAYER_IDS } from "@/lib/map/layerCatalog";
import type { LayerVisibility } from "@/lib/map/layerState";
import { buildRoadsFeatureCollection, roadsForDisplay } from "@/lib/roadGeojson";
import { buildHighlightedSitesFeatureCollection, buildSitesFeatureCollection } from "@/lib/scenarioGeojson";
import type { ScenarioPlaybackState, ScenarioPlayer } from "@/lib/scenarioPlayer";
import type { SeedData } from "@/lib/seed/schema";

interface UseScenarioMapSyncOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  region: Region | null;
  layers: LayerVisibility | null;
  scenario: SeedData | null;
  playback: ScenarioPlaybackState | null;
  playerRef: RefObject<ScenarioPlayer | null>;
  sceneState?: ChapterSceneState | null;
  selectedRoadSlug?: string | null;
  onSelectRoad?(roadSlug: string): void;
  onSelectSceneGuess?(siteSlug: string): void;
}

export function useScenarioMapSync({
  mapRef,
  mapReady,
  region,
  layers,
  scenario,
  playback,
  playerRef,
  sceneState = null,
  selectedRoadSlug = null,
  onSelectRoad,
  onSelectSceneGuess,
}: UseScenarioMapSyncOptions): void {
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !region || !layers) return;
    for (const layerId of region.layer_ids) {
      for (const mapLayerId of MAP_LAYER_IDS[layerId]) {
        if (map.getLayer(mapLayerId)) {
          map.setLayoutProperty(mapLayerId, "visibility", layers[layerId] ? "visible" : "none");
        }
      }
    }
  }, [layers, mapReady, mapRef, region]);

  const currentStep = playback?.currentStep ?? null;
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const source = map.getSource("sites") as GeoJSONSource | undefined;
    const highlightedSites = currentStep && sceneState ? currentSceneHighlights(currentStep, sceneState) : (currentStep?.highlighted_sites ?? []);
    const highlightedSlugs = new Set(highlightedSites.map((highlight) => highlight.site_slug));
    source?.setData(buildSitesFeatureCollection(scenario?.sites ?? [], highlightedSlugs));
  }, [currentStep, mapReady, mapRef, scenario, sceneState]);
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const source = map.getSource("historical-roads") as GeoJSONSource | undefined;
    source?.setData(buildRoadsFeatureCollection(roadsForDisplay(scenario?.roads ?? [], currentStep)));
  }, [currentStep, mapReady, mapRef, scenario]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const source = map.getSource("chapter-site-highlights") as GeoJSONSource | undefined;
    const highlightedSites = currentStep && sceneState ? currentSceneHighlights(currentStep, sceneState) : (currentStep?.highlighted_sites ?? []);
    source?.setData(buildHighlightedSitesFeatureCollection(scenario?.sites ?? [], highlightedSites));
  }, [currentStep, mapReady, mapRef, scenario, sceneState]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !map.getLayer("historical-roads-hit") || !onSelectRoad) return;

    const handleRoadClick = (event: MapLayerMouseEvent) => {
      const slug = event.features?.[0]?.properties?.road_slug;
      if (typeof slug !== "string") return;
      const player = playerRef.current;
      if (player?.getState().playing) player.pause();
      onSelectRoad(slug);
    };
    const showPointer = () => {
      map.getCanvas().style.cursor = "pointer";
    };
    const hidePointer = () => {
      map.getCanvas().style.cursor = "";
    };

    map.on("click", "historical-roads-hit", handleRoadClick);
    map.on("mouseenter", "historical-roads-hit", showPointer);
    map.on("mouseleave", "historical-roads-hit", hidePointer);
    return () => {
      map.off("click", "historical-roads-hit", handleRoadClick);
      map.off("mouseenter", "historical-roads-hit", showPointer);
      map.off("mouseleave", "historical-roads-hit", hidePointer);
    };
  }, [mapReady, mapRef, onSelectRoad, playerRef]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !map.getLayer("sites-hit")) return;

    const handleSiteClick = (event: MapLayerMouseEvent) => {
      const slug = event.features?.[0]?.properties?.slug;
      if (typeof slug !== "string") return;
      const beat = currentStep && sceneState ? currentSceneBeat(currentStep, sceneState) : null;
      if (beat?.guess?.candidate_site_slugs.includes(slug)) onSelectSceneGuess?.(slug);
      playerRef.current?.selectSite(slug);
    };
    const showPointer = () => {
      map.getCanvas().style.cursor = "pointer";
    };
    const hidePointer = () => {
      map.getCanvas().style.cursor = "";
    };

    map.on("click", "sites-hit", handleSiteClick);
    map.on("mouseenter", "sites-hit", showPointer);
    map.on("mouseleave", "sites-hit", hidePointer);
    return () => {
      map.off("click", "sites-hit", handleSiteClick);
      map.off("mouseenter", "sites-hit", showPointer);
      map.off("mouseleave", "sites-hit", hidePointer);
    };
  }, [currentStep, mapReady, mapRef, onSelectSceneGuess, playerRef, sceneState]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;

    const pauseForUserMovement = (event: MapMovementEvent) => {
      const player = playerRef.current;
      if (!player) return;
      if (shouldPauseForFreeExploration(player.getState().playing, isUserInitiatedMapMovement(event))) {
        player.pause();
      }
    };
    map.on("movestart", pauseForUserMovement);
    map.on("zoomstart", pauseForUserMovement);
    map.on("rotatestart", pauseForUserMovement);
    map.on("pitchstart", pauseForUserMovement);
    return () => {
      map.off("movestart", pauseForUserMovement);
      map.off("zoomstart", pauseForUserMovement);
      map.off("rotatestart", pauseForUserMovement);
      map.off("pitchstart", pauseForUserMovement);
    };
  }, [mapReady, mapRef, playerRef]);

  const selectedSiteSlug = playback?.selectedSiteSlug ?? null;
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !map.getLayer("sites-selected")) return;
    const filter = ["==", ["get", "slug"], selectedSiteSlug ?? ""] as unknown as FilterSpecification;
    map.setFilter("sites-selected", filter);
  }, [mapReady, mapRef, selectedSiteSlug]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !map.getLayer("historical-roads-selected")) return;
    const filter = ["==", ["get", "road_slug"], selectedRoadSlug ?? ""] as unknown as FilterSpecification;
    map.setFilter("historical-roads-selected", filter);
  }, [mapReady, mapRef, selectedRoadSlug]);

}
