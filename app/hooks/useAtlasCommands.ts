"use client";

import { useCallback, useMemo, useState, type FormEvent, type RefObject } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";

import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import terrainProfilesJson from "@/data/terrain/profiles.json";
import type { PublicRegistry } from "@/lib/history/publicRegistry";
import type { Region } from "@/lib/history/regions";
import { stepToDisplayOnPlay } from "@/lib/chapterDisplay";
import { parseTextToCommands, type TerrainProfileCommandTarget } from "@/lib/commandParser";
import { flyMapTo } from "@/lib/map/camera";
import type { LayerVisibility } from "@/lib/map/layerState";
import { MapController, type MapCommandValidationContext, type PlaybackAction, type TerrainMode } from "@/lib/mapCommands";
import type { ScenarioPlaybackState, ScenarioPlayer } from "@/lib/scenarioPlayer";
import type { SeedData, StepSeed } from "@/lib/seed/schema";

interface UseAtlasCommandsOptions {
  registry: PublicRegistry | null;
  region: Region | null;
  scenario: SeedData | null;
  playback: ScenarioPlaybackState | null;
  layers: LayerVisibility | null;
  mapRef: RefObject<MapLibreMap | null>;
  playerRef: RefObject<ScenarioPlayer | null>;
  reducedMotion: boolean;
  selectRegion(regionSlug: string): boolean;
  onLayersChange(layers: LayerVisibility): void;
  setTerrainMode(mode: TerrainMode): void;
  showElevationProfile(profileSlug: string): void;
  showRoadComparison(profileSlugs: readonly string[]): void;
  prepareChapterDisplay(step: StepSeed): void;
}

