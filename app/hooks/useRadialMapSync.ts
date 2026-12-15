"use client";

import { useEffect, type RefObject } from "react";
import type { FeatureCollection } from "geojson";
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent } from "maplibre-gl";

import { buildRadialMapFeatureCollection } from "@/lib/terrain/radialMapData";
import type { RadialSectionOutput } from "@/lib/terrain/radialOutputSchema";

const RADIAL_SOURCE_ID = "radial-section-rays";

function emptyFeatureCollection(): FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function addLayerBeforeSites(map: MapLibreMap, layer: Parameters<MapLibreMap["addLayer"]>[0]): void {
  map.addLayer(layer, map.getLayer("sites-hit") ? "sites-hit" : undefined);
}

function ensureRadialLayers(map: MapLibreMap): void {
  if (!map.getSource(RADIAL_SOURCE_ID)) {
    map.addSource(RADIAL_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }
  if (!map.getLayer("radial-rays-hit")) {
    addLayerBeforeSites(map, {
      id: "radial-rays-hit",
      type: "line",
      source: RADIAL_SOURCE_ID,
      filter: ["==", ["get", "kind"], "ray"],
      paint: {
        "line-color": "#000000",
        "line-width": 18,
        "line-opacity": 0.01,
      },
    });
  }
  if (!map.getLayer("radial-rays")) {
    addLayerBeforeSites(map, {
      id: "radial-rays",
      type: "line",
      source: RADIAL_SOURCE_ID,
      filter: ["==", ["get", "kind"], "ray"],
      paint: {
        "line-color": "#6d3f91",
        "line-width": 1,
        "line-opacity": 0.28,
      },
    });
  }
  if (!map.getLayer("radial-ray-selected")) {
    addLayerBeforeSites(map, {
      id: "radial-ray-selected",
      type: "line",
      source: RADIAL_SOURCE_ID,
      filter: ["all", ["==", ["get", "kind"], "ray"], ["==", ["get", "selected"], true]],
      paint: {
        "line-color": "#c47f22",
        "line-width": 3.5,
        "line-opacity": 0.78,
      },
    });
  }
  if (!map.getLayer("radial-marker-lines")) {
    addLayerBeforeSites(map, {
      id: "radial-marker-lines",
      type: "line",
      source: RADIAL_SOURCE_ID,
      filter: ["==", ["get", "kind"], "marker"],
      paint: {
        "line-color": "#8a4b1f",
        "line-width": 1.4,
        "line-opacity": 0.72,
        "line-dasharray": [1.8, 1.5],
      },
    });
  }
  if (!map.getLayer("radial-center")) {
    addLayerBeforeSites(map, {
      id: "radial-center",
      type: "circle",
      source: RADIAL_SOURCE_ID,
      filter: ["==", ["get", "kind"], "center"],
      paint: {
        "circle-radius": 6,
        "circle-color": "#fffefa",
        "circle-stroke-color": "#6d3f91",
        "circle-stroke-width": 2.2,
      },
    });
  }
  if (!map.getLayer("radial-center-label")) {
    addLayerBeforeSites(map, {
      id: "radial-center-label",
      type: "symbol",
      source: RADIAL_SOURCE_ID,
      filter: ["==", ["get", "kind"], "center"],
      layout: {
        "text-field": ["get", "label"],
        "text-font": ["NotoSansCJKjp-Regular"],
        "text-size": 11,
        "text-offset": [0, 1.1],
        "text-anchor": "top",
        "text-max-width": 10,
      },
      paint: {
        "text-color": "#3f285c",
        "text-halo-color": "#fffefa",
        "text-halo-width": 1.5,
      },
    });
  }
}

interface UseRadialMapSyncOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  radial: RadialSectionOutput | null;
  selectedAzimuthDeg: number | null;
  enabled: boolean;
  onSelectAzimuth(azimuthDeg: number): void;
}

export function useRadialMapSync({
  mapRef,
  mapReady,
  radial,
  selectedAzimuthDeg,
  enabled,
  onSelectAzimuth,
}: UseRadialMapSyncOptions): void {
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    if (!radial || !enabled) {
      const source = map.getSource(RADIAL_SOURCE_ID) as GeoJSONSource | undefined;
      source?.setData(emptyFeatureCollection());
      return;
    }
    ensureRadialLayers(map);
    const source = map.getSource(RADIAL_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(buildRadialMapFeatureCollection(radial, selectedAzimuthDeg));
  }, [enabled, mapReady, mapRef, radial, selectedAzimuthDeg]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !radial || !enabled || !map.getLayer("radial-rays-hit")) return;
    const handleRayClick = (event: MapLayerMouseEvent) => {
      const azimuth = event.features?.[0]?.properties?.azimuth_deg;
      if (typeof azimuth === "number") onSelectAzimuth(azimuth);
    };
    const showPointer = () => {
      map.getCanvas().style.cursor = "pointer";
    };
    const hidePointer = () => {
      map.getCanvas().style.cursor = "";
    };
    map.on("click", "radial-rays-hit", handleRayClick);
    map.on("mouseenter", "radial-rays-hit", showPointer);
    map.on("mouseleave", "radial-rays-hit", hidePointer);
    return () => {
      map.off("click", "radial-rays-hit", handleRayClick);
      map.off("mouseenter", "radial-rays-hit", showPointer);
      map.off("mouseleave", "radial-rays-hit", hidePointer);
    };
  }, [enabled, mapReady, mapRef, onSelectAzimuth, radial]);
}
