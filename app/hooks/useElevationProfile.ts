"use client";

import { useEffect, useState } from "react";

import { terrainProfileOutputSchema, type TerrainProfileOutput } from "@/lib/terrain/profileOutputSchema";

export type ElevationProfileLoadState = "idle" | "loading" | "ready" | "error";

interface ElevationProfileState {
  profile: TerrainProfileOutput | null;
  loadState: ElevationProfileLoadState;
  errorMessage: string | null;
}

type LoadedProfileState =
  | { slug: string; status: "ready"; profile: TerrainProfileOutput }
  | { slug: string; status: "error"; errorMessage: string };

export function useElevationProfile(profileSlug: string | null): ElevationProfileState {
  const [loadedState, setLoadedState] = useState<LoadedProfileState | null>(null);

  useEffect(() => {
    if (!profileSlug) return;
    const abortController = new AbortController();
    fetch(`/data/terrain/profiles/${encodeURIComponent(profileSlug)}.json`, { signal: abortController.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`断面データを取得できませんでした (${response.status})`);
        return response.json() as unknown;
      })
      .then((json) => {
        const parsed = terrainProfileOutputSchema.safeParse(json);
        if (!parsed.success) throw new Error("断面データの形式が正しくありません");
        if (parsed.data.slug !== profileSlug) throw new Error("断面データの slug が一致しません");
        if (!abortController.signal.aborted) {
          setLoadedState({ slug: profileSlug, status: "ready", profile: parsed.data });
        }
      })
      .catch((error: unknown) => {
        if (abortController.signal.aborted) return;
        setLoadedState({
          slug: profileSlug,
          status: "error",
          errorMessage: error instanceof Error ? error.message : "断面データを読み込めませんでした",
        });
      });
    return () => abortController.abort();
  }, [profileSlug]);

  if (!profileSlug) return { profile: null, loadState: "idle", errorMessage: null };
  if (loadedState?.slug !== profileSlug) return { profile: null, loadState: "loading", errorMessage: null };
  if (loadedState.status === "error") return { profile: null, loadState: "error", errorMessage: loadedState.errorMessage };
  return { profile: loadedState.profile, loadState: "ready", errorMessage: null };
}
