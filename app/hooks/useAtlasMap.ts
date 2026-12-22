"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { AttributionControl, Map as MapLibreMap, NavigationControl, setWorkerUrl } from "maplibre-gl";

import type { Region } from "@/lib/history/regions";
import { flyMapTo } from "@/lib/map/camera";
import { attributionsForLayers, createMapStyle } from "@/lib/map/layerCatalog";

interface UseAtlasMapOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  region: Region | null;
  reducedMotion: boolean;
  includeDemAttribution?: boolean;
  includeHistoricalRoadDatasetAttribution?: boolean;
}

function replaceAttributionControl(
  map: MapLibreMap,
  controlRef: { current: AttributionControl | null },
  region: Region,
  includeDemAttribution: boolean,
  includeHistoricalRoadDatasetAttribution: boolean,
): void {
  if (controlRef.current) map.removeControl(controlRef.current);
  const control = new AttributionControl({
    compact: false,
    customAttribution: attributionsForLayers(region.layer_ids, {
      includeDem: includeDemAttribution,
      includeHistoricalRoadDataset: includeHistoricalRoadDatasetAttribution,
    }),
  });
  map.addControl(control);
  controlRef.current = control;
}

export function useAtlasMap({
  containerRef,
  region,
  reducedMotion,
  includeDemAttribution = false,
  includeHistoricalRoadDatasetAttribution = false,
}: UseAtlasMapOptions) {
  const mapRef = useRef<MapLibreMap | null>(null);
  const attributionControlRef = useRef<AttributionControl | null>(null);
  const activeRegionSlugRef = useRef<string | null>(null);
  const reducedMotionRef = useRef(reducedMotion);
  const styleGenerationRef = useRef(0);
  const [styleGeneration, setStyleGeneration] = useState(0);
  const [loadedStyleGeneration, setLoadedStyleGeneration] = useState(-1);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !region || mapRef.current) return;

    // The bundler moves maplibre-gl.mjs, so point MapLibre at the worker copied to public/ (scripts/copy-maplibre-worker.mjs).
    setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
    const map = new MapLibreMap({
      container,
      style: createMapStyle(region.layer_ids),
      center: region.default_camera.center,
      zoom: region.default_camera.zoom,
      ...(region.default_camera.pitch === undefined ? {} : { pitch: region.default_camera.pitch }),
      ...(region.default_camera.bearing === undefined ? {} : { bearing: region.default_camera.bearing }),
      minZoom: region.min_zoom,
      maxBounds: region.max_bounds,
      maxPitch: 75,
      attributionControl: false,
    });
    mapRef.current = map;
    activeRegionSlugRef.current = region.slug;
    replaceAttributionControl(map, attributionControlRef, region, false, false);
    map.addControl(new NavigationControl({ visualizePitch: true }), "top-right");
    const markMapReady = () => setLoadedStyleGeneration(styleGenerationRef.current);
    map.once("style.load", markMapReady);
    map.once("load", markMapReady);
  }, [containerRef, region]);

  useEffect(() => {
    return () => {
      attributionControlRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !region || activeRegionSlugRef.current === region.slug) return;

    activeRegionSlugRef.current = region.slug;
    const generation = styleGenerationRef.current + 1;
    styleGenerationRef.current = generation;
    setStyleGeneration(generation);

    map.setMinZoom(region.min_zoom);
    map.setMaxBounds(region.max_bounds);
    // The attribution effect below replaces the control after this style switch.

    const markStyleReady = () => {
      setLoadedStyleGeneration(generation);
      map.off("style.load", markStyleReady);
    };
    map.on("style.load", markStyleReady);
    map.setStyle(createMapStyle(region.layer_ids));
    flyMapTo(map, region.default_camera, reducedMotionRef.current);

    return () => {
      map.off("style.load", markStyleReady);
    };
  }, [region]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !region) return;
    replaceAttributionControl(map, attributionControlRef, region, includeDemAttribution, includeHistoricalRoadDatasetAttribution);
  }, [includeDemAttribution, includeHistoricalRoadDatasetAttribution, region]);

  return {
    mapRef,
    mapReady: region !== null && styleGeneration === loadedStyleGeneration,
  };
}
