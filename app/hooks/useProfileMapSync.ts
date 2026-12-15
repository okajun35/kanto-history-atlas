"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { FeatureCollection } from "geojson";
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from "maplibre-gl";

import {
  buildProfileCursorFeatureCollection,
  buildProfileLineFeatureCollection,
  findNearestProfileSampleIndex,
} from "@/lib/terrain/profileMapUtils";
import type { TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";

export interface ProfileHighlightState {
  profileSlug: string;
  sampleIndex: number;
  source: "chart" | "map";
}

interface UseProfileMapSyncOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  profile: TerrainProfileOutput | null;
  highlight: ProfileHighlightState | null;
  enabled?: boolean;
  onMapHighlight(profileSlug: string, sampleIndex: number | null): void;
}

const PROFILE_LINE_SOURCE_ID = "terrain-profile-line";
const PROFILE_CURSOR_SOURCE_ID = "terrain-profile-cursor";
function emptyFeatureCollection(): FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function ensureProfileLayers(map: MapLibreMap): void {
  if (!map.getSource(PROFILE_LINE_SOURCE_ID)) {
    map.addSource(PROFILE_LINE_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }
  if (!map.getLayer("terrain-profile-line-casing")) {
    map.addLayer({
      id: "terrain-profile-line-casing",
      type: "line",
      source: PROFILE_LINE_SOURCE_ID,
      filter: ["==", ["get", "role"], "line"],
      paint: {
        "line-color": "#fffefa",
        "line-width": 6,
        "line-opacity": 0.95,
      },
    });
  }
  if (!map.getLayer("terrain-profile-line")) {
    map.addLayer({
      id: "terrain-profile-line",
      type: "line",
      source: PROFILE_LINE_SOURCE_ID,
      filter: ["==", ["get", "role"], "line"],
      paint: {
        "line-color": "#4d3c77",
        "line-width": 2.8,
        "line-opacity": 0.95,
      },
    });
  }
  if (!map.getLayer("terrain-profile-endpoint-circles")) {
    map.addLayer({
      id: "terrain-profile-endpoint-circles",
      type: "circle",
      source: PROFILE_LINE_SOURCE_ID,
      filter: ["==", ["get", "role"], "endpoint"],
      paint: {
        "circle-radius": 7,
        "circle-color": "#fffefa",
        "circle-stroke-color": "#4d3c77",
        "circle-stroke-width": 2.5,
      },
    });
  }
  if (!map.getLayer("terrain-profile-endpoint-labels")) {
    map.addLayer({
      id: "terrain-profile-endpoint-labels",
      type: "symbol",
      source: PROFILE_LINE_SOURCE_ID,
      filter: ["==", ["get", "role"], "endpoint"],
      layout: {
        "text-field": ["get", "label"],
        "text-font": ["NotoSansCJKjp-Regular"],
        "text-size": 12,
        "text-offset": [0, -1.1],
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": "#2d214d",
        "text-halo-color": "#fffefa",
        "text-halo-width": 1.5,
      },
    });
  }

  if (!map.getSource(PROFILE_CURSOR_SOURCE_ID)) {
    map.addSource(PROFILE_CURSOR_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }
  if (!map.getLayer("terrain-profile-cursor-outer")) {
    map.addLayer({
      id: "terrain-profile-cursor-outer",
      type: "circle",
      source: PROFILE_CURSOR_SOURCE_ID,
      paint: {
        "circle-radius": 9,
        "circle-color": "#fffefa",
        "circle-opacity": 0.92,
        "circle-stroke-color": "#2d214d",
        "circle-stroke-width": 2.5,
      },
    });
  }
  if (!map.getLayer("terrain-profile-cursor-inner")) {
    map.addLayer({
      id: "terrain-profile-cursor-inner",
      type: "circle",
      source: PROFILE_CURSOR_SOURCE_ID,
      paint: {
        "circle-radius": 3.5,
        "circle-color": "#2d214d",
      },
    });
  }
}

export function useProfileMapSync({
  mapRef,
  mapReady,
  profile,
  highlight,
  enabled = true,
  onMapHighlight,
}: UseProfileMapSyncOptions): void {
  const lastMapIndexRef = useRef<number | null>(null);

  useEffect(() => {
    lastMapIndexRef.current = null;
  }, [profile?.slug]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    if (!profile || !enabled) {
      const lineSource = map.getSource(PROFILE_LINE_SOURCE_ID) as GeoJSONSource | undefined;
      lineSource?.setData(emptyFeatureCollection());
      const cursorSource = map.getSource(PROFILE_CURSOR_SOURCE_ID) as GeoJSONSource | undefined;
      cursorSource?.setData(emptyFeatureCollection());
      return;
    }
    ensureProfileLayers(map);
    const source = map.getSource(PROFILE_LINE_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(buildProfileLineFeatureCollection(profile));
  }, [enabled, mapReady, mapRef, profile]);

  const highlightedSample =
    profile && highlight?.profileSlug === profile.slug ? (profile.samples[highlight.sampleIndex] ?? null) : null;
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !profile || !enabled) return;
    ensureProfileLayers(map);
    const source = map.getSource(PROFILE_CURSOR_SOURCE_ID) as GeoJSONSource | undefined;
    source?.setData(buildProfileCursorFeatureCollection(highlightedSample));
  }, [enabled, highlightedSample, mapReady, mapRef, profile]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !profile || !enabled) return;

    const publish = (sampleIndex: number | null) => {
      if (lastMapIndexRef.current === sampleIndex) return;
      lastMapIndexRef.current = sampleIndex;
      onMapHighlight(profile.slug, sampleIndex);
    };
    const handleMouseMove = (event: MapMouseEvent) => {
      const sampleIndex = findNearestProfileSampleIndex(
        profile.samples,
        event.point,
        (lonLat) => map.project(lonLat),
        20,
      );
      publish(sampleIndex);
    };
    const handleMouseLeave = () => publish(null);

    map.on("mousemove", handleMouseMove);
    map.getCanvas().addEventListener("mouseleave", handleMouseLeave);
    return () => {
      map.off("mousemove", handleMouseMove);
      map.getCanvas().removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [enabled, mapReady, mapRef, onMapHighlight, profile]);
}
