"use client";

import { useEffect, type RefObject } from "react";
import type { GeoJSONSource, Map as MapLibreMap, MapLayerMouseEvent } from "maplibre-gl";

import { buildProfileLinesFeatureCollection } from "@/lib/map/profileLines";
import type { TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";

interface UseProfileLinesMapSyncOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  profiles: readonly TerrainProfileOutput[];
  selectedProfileSlug: string | null;
  enabled: boolean;
  onSelectProfile(profileSlug: string): void;
}

export function useProfileLinesMapSync({
  mapRef,
  mapReady,
  profiles,
  selectedProfileSlug,
  enabled,
  onSelectProfile,
}: UseProfileLinesMapSyncOptions): void {
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    const source = map.getSource("profile-lines") as GeoJSONSource | undefined;
    source?.setData(enabled ? buildProfileLinesFeatureCollection(profiles, selectedProfileSlug) : { type: "FeatureCollection", features: [] });
  }, [enabled, mapReady, mapRef, profiles, selectedProfileSlug]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !map.getLayer("profile-lines-hit")) return;

    const handleProfileLineClick = (event: MapLayerMouseEvent) => {
      const slug = event.features?.[0]?.properties?.profile_slug;
      if (typeof slug === "string") onSelectProfile(slug);
    };
    const showPointer = () => {
      map.getCanvas().style.cursor = "pointer";
    };
    const hidePointer = () => {
      map.getCanvas().style.cursor = "";
    };

    map.on("click", "profile-lines-hit", handleProfileLineClick);
    map.on("mouseenter", "profile-lines-hit", showPointer);
    map.on("mouseleave", "profile-lines-hit", hidePointer);
    return () => {
      map.off("click", "profile-lines-hit", handleProfileLineClick);
      map.off("mouseenter", "profile-lines-hit", showPointer);
      map.off("mouseleave", "profile-lines-hit", hidePointer);
    };
  }, [mapReady, mapRef, onSelectProfile]);
}