export function useAtlasCommands({
  registry,
  region,
  scenario,
  playback,
  layers,
  mapRef,
  playerRef,
  reducedMotion,
  selectRegion,
  onLayersChange,
  setTerrainMode,
  showElevationProfile,
  showRoadComparison,
  prepareChapterDisplay,
}: UseAtlasCommandsOptions) {
  const [commandText, setCommandText] = useState("");
  const [commandFeedback, setCommandFeedback] = useState<string | null>(null);

  const play = useCallback(() => {
    const player = playerRef.current;
    if (!player || !playback) return;
    const stepToDisplay = stepToDisplayOnPlay(playback.steps, playback.currentStep, playback.canNext);
    if (!playback.canNext && playback.stepCount > 1) {
      player.goToSeq(stepToDisplay.seq);
    }
    prepareChapterDisplay(stepToDisplay);
    player.play();
  }, [playback, playerRef, prepareChapterDisplay]);

  const controlPlayback = useCallback(
    (action: PlaybackAction) => {
      const player = playerRef.current;
      if (!player) return;
      if (action === "play") play();
      if (action === "pause") player.pause();
      if (action === "next") player.next();
      if (action === "prev") player.prev();
    },
    [play, playerRef],
  );

  const focusSite = useCallback(
    (siteSlug: string) => {
      const player = playerRef.current;
      const site = scenario?.sites.find((candidate) => candidate.slug === siteSlug);
      if (!player || !site || !player.selectSite(siteSlug)) return;
      if (mapRef.current) {
        flyMapTo(mapRef.current, { center: [site.lon, site.lat], zoom: 14 }, reducedMotion, 1100);
      }
    },
    [mapRef, playerRef, reducedMotion, scenario],
  );

  const terrainProfileCommandTargets = useMemo<readonly TerrainProfileCommandTarget[]>(() => {
    if (!registry || !region) return [];
    const publicProfileSlugs = new Set(
      registry.terrain_profiles.filter((profile) => profile.region_slug === region.slug).map((profile) => profile.slug),
    );
    const definitions = terrainProfilesJson.profiles as unknown as readonly TerrainProfileCommandTarget[];
    return definitions.filter((profile) => publicProfileSlugs.has(profile.slug));
  }, [registry, region]);

  const commandValidationContext = useMemo<MapCommandValidationContext>(() => {
    if (!registry || !region) return {};
    return {
      stepSeqs: scenario?.steps.map((step) => step.seq),
      chapterSlugs: scenario?.steps.flatMap((step) => (step.slug ? [step.slug] : [])),
      siteSlugs: scenario?.sites.map((site) => site.slug),
      layerIds: region.layer_ids,
      cameraPresets: region.camera_presets.map((preset) => preset.id),
      regionSlugs: registry.regions.map((candidate) => candidate.slug),
      regionSlug: region.slug,
      terrainProfileSlugs: terrainProfileCommandTargets.map((profile) => profile.slug),
      historicalRoadTargets: terrainProfileCommandTargets.flatMap((profile) =>
        profile.mode === "route" && typeof profile.road_slug === "string"
          ? [{ road_slug: profile.road_slug, terrain_profile_slug: profile.slug, region_slug: profile.region_slug }]
          : [],
      ),
    };
  }, [registry, region, scenario, terrainProfileCommandTargets]);

  function submitCommand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!registry || !region) {
      setCommandFeedback("地域情報を読み込んでいます。しばらく待ってから送信してください。");
      return;
    }

    const parsed = parseTextToCommands(commandText, {
      scenario: scenario ?? undefined,
      region,
      regions: registry.regions,
      terrainProfiles: terrainProfileCommandTargets,
    });
    if (!parsed.matched) {
      setCommandFeedback(parsed.message ?? "コマンドに変換できませんでした。");
      return;
    }

    const controller = new MapController(
      {
        setLayers(layerIds, enabled) {
          if (!layers) return;
          const next = { ...layers };
          for (const layerId of layerIds) next[layerId] = enabled;
          onLayersChange(next);
        },
        flyToPreset(presetId) {
          const preset = region.camera_presets.find((candidate) => candidate.id === presetId);
          if (preset && mapRef.current) {
            flyMapTo(mapRef.current, preset.camera, reducedMotion);
          }
        },
        selectRegion(regionSlug) {
          selectRegion(regionSlug);
        },
        controlPlayback(action) {
          controlPlayback(action);
        },
        selectStep(seq) {
          playerRef.current?.goToSeq(seq);
        },
        selectChapter(chapterSlug) {
          playerRef.current?.selectChapter(chapterSlug);
        },
        focusSite(siteSlug) {
          focusSite(siteSlug);
        },
        setTerrainMode(mode) {
          setTerrainMode(mode);
        },
        showElevationProfile(profileSlug) {
          showElevationProfile(profileSlug);
        },
        compareHistoricalRoads(roadSlugs) {
          const profileSlugs = roadSlugs.flatMap((roadSlug) => {
            const target = terrainProfileCommandTargets.find(
              (profile) => profile.mode === "route" && profile.road_slug === roadSlug,
            );
            return target ? [target.slug] : [];
          });
          if (profileSlugs.length === roadSlugs.length) showRoadComparison(profileSlugs);
        },
      },
      commandValidationContext,
    );
    const failures = parsed.commands
      .map((command) => controller.execute(command))
      .filter((result) => result.status === "rejected");

    if (failures.length > 0) {
      const reason = failures[0].status === "rejected" ? failures[0].reason : "コマンドを拒否しました。";
      setCommandFeedback(`コマンドを実行できませんでした: ${reason}`);
    } else {
      setCommandFeedback(`${parsed.commands.length} 件のコマンドを実行しました。`);
    }
  }

  const handleTranscript = useCallback((transcript: string) => {
    setCommandText(transcript);
    setCommandFeedback("音声認識の結果を入力欄に入れました。内容を確認して送信してください。");
  }, []);
  const { speechSupported, microphoneState, startRecognition } = useSpeechRecognition(handleTranscript);
  const effectiveMicrophoneState = speechSupported ? microphoneState : "unsupported";
  const microphoneDisabled = effectiveMicrophoneState !== "ready" && effectiveMicrophoneState !== "listening";

  return {
    commandText,
    setCommandText,
    commandFeedback,
    microphoneState: effectiveMicrophoneState,
    microphoneDisabled,
    startRecognition,
    submitCommand,
    playbackControls: {
      play,
      pause: () => playerRef.current?.pause(),
      next: () => playerRef.current?.next(),
      prev: () => playerRef.current?.prev(),
      selectStep: (seq: number) => playerRef.current?.goToSeq(seq),
      clearSiteSelection: () => playerRef.current?.clearSiteSelection(),
    },
  };
}
