"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { ErrorEvent, Map as MapLibreMap, MapSourceDataEvent } from "maplibre-gl";

import type { Region } from "@/lib/history/regions";
import type { LayerVisibility } from "@/lib/map/layerState";
import type { TerrainMode } from "@/lib/mapCommands";
import { gsiDem10bDataset } from "@/lib/terrain/terrainData";
import { registerGsiDemProtocols } from "@/lib/terrain/gsiDemProtocol";
import {
  createElevationTintLayer,
  createGsiRasterDemSource,
  TERRAIN_DEM_SOURCE_ID,
  TINT_DEM_SOURCE_ID,
} from "@/lib/terrain/maplibreDem";

interface UseTerrainMapSyncOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  region: Region | null;
  layers: LayerVisibility | null;
  terrainMode: TerrainMode;
  exaggeration: number;
  reducedMotion: boolean;
  onDemFailure(): void;
}

function removeLayerAndSource(map: MapLibreMap, layerId: string, sourceId: string): void {
  if (map.getLayer(layerId)) map.removeLayer(layerId);
  if (map.getSource(sourceId)) map.removeSource(sourceId);
}

export function useTerrainMapSync({
  mapRef,
  mapReady,
  region,
  layers,
  terrainMode,
  exaggeration,
  reducedMotion,
  onDemFailure,
}: UseTerrainMapSyncOptions): void {
  const consecutiveDemErrorsRef = useRef(0);
  const failureNotifiedRef = useRef(false);
  const reducedMotionRef = useRef(reducedMotion);
  const appliedTerrainContextRef = useRef<{ regionSlug: string; mode: TerrainMode } | null>(null);
  const tintEnabled = Boolean(region?.layer_ids.includes("elevation-tint") && layers?.["elevation-tint"]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    registerGsiDemProtocols(gsiDem10bDataset.tile_urls.png);
  }, []);

  useEffect(() => {
    consecutiveDemErrorsRef.current = 0;
    failureNotifiedRef.current = false;
  }, [terrainMode, tintEnabled, region?.slug]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const sourceIds = new Set([TERRAIN_DEM_SOURCE_ID, TINT_DEM_SOURCE_ID]);
    const handleError = (event: ErrorEvent & { sourceId?: string }) => {
      if (!event.sourceId || !sourceIds.has(event.sourceId) || failureNotifiedRef.current) return;
      consecutiveDemErrorsRef.current += 1;
      if (consecutiveDemErrorsRef.current >= 3) {
        failureNotifiedRef.current = true;
        onDemFailure();
      }
    };
    const handleSourceData = (event: MapSourceDataEvent & { sourceId?: string; isSourceLoaded?: boolean }) => {
      if (event.sourceId && sourceIds.has(event.sourceId) && event.isSourceLoaded) {
        consecutiveDemErrorsRef.current = 0;
      }
    };
    map.on("error", handleError);
    map.on("sourcedata", handleSourceData);
    return () => {
      map.off("error", handleError);
      map.off("sourcedata", handleSourceData);
    };
  }, [mapRef, onDemFailure]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !region) return;
    if (!region.layer_ids.includes("elevation-tint")) return;

    if (tintEnabled && region.elevation_ramp) {
      if (!map.getSource(TINT_DEM_SOURCE_ID)) {
        map.addSource(TINT_DEM_SOURCE_ID, createGsiRasterDemSource("relief"));
      }
      if (!map.getLayer("elevation-tint")) {
        map.addLayer(createElevationTintLayer(region), map.getLayer("hillshade") ? "hillshade" : undefined);
      } else {
        map.setLayoutProperty("elevation-tint", "visibility", "visible");
      }
    } else {
      removeLayerAndSource(map, "elevation-tint", TINT_DEM_SOURCE_ID);
    }
  }, [layers, mapReady, mapRef, region, tintEnabled]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !region) return;

    const appliedContext = appliedTerrainContextRef.current;
    const modeChanged = appliedContext?.mode !== terrainMode || appliedContext.regionSlug !== region.slug;
    if (terrainMode === "3d") {
      if (!map.getSource(TERRAIN_DEM_SOURCE_ID)) {
        map.addSource(TERRAIN_DEM_SOURCE_ID, createGsiRasterDemSource("terrain"));
      }
      map.setTerrain({ source: TERRAIN_DEM_SOURCE_ID, exaggeration });
      if (modeChanged) map.easeTo({ pitch: 60, duration: reducedMotionRef.current ? 0 : 700 });
    } else {
      if (map.getTerrain()) map.setTerrain(null);
      if (modeChanged) map.easeTo({ pitch: 0, bearing: 0, duration: reducedMotionRef.current ? 0 : 500 });
    }
    appliedTerrainContextRef.current = { regionSlug: region.slug, mode: terrainMode };
    // exaggeration is applied by the separate effect below so changing it does not reset the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, mapRef, region, terrainMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || terrainMode !== "3d" || !map.getSource(TERRAIN_DEM_SOURCE_ID)) return;
    map.setTerrain({ source: TERRAIN_DEM_SOURCE_ID, exaggeration });
  }, [exaggeration, mapReady, mapRef, terrainMode]);
}
