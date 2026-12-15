"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import type { FeatureCollection } from "geojson";
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";

import {
  buildComparisonCursorFeatureCollection,
  buildComparisonLineFeatureCollection,
  findNearestComparisonSample,
} from "@/lib/terrain/profileMapUtils";
import type { TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";
import { assignRoadComparisonSeries } from "@/lib/terrain/roadComparison";
import type { ProfileHighlightState } from "./useProfileMapSync";

interface UseComparisonMapSyncOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  profiles: readonly TerrainProfileOutput[];
  highlight: ProfileHighlightState | null;
  onMapHighlight(profileSlug: string, sampleIndex: number | null): void;
}

const COMPARISON_LINE_SOURCE_ID = "road-comparison-lines";
const COMPARISON_CURSOR_SOURCE_ID = "road-comparison-cursor";

function emptyFeatureCollection(): FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function addLineLayerIfMissing(map: MapLibreMap, id: string, certainty: string, dasharray?: number[]): void {
  if (map.getLayer(id)) return;
  map.addLayer({
    id,
    type: "line",
    source: COMPARISON_LINE_SOURCE_ID,
    filter: ["all", ["==", ["get", "role"], "line"], ["==", ["get", "certainty"], certainty]],
    paint: {
      "line-color": ["get", "color"],
      "line-width": 2.8,
      "line-opacity": 0.95,
      ...(dasharray ? { "line-dasharray": dasharray } : {}),
    },
  });
}

function ensureComparisonLayers(map: MapLibreMap): void {
  if (!map.getSource(COMPARISON_LINE_SOURCE_ID)) {
    map.addSource(COMPARISON_LINE_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }
  if (!map.getLayer("road-comparison-line-casing")) {
    map.addLayer({
      id: "road-comparison-line-casing",
      type: "line",
      source: COMPARISON_LINE_SOURCE_ID,
      filter: ["==", ["get", "role"], "line"],
      paint: {
        "line-color": "#fffefa",
        "line-width": 6,
        "line-opacity": 0.9,
      },
    });
  }
  addLineLayerIfMissing(map, "road-comparison-line-confirmed", "confirmed");
  addLineLayerIfMissing(map, "road-comparison-line-estimated", "estimated", [2.2, 1.2]);
  addLineLayerIfMissing(map, "road-comparison-line-disputed", "disputed", [0.45, 1.1]);
  if (!map.getLayer("road-comparison-endpoint-markers")) {
    map.addLayer({
      id: "road-comparison-endpoint-markers",
      type: "symbol",
      source: COMPARISON_LINE_SOURCE_ID,
      filter: ["==", ["get", "role"], "endpoint"],
      layout: {
        "text-field": ["get", "marker"],
        "text-font": ["NotoSansCJKjp-Regular"],
        "text-size": 15,
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": ["get", "color"],
        "text-halo-color": "#fffefa",
        "text-halo-width": 2,
      },
    });
  }

  if (!map.getSource(COMPARISON_CURSOR_SOURCE_ID)) {
    map.addSource(COMPARISON_CURSOR_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }
  if (!map.getLayer("road-comparison-cursor-circle")) {
    map.addLayer({
      id: "road-comparison-cursor-circle",
      type: "circle",
      source: COMPARISON_CURSOR_SOURCE_ID,
      paint: {
        "circle-radius": 9,
        "circle-color": "#fffefa",
        "circle-opacity": 0.9,
        "circle-stroke-color": ["get", "color"],
        "circle-stroke-width": 2.5,
      },
    });
  }
  if (!map.getLayer("road-comparison-cursor-marker")) {
    map.addLayer({
      id: "road-comparison-cursor-marker",
      type: "symbol",
      source: COMPARISON_CURSOR_SOURCE_ID,
      layout: {
        "text-field": ["get", "marker"],
        "text-font": ["NotoSansCJKjp-Regular"],
        "text-size": 15,
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": ["get", "color"],
      },
    });
  }
}

export function useComparisonMapSync({
  mapRef,
  mapReady,
  profiles,
  highlight,
  onMapHighlight,
}: UseComparisonMapSyncOptions): void {
  const series = useMemo(() => assignRoadComparisonSeries(profiles), [profiles]);
  const lastMapKeyRef = useRef<string | null>(null);
  const activeKey = profiles.map((profile) => profile.slug).join("\n");

  useEffect(() => {
    lastMapKeyRef.current = null;
  }, [activeKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    if (profiles.length === 0) {
      const lineSource = map.getSource(COMPARISON_LINE_SOURCE_ID) as GeoJSONSource | undefined;
      lineSource?.setData(emptyFeatureCollection());
      const cursorSource = map.getSource(COMPARISON_CURSOR_SOURCE_ID) as GeoJSONSource | undefined;
      cursorSource?.setData(emptyFeatureCollection());
      return;
    }
    ensureComparisonLayers(map);
    const source = map.getSource(COMPARISON_LINE_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(buildComparisonLineFeatureCollection(series));
  }, [mapReady, mapRef, profiles.length, series]);

  const highlightedEntry = series.find((entry) => entry.slug === highlight?.profileSlug) ?? null;
  const highlightedProfile = profiles.find((profile) => profile.slug === highlight?.profileSlug) ?? null;
  const highlightedSample =
    highlightedProfile && highlight ? (highlightedProfile.samples[highlight.sampleIndex] ?? null) : null;
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || profiles.length === 0) return;
    ensureComparisonLayers(map);
    const source = map.getSource(COMPARISON_CURSOR_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(buildComparisonCursorFeatureCollection(highlightedEntry, highlightedSample));
  }, [highlightedEntry, highlightedSample, mapReady, mapRef, profiles.length]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || profiles.length === 0) return;

    const publish = (sample: { profileSlug: string; sampleIndex: number } | null) => {
      const key = sample ? `${sample.profileSlug}:${sample.sampleIndex}` : null;
      if (lastMapKeyRef.current === key) return;
      lastMapKeyRef.current = key;
      if (sample) onMapHighlight(sample.profileSlug, sample.sampleIndex);
      else onMapHighlight("", null);
    };
    const handleMouseMove = (event: MapMouseEvent) => {
      publish(
        findNearestComparisonSample(
          profiles.map((profile) => ({ profileSlug: profile.slug, samples: profile.samples })),
          event.point,
          (lonLat) => map.project(lonLat),
          20,
        ),
      );
    };
    const handleMouseLeave = () => publish(null);

    map.on("mousemove", handleMouseMove);
    map.getCanvas().addEventListener("mouseleave", handleMouseLeave);
    return () => {
      map.off("mousemove", handleMouseMove);
      map.getCanvas().removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [mapReady, mapRef, onMapHighlight, profiles]);
}
