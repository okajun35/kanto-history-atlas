"use client";

import { useEffect, useMemo, useState } from "react";

import { terrainProfileOutputSchema, type TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";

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

type LoadedProfilesState =
  | { key: string; status: "ready"; profiles: TerrainProfileOutput[] }
  | { key: string; status: "error"; errorMessage: string };

async function fetchTerrainProfile(profileSlug: string, signal: AbortSignal): Promise<TerrainProfileOutput> {
  const response = await fetch(`/data/terrain/profiles/${encodeURIComponent(profileSlug)}.json`, { signal });
  if (!response.ok) throw new Error(`断面データを取得できませんでした (${response.status})`);
  const json = (await response.json()) as unknown;
  const parsed = terrainProfileOutputSchema.safeParse(json);
  if (!parsed.success) throw new Error("断面データの形式が正しくありません");
  if (parsed.data.slug !== profileSlug) throw new Error("断面データの slug が一致しません");
  return parsed.data;
}

export function useElevationProfiles(profileSlugs: readonly string[]): ElevationProfilesState {
  const requestKey = profileSlugs.join("\n");
  const [loadedState, setLoadedState] = useState<LoadedProfilesState | null>(null);

  useEffect(() => {
    if (!requestKey) return;
    const slugs = requestKey.split("\n");
    const abortController = new AbortController();
    Promise.all(slugs.map((slug) => fetchTerrainProfile(slug, abortController.signal)))
      .then((profiles) => {
        if (!abortController.signal.aborted) {
          setLoadedState({ key: requestKey, status: "ready", profiles });
        }
      })
      .catch((error: unknown) => {
        if (abortController.signal.aborted) return;
        setLoadedState({
          key: requestKey,
          status: "error",
          errorMessage: error instanceof Error ? error.message : "断面データを読み込めませんでした",
        });
      });
    return () => abortController.abort();
  }, [requestKey]);

  if (!requestKey) return { profiles: [], loadState: "idle", errorMessage: null };
  if (loadedState?.key !== requestKey) return { profiles: [], loadState: "loading", errorMessage: null };
  if (loadedState.status === "error") return { profiles: [], loadState: "error", errorMessage: loadedState.errorMessage };
  return { profiles: loadedState.profiles, loadState: "ready", errorMessage: null };
}

export function useElevationProfile(profileSlug: string | null): ElevationProfileState {
  const profileSlugs = useMemo(() => (profileSlug ? [profileSlug] : []), [profileSlug]);
  const state = useElevationProfiles(profileSlugs);
  return { profile: state.profiles[0] ?? null, loadState: state.loadState, errorMessage: state.errorMessage };
}
