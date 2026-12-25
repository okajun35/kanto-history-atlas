"use client";

import { useEffect, useMemo, useState } from "react";

import { sharedTerrainProfileCache } from "@/lib/terrainProfileCache";
import type { TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";

export type ElevationProfileLoadState = "idle" | "loading" | "ready" | "error";

interface ElevationProfileState {
  profile: TerrainProfileOutput | null;
  loadState: ElevationProfileLoadState;
  errorMessage: string | null;
}

export interface ElevationProfilesState {
  profiles: TerrainProfileOutput[];
  loadState: ElevationProfileLoadState;
  errorMessage: string | null;
}

interface UseElevationProfilesOptions {
  includePartial?: boolean;
}

export function useElevationProfiles(
  profileSlugs: readonly string[],
  { includePartial = false }: UseElevationProfilesOptions = {},
): ElevationProfilesState {
  const requestKey = profileSlugs.join("\n");
  const [, setCacheVersion] = useState(0);

  useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;
    const notify = () => {
      if (!cancelled) setCacheVersion((version) => version + 1);
    };
    for (const profileSlug of requestKey.split("\n")) {
      void sharedTerrainProfileCache.load(profileSlug).then(notify, notify);
    }
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  if (!requestKey) return { profiles: [], loadState: "idle", errorMessage: null };
  const slugs = requestKey.split("\n");
  const entries = slugs.map((profileSlug) => sharedTerrainProfileCache.getEntry(profileSlug));
  const readyProfiles = entries.flatMap((entry) => (entry?.status === "ready" ? [entry.profile] : []));
  const errorEntry = entries.find((entry) => entry?.status === "error");
  if (errorEntry?.status === "error") {
    return {
      profiles: includePartial ? readyProfiles : [],
      loadState: "error",
      errorMessage: errorEntry.errorMessage,
    };
  }
  if (entries.every((entry) => entry?.status === "ready")) {
    return { profiles: readyProfiles, loadState: "ready", errorMessage: null };
  }
  return { profiles: includePartial ? readyProfiles : [], loadState: "loading", errorMessage: null };
}

export function useElevationProfile(profileSlug: string | null): ElevationProfileState {
  const profileSlugs = useMemo(() => (profileSlug ? [profileSlug] : []), [profileSlug]);
  const state = useElevationProfiles(profileSlugs);
  return { profile: state.profiles[0] ?? null, loadState: state.loadState, errorMessage: state.errorMessage };
}
