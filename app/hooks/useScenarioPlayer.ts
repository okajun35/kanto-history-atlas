"use client";

import { useEffect, useRef, useState } from "react";

import { fetchScenarioData } from "@/lib/history/scenarioClient";
import type { PublicRegistry } from "@/lib/history/publicRegistry";
import { ScenarioPlayer, type ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import type { SeedData } from "@/lib/seed/schema";
import type { AtlasSelection } from "./useAtlasRegistry";

export type ScenarioLoadState = "idle" | "loading" | "ready" | "error";

interface ScenarioRecord {
  key: string;
  data: SeedData;
}

interface LoadRecord {
  key: string;
  state: Exclude<ScenarioLoadState, "idle" | "loading">;
}

export function useScenarioPlayer(registry: PublicRegistry | null, selection: AtlasSelection | null) {
  const playerRef = useRef<ScenarioPlayer | null>(null);
  const [scenarioRecord, setScenarioRecord] = useState<ScenarioRecord | null>(null);
  const [playback, setPlayback] = useState<ScenarioPlaybackState | null>(null);
  const [loadRecord, setLoadRecord] = useState<LoadRecord | null>(null);

  const scenarioKey = selection?.scenarioSlug
    ? `${selection.draftData ? "drafts" : "public"}/${selection.regionSlug}/${selection.scenarioSlug}`
    : null;

  useEffect(() => {
    if (!registry || !selection?.scenarioSlug || !scenarioKey) return;
    const activeRegistry = registry;
    const regionSlug = selection.regionSlug;
    const scenarioSlug = selection.scenarioSlug;
    const useDraftData = selection.draftData;
    const key = scenarioKey;

    const abortController = new AbortController();
    let cancelled = false;
    let player: ScenarioPlayer | null = null;

    async function loadScenario() {
      try {
        const data = await fetchScenarioData(scenarioSlug, activeRegistry, abortController.signal, useDraftData);
        if (data.scenario.region_slug !== regionSlug) {
          throw new Error(`scenario region mismatch: ${data.scenario.region_slug} (expected ${regionSlug})`);
        }
        if (cancelled) return;

        player = new ScenarioPlayer(data, {
          onChange: (state) => {
            if (!cancelled) setPlayback(state);
          },
        });
        playerRef.current = player;
        setScenarioRecord({ key, data });
        setPlayback(player.getState());
        setLoadRecord({ key, state: "ready" });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        if (!cancelled) {
          console.error("シナリオを読み込めませんでした", error);
          setLoadRecord({ key, state: "error" });
        }
      }
    }

    void loadScenario();

    return () => {
      cancelled = true;
      abortController.abort();
      if (playerRef.current === player) playerRef.current = null;
      player?.dispose();
    };
  }, [registry, selection, scenarioKey]);

  const scenario = scenarioRecord?.key === scenarioKey ? scenarioRecord.data : null;
  const activePlayback = scenario !== null && playback?.scenario === scenario ? playback : null;
  const scenarioLoadState: ScenarioLoadState =
    scenarioKey === null ? "idle" : loadRecord?.key === scenarioKey ? loadRecord.state : "loading";

  return {
    scenario,
    playback: activePlayback,
    playerRef,
    scenarioLoadState,
  };
}
