"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import CommandForm from "@/components/atlas/CommandForm";
import ElevationTintLegend from "@/components/atlas/ElevationTintLegend";
import LayerControls from "@/components/atlas/LayerControls";
import RegionSwitcher from "@/components/atlas/RegionSwitcher";
import RoadLegend from "@/components/atlas/RoadLegend";
import ScenarioHeading from "@/components/atlas/ScenarioHeading";
import SiteLegend from "@/components/atlas/SiteLegend";
import TerrainControls from "@/components/atlas/TerrainControls";
import TerrainModeBadge from "@/components/atlas/TerrainModeBadge";
import TerrainProfileControls from "@/components/atlas/TerrainProfileControls";
import ElevationProfile from "@/components/ElevationProfile";
import RadialSection from "@/components/RadialSection";
import RoadComparison from "@/components/RoadComparison";
import ScenarioPanel from "@/components/ScenarioPanel";
import SceneCaption from "@/components/atlas/SceneCaption";
import SceneFocusBackdrop from "@/components/atlas/SceneFocusBackdrop";
import SceneMapProfileReveal, { sceneMapProfileRevealOpen } from "@/components/atlas/SceneMapProfileReveal";
import SceneProfilesPanel from "@/components/atlas/SceneProfilesPanel";
import Timeline from "@/components/Timeline";
import { useAtlasCommands } from "@/hooks/useAtlasCommands";
import { useAtlasMap } from "@/hooks/useAtlasMap";
import { useChapterDisplay } from "@/hooks/useChapterDisplay";
import { useChapterScene } from "@/hooks/useChapterScene";
import { useAtlasRegistry } from "@/hooks/useAtlasRegistry";
import { useElevationProfile, useElevationProfiles } from "@/hooks/useElevationProfile";
import { useProfileLinesMapSync } from "@/hooks/useProfileLinesMapSync";
import { useProfileMapSync, type ProfileHighlightState } from "@/hooks/useProfileMapSync";
import { useRadialMapSync } from "@/hooks/useRadialMapSync";
import { useRadialSection } from "@/hooks/useRadialSection";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useComparisonMapSync } from "@/hooks/useComparisonMapSync";
import { useScenarioMapSync } from "@/hooks/useScenarioMapSync";
import { useSceneMapItems } from "@/hooks/useSceneMapItems";
import { useSceneNarration } from "@/hooks/useSceneNarration";
import { useSceneViewshed } from "@/hooks/useSceneViewshed";
import { useSceneTerrainExaggeration } from "@/hooks/useSceneTerrainExaggeration";
import { useScenarioPlayer } from "@/hooks/useScenarioPlayer";
import { useTerrainMapSync } from "@/hooks/useTerrainMapSync";
import { shouldPauseForFreeExploration } from "@/lib/chapterDisplay";
import { currentSceneBeat } from "@/lib/chapterScene";
import { collectSceneProfileSlugs, sceneMapProfileLineSlugs, sceneSingleProfileMapEnabled } from "@/lib/sceneProfiles";
import { defaultLayerVisibility, type LayerVisibility } from "@/lib/map/layerState";
import { roadsForDisplay, usesRoisEdoRoadDataset } from "@/lib/roadGeojson";
import type { TerrainMode } from "@/lib/mapCommands";
import type { SceneBeatProfile } from "@/lib/seed/schema";
import { preloadElevationProfiles } from "@/lib/terrainProfileCache";

const EMPTY_SCENE_BEAT_PROFILES: readonly SceneBeatProfile[] = [];

export default function AtlasApp() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const { registry, registryLoadState, selection, urlMessages, selectRegion } = useAtlasRegistry();
  const region = useMemo(
    () => registry?.regions.find((candidate) => candidate.slug === selection?.regionSlug) ?? null,
    [registry, selection?.regionSlug],
  );
  const [layerSelection, setLayerSelection] = useState<{ regionSlug: string; layers: LayerVisibility } | null>(null);
  const layers =
    region === null
      ? null
      : layerSelection?.regionSlug === region.slug
        ? layerSelection.layers
        : defaultLayerVisibility(region);

  const { scenario, playback, playerRef, scenarioLoadState } = useScenarioPlayer(registry, selection);
  const [roadSelection, setRoadSelection] = useState<{ scenarioSlug: string; roadSlug: string } | null>(null);
  const visibleRoads = useMemo(
    () => roadsForDisplay(scenario?.roads ?? [], playback?.currentStep ?? null),
    [scenario, playback?.currentStep],
  );
  const selectedRoadSlug =
    scenario && roadSelection?.scenarioSlug === scenario.scenario.slug && visibleRoads.some((road) => road.slug === roadSelection.roadSlug)
      ? roadSelection.roadSlug
      : null;
  const selectRoad = useCallback(
    (roadSlug: string) => {
      if (scenario) setRoadSelection({ scenarioSlug: scenario.scenario.slug, roadSlug });
    },
    [scenario],
  );
  const clearRoadSelection = useCallback(() => setRoadSelection(null), []);

  const pauseForFreeExploration = useCallback(() => {
    const player = playerRef.current;
    if (player && shouldPauseForFreeExploration(player.getState().playing, true)) player.pause();
  }, [playerRef]);

  const [terrainMode, setTerrainModeState] = useState<TerrainMode>("2d");
  const [terrainFeedback, setTerrainFeedback] = useState<string | null>(null);
  const applyTerrainMode = useCallback((mode: TerrainMode) => {
    setTerrainModeState(mode);
    setTerrainFeedback(null);
  }, []);
  const handleTerrainModeChange = useCallback(
    (mode: TerrainMode) => {
      pauseForFreeExploration();
      applyTerrainMode(mode);
    },
    [applyTerrainMode, pauseForFreeExploration],
  );
  const profilesForRegion = useMemo(
    () => registry?.terrain_profiles.filter((profile) => profile.region_slug === region?.slug) ?? [],
    [registry, region?.slug],
  );
  const radialSectionsForRegion = useMemo(
    () => registry?.radial_sections.filter((radial) => radial.region_slug === region?.slug) ?? [],
    [registry, region?.slug],
  );
  const [profileSelection, setProfileSelection] = useState<{ regionSlug: string; profileSlug: string } | null>(null);
  const [radialSelection, setRadialSelection] = useState<{ regionSlug: string; radialSlug: string } | null>(null);
  const [radialAzimuthSelection, setRadialAzimuthSelection] = useState<{ radialSlug: string; azimuthDeg: number } | null>(null);
  const [comparisonSelection, setComparisonSelection] = useState<{ regionSlug: string; profileSlugs: string[] } | null>(null);
  const [comparisonPickerSelection, setComparisonPickerSelection] = useState<{ regionSlug: string; profileSlugs: string[] } | null>(null);
  const [comparisonPickerOpen, setComparisonPickerOpen] = useState(false);
  const requestedProfileSlug = profileSelection && region && profileSelection.regionSlug === region.slug ? profileSelection.profileSlug : null;
  const activeProfileSlug = profilesForRegion.some((profile) => profile.slug === requestedProfileSlug)
    ? requestedProfileSlug
    : null;
  const requestedRadialSlug = radialSelection && region && radialSelection.regionSlug === region.slug ? radialSelection.radialSlug : null;
  const activeRadialSlug = radialSectionsForRegion.some((radial) => radial.slug === requestedRadialSlug)
    ? requestedRadialSlug
    : null;
  const requestedComparisonSlugs =
    comparisonSelection && region && comparisonSelection.regionSlug === region.slug ? comparisonSelection.profileSlugs : null;
  const routeProfileSlugs = useMemo(
    () => new Set(profilesForRegion.filter((profile) => profile.mode === "route").map((profile) => profile.slug)),
    [profilesForRegion],
  );
  const activeComparisonSlugs =
    requestedComparisonSlugs &&
    requestedComparisonSlugs.length >= 2 &&
    requestedComparisonSlugs.length <= 4 &&
    new Set(requestedComparisonSlugs).size === requestedComparisonSlugs.length &&
    requestedComparisonSlugs.every((profileSlug) => routeProfileSlugs.has(profileSlug))
      ? requestedComparisonSlugs
      : null;

  const comparisonPickerSlugs = useMemo(
    () =>
      comparisonPickerSelection && region && comparisonPickerSelection.regionSlug === region.slug
        ? comparisonPickerSelection.profileSlugs.filter((profileSlug) => routeProfileSlugs.has(profileSlug))
        : [],
    [comparisonPickerSelection, region, routeProfileSlugs],
  );

  const applyRadialSectionSelection = useCallback(
    (radialSlug: string | null) => {
      if (!region || !radialSlug) {
        setRadialSelection(null);
        return;
      }
      setRadialSelection({ regionSlug: region.slug, radialSlug });
      setProfileSelection(null);
      setComparisonSelection(null);
    },
    [region],
  );
  const applyElevationProfileSelection = useCallback(
    (profileSlug: string | null) => {
      setRadialSelection(null);
      if (!region || !profileSlug) {
        setProfileSelection(null);
        setComparisonSelection(null);
        return;
      }
      setProfileSelection({ regionSlug: region.slug, profileSlug });
      setComparisonSelection(null);
    },
    [region],
  );
  const applyElevationComparisonSelection = useCallback(
    (profileSlugs: readonly string[]) => {
      setRadialSelection(null);
      if (!region || profileSlugs.length < 2) {
        setComparisonSelection(null);
        return;
      }
      const slugs = [...profileSlugs];
      setProfileSelection(null);
      setComparisonSelection({ regionSlug: region.slug, profileSlugs: slugs });
      setComparisonPickerSelection({ regionSlug: region.slug, profileSlugs: slugs });
      setComparisonPickerOpen(true);
    },
    [region],
  );
  const selectElevationProfile = useCallback(
    (profileSlug: string | null) => {
      pauseForFreeExploration();
      applyElevationProfileSelection(profileSlug);
    },
    [applyElevationProfileSelection, pauseForFreeExploration],
  );
  const selectRadialSection = useCallback(
    (radialSlug: string | null) => {
      pauseForFreeExploration();
      applyRadialSectionSelection(radialSlug);
    },
    [applyRadialSectionSelection, pauseForFreeExploration],
  );
  const selectRoadComparison = useCallback(
    (profileSlugs: readonly string[]) => {
      pauseForFreeExploration();
      applyElevationComparisonSelection(profileSlugs);
    },
    [applyElevationComparisonSelection, pauseForFreeExploration],
  );
  const clearRoadComparison = useCallback(() => {
    pauseForFreeExploration();
    setComparisonSelection(null);
  }, [pauseForFreeExploration]);
  const toggleComparisonPickerProfile = useCallback(
    (profileSlug: string, checked: boolean) => {
      if (!region) return;
      if (!checked) {
        setComparisonPickerSelection({
          regionSlug: region.slug,
          profileSlugs: comparisonPickerSlugs.filter((slug) => slug !== profileSlug),
        });
        return;
      }
      if (comparisonPickerSlugs.includes(profileSlug) || comparisonPickerSlugs.length >= 4) return;
      setComparisonPickerSelection({ regionSlug: region.slug, profileSlugs: [...comparisonPickerSlugs, profileSlug] });
    },
    [comparisonPickerSlugs, region],
  );
  const applyLayerVisibility = useCallback(
    (nextLayers: LayerVisibility) => {
      if (region) setLayerSelection({ regionSlug: region.slug, layers: nextLayers });
    },
    [region],
  );
  const changeLayersFromUser = useCallback(
    (nextLayers: LayerVisibility) => {
      pauseForFreeExploration();
      applyLayerVisibility(nextLayers);
    },
    [applyLayerVisibility, pauseForFreeExploration],
  );

  const includeDemAttribution =
    terrainMode === "3d" || layers?.["elevation-tint"] === true || activeProfileSlug !== null || activeComparisonSlugs !== null || activeRadialSlug !== null;
  const includeHistoricalRoadDatasetAttribution = layers?.["historical-roads"] === true && usesRoisEdoRoadDataset(visibleRoads);

  const { mapRef, mapReady } = useAtlasMap({
    containerRef,
    region,
    reducedMotion,
    includeDemAttribution,
    includeHistoricalRoadDatasetAttribution,
  });

  const handleDemFailure = useCallback(() => {
    setTerrainModeState("2d");
    setTerrainFeedback(
      terrainMode === "3d"
        ? "標高タイルを繰り返し取得できなかったため、2D表示に戻しました。事前計算済みの断面図と2D地図は引き続き利用できます。"
        : "標高タイルを繰り返し取得できなかったため、標高段彩を無効にしました。事前計算済みの断面図と2D地図は引き続き利用できます。",
    );
    if (region && layers?.["elevation-tint"]) {
      applyLayerVisibility({ ...layers, "elevation-tint": false });
    }
  }, [applyLayerVisibility, layers, region, terrainMode]);

  const { applyChapterDisplay, requestCamera } = useChapterDisplay({
    playback,
    region,
    layers,
    mapRef,
    mapReady,
    reducedMotion,
    onLayersChange: applyLayerVisibility,
    setTerrainMode: applyTerrainMode,
    showElevationProfile: applyElevationProfileSelection,
    showElevationComparison: applyElevationComparisonSelection,
    showRadialSection: applyRadialSectionSelection,
  });

  const {
    sceneState: chapterSceneState,
    startScene: startChapterScenePlayback,
    closeScene: closeChapterScene,
    goToNextBeat: goToNextChapterSceneBeat,
    goToPrevBeat: goToPrevChapterSceneBeat,
    selectGuess: selectChapterSceneGuess,
  } = useChapterScene({
    playback,
    playerRef,
    mapReady,
    requestCamera,
  });

  const [terrainExaggeration, handleTerrainExaggerationChange] = useSceneTerrainExaggeration(chapterSceneState !== null);

  const currentChapterSceneBeat = useMemo(() => {
    if (!playback || !chapterSceneState) return null;
    return currentSceneBeat(playback.currentStep, chapterSceneState);
  }, [playback, chapterSceneState]);
  const chapterSceneBeats = playback?.currentStep.scene?.beats ?? [];
  const stepSceneProfileSlugs = useMemo(() => collectSceneProfileSlugs(playback?.currentStep.scene), [playback?.currentStep.scene]);
  const chapterSceneKey =
    playback && chapterSceneState
      ? `${playback.scenario.scenario.slug}:${chapterSceneState.stepSeq}:${playback.stepDisplayRevision}`
      : null;

  useEffect(() => {
    if (!chapterSceneKey || stepSceneProfileSlugs.length === 0) return;
    void preloadElevationProfiles(stepSceneProfileSlugs);
  }, [chapterSceneKey, stepSceneProfileSlugs]);

  const sceneNarration = useSceneNarration({
    active: chapterSceneState !== null && currentChapterSceneBeat !== null,
    sceneKey: chapterSceneKey,
    narrationAvailable: chapterSceneBeats.some((beat) => beat.narration !== undefined),
    beat: currentChapterSceneBeat,
    beatIndex: chapterSceneState?.beatIndex ?? 0,
    beatCount: chapterSceneBeats.length,
    guessSelected: chapterSceneState?.guessedSiteSlug != null,
    nextNarrationAudioSrc: chapterSceneState ? (chapterSceneBeats[chapterSceneState.beatIndex + 1]?.narration?.audio_src ?? null) : null,
    onAdvance: goToNextChapterSceneBeat,
  });
  const sceneBeatProfiles = useMemo(
    () => currentChapterSceneBeat?.profiles ?? EMPTY_SCENE_BEAT_PROFILES,
    [currentChapterSceneBeat],
  );
  const sceneFocus = currentChapterSceneBeat?.focus;
  const sceneBeatKey = chapterSceneState ? `${chapterSceneState.stepSeq}:${chapterSceneState.beatIndex}` : "";
  const sceneProfileSlugs = useMemo(() => sceneBeatProfiles.map((profile) => profile.profile_slug), [sceneBeatProfiles]);
  const {
    profiles: sceneProfileOutputs,
    loadState: sceneProfilesLoadState,
    errorMessage: sceneProfilesErrorMessage,
  } = useElevationProfiles(sceneProfileSlugs, { includePartial: true });

  useTerrainMapSync({
    mapRef,
    mapReady,
    region,
    layers,
    terrainMode,
    exaggeration: terrainExaggeration,
    reducedMotion,
    onDemFailure: handleDemFailure,
  });

  useScenarioMapSync({
    mapRef,
    mapReady,
    region,
    layers,
    scenario,
    playback,
    playerRef,
    sceneState: chapterSceneState,
    selectedRoadSlug,
    onSelectRoad: selectRoad,
    onSelectSceneGuess: selectChapterSceneGuess,
  });

  useSceneMapItems({
    mapRef,
    mapReady,
    playback,
    sceneState: chapterSceneState,
    reducedMotion,
  });

  useSceneViewshed({
    mapRef,
    mapReady,
    playback,
    sceneState: chapterSceneState,
  });

  const chapterExplanationScrollPendingRef = useRef(false);
  const finishChapterScene = useCallback(() => {
    chapterExplanationScrollPendingRef.current = true;
    closeChapterScene();
  }, [closeChapterScene]);

  useEffect(() => {
    if (chapterSceneState || !chapterExplanationScrollPendingRef.current) return;
    chapterExplanationScrollPendingRef.current = false;
    document.getElementById("chapter-explanation")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [chapterSceneState, reducedMotion]);

  const {
    radial: radialSection,
    loadState: radialSectionLoadState,
    errorMessage: radialSectionError,
  } = useRadialSection(activeRadialSlug);

  const activeRadialAzimuthDeg =
    radialSection && radialSection.rays.length > 0
      ? radialAzimuthSelection?.radialSlug === radialSection.slug &&
          radialSection.rays.some((ray) => Math.abs(ray.azimuth_deg - radialAzimuthSelection.azimuthDeg) < 1e-6)
        ? radialAzimuthSelection.azimuthDeg
        : radialSection.rays[0].azimuth_deg
      : null;
  const selectRadialAzimuth = useCallback(
    (azimuthDeg: number) => {
      if (!activeRadialSlug) return;
      setRadialAzimuthSelection({ radialSlug: activeRadialSlug, azimuthDeg });
    },
    [activeRadialSlug],
  );

  const {
    profile: elevationProfile,
    loadState: elevationProfileLoadState,
    errorMessage: elevationProfileError,
  } = useElevationProfile(activeProfileSlug);
  const profileLineSlugs = useMemo(() => {
    const slugs = profilesForRegion.map((profile) => profile.slug);
    for (const slug of stepSceneProfileSlugs) {
      if (!slugs.includes(slug)) slugs.push(slug);
    }
    return slugs;
  }, [profilesForRegion, stepSceneProfileSlugs]);
  const { profiles: profileLineProfiles } = useElevationProfiles(profileLineSlugs);
  const comparisonProfileSlugs = useMemo(() => activeComparisonSlugs ?? [], [activeComparisonSlugs]);
  const {
    profiles: comparisonProfiles,
    loadState: comparisonLoadState,
    errorMessage: comparisonError,
  } = useElevationProfiles(comparisonProfileSlugs);
  const [profileHighlight, setProfileHighlight] = useState<ProfileHighlightState | null>(null);

  const handleChartProfileHighlight = useCallback(
    (sampleIndex: number | null) => {
      if (!activeProfileSlug) return;
      setProfileHighlight((current) => {
        if (sampleIndex === null) return current?.source === "chart" ? null : current;
        return { profileSlug: activeProfileSlug, sampleIndex, source: "chart" };
      });
    },
    [activeProfileSlug],
  );

  const handleComparisonChartHighlight = useCallback(
    (profileSlug: string | null, sampleIndex: number | null) => {
      if (!activeComparisonSlugs) return;
      setProfileHighlight((current) => {
        if (profileSlug === null || sampleIndex === null) return current?.source === "chart" ? null : current;
        if (!activeComparisonSlugs.includes(profileSlug)) return current;
        return { profileSlug, sampleIndex, source: "chart" };
      });
    },
    [activeComparisonSlugs],
  );

  const handleMapProfileHighlight = useCallback((profileSlug: string, sampleIndex: number | null) => {
    setProfileHighlight((current) => {
      if (sampleIndex === null) return current?.source === "map" ? null : current;
      return { profileSlug, sampleIndex, source: "map" };
    });
  }, []);

  useProfileMapSync({
    mapRef,
    mapReady,
    profile: activeComparisonSlugs ? null : elevationProfile,
    highlight: profileHighlight,
    enabled:
      layers?.["profile-lines"] === true && sceneSingleProfileMapEnabled({ sceneActive: chapterSceneState !== null, focus: sceneFocus }),
    onMapHighlight: handleMapProfileHighlight,
  });

  useComparisonMapSync({
    mapRef,
    mapReady,
    profiles: activeComparisonSlugs && comparisonLoadState === "ready" && layers?.["profile-lines"] === true ? comparisonProfiles : [],
    highlight: profileHighlight,
    onMapHighlight: handleMapProfileHighlight,
  });

  const [sceneMapProfileRevealSelection, setSceneMapProfileRevealSelection] = useState({ beatKey: "", open: false });
  const sceneMapProfileRevealed = sceneMapProfileRevealOpen(sceneMapProfileRevealSelection, sceneBeatKey);
  const handleSceneMapProfileRevealOpenChange = useCallback(
    (open: boolean) => setSceneMapProfileRevealSelection({ beatKey: sceneBeatKey, open }),
    [sceneBeatKey],
  );
  const sceneMapLineSlugs = useMemo(
    () =>
      sceneMapProfileLineSlugs({
        sceneActive: chapterSceneState !== null,
        focus: sceneFocus,
        beatProfileSlugs: sceneProfileSlugs,
        stepProfileSlugs: playback?.currentStep.profile_slugs ?? [],
        profileRevealOpen: sceneMapProfileRevealed,
      }),
    [chapterSceneState, playback?.currentStep.profile_slugs, sceneFocus, sceneMapProfileRevealed, sceneProfileSlugs],
  );
  const profileLinesForMap = useMemo(() => {
    if (!sceneMapLineSlugs) return profileLineProfiles;
    const profilesBySlug = new Map(profileLineProfiles.map((profile) => [profile.slug, profile]));
    for (const profile of sceneProfileOutputs) profilesBySlug.set(profile.slug, profile);
    return sceneMapLineSlugs
      .map((slug) => profilesBySlug.get(slug))
      .filter((profile): profile is (typeof profileLineProfiles)[number] => profile !== undefined);
  }, [profileLineProfiles, sceneMapLineSlugs, sceneProfileOutputs]);
  const selectedProfileSlugForLines = sceneMapLineSlugs
    ? activeProfileSlug && sceneMapLineSlugs.includes(activeProfileSlug)
      ? activeProfileSlug
      : (sceneMapLineSlugs[0] ?? null)
    : activeProfileSlug;

  useProfileLinesMapSync({
    mapRef,
    mapReady,
    profiles: profileLinesForMap,
    selectedProfileSlug: selectedProfileSlugForLines,
    enabled: layers?.["profile-lines"] === true,
    onSelectProfile: selectElevationProfile,
  });

  useRadialMapSync({
    mapRef,
    mapReady,
    radial: radialSection,
    selectedAzimuthDeg: activeRadialAzimuthDeg,
    enabled: layers?.["profile-lines"] === true,
    onSelectAzimuth: selectRadialAzimuth,
  });

  const {
    commandText,
    setCommandText,
    commandFeedback,
    microphoneState,
    microphoneDisabled,
    startRecognition,
    submitCommand,
    playbackControls,
  } = useAtlasCommands({
    registry,
    region,
    scenario,
    playback,
    layers,
    mapRef,
    playerRef,
    reducedMotion,
    selectRegion,
    onLayersChange: changeLayersFromUser,
    setTerrainMode: handleTerrainModeChange,
    showElevationProfile: selectElevationProfile,
    showRoadComparison: selectRoadComparison,
    prepareChapterDisplay: applyChapterDisplay,
  });

  const feedback =
    terrainFeedback ??
    commandFeedback ??
    (urlMessages.length > 0 ? urlMessages.join(" ") : "テキストまたは音声で地図を操作できます。");
  const highlightedProfileSampleIndex =
    activeProfileSlug && profileHighlight?.profileSlug === activeProfileSlug ? profileHighlight.sampleIndex : null;

  const [sceneCaptionHeight, setSceneCaptionHeight] = useState<number | null>(null);
  const handleSceneCaptionHeightChange = useCallback((height: number | null) => {
    setSceneCaptionHeight((current) => {
      if (height === null) return current === null ? current : null;
      return current !== null && Math.abs(current - height) < 0.5 ? current : height;
    });
  }, []);
  const sceneHasProfiles = Boolean(scenario && playback && chapterSceneState && sceneBeatProfiles.length > 0);
  const sceneProfilesVisible = sceneHasProfiles && sceneFocus === undefined;
  const focusedSceneProfilesVisible = sceneHasProfiles && sceneFocus === "profile";
  const sceneShellProfilesActive = sceneProfilesVisible || focusedSceneProfilesVisible;

  return (
    <main
      className={`${chapterSceneState ? "atlas-shell scene-active" : "atlas-shell"}${sceneShellProfilesActive ? " scene-profiles-active" : ""}${chapterSceneState && sceneFocus ? ` scene-focus-${sceneFocus}-active` : ""}`}
    >
      {selection?.draftData === true && (
        <div className="draft-banner" role="status">
          下書き（確認前）
        </div>
      )}
      <div ref={containerRef} className="map-container" aria-label={`${region?.name.ja ?? "地域"}の歴史地図`} />
      {chapterSceneState && <SceneFocusBackdrop focus={sceneFocus} />}
      <TerrainModeBadge mode={terrainMode} exaggeration={terrainExaggeration} />
      {sceneProfilesVisible && (
        <SceneProfilesPanel
          beatKey={sceneBeatKey}
          definitions={sceneBeatProfiles}
          profiles={sceneProfileOutputs}
          loadState={sceneProfilesLoadState}
          errorMessage={sceneProfilesErrorMessage}
        />
      )}
      {focusedSceneProfilesVisible && (
        <SceneProfilesPanel
          presentation="focused"
          beatKey={sceneBeatKey}
          definitions={sceneBeatProfiles}
          profiles={sceneProfileOutputs}
          loadState={sceneProfilesLoadState}
          errorMessage={sceneProfilesErrorMessage}
          captionHeight={sceneCaptionHeight ?? undefined}
        />
      )}
      {chapterSceneState && sceneFocus === "map" && sceneHasProfiles && (
        <SceneMapProfileReveal
          beatKey={sceneBeatKey}
          definitions={sceneBeatProfiles}
          profiles={sceneProfileOutputs}
          loadState={sceneProfilesLoadState}
          errorMessage={sceneProfilesErrorMessage}
          onOpenChange={handleSceneMapProfileRevealOpenChange}
        />
      )}
      {scenario && playback && chapterSceneState && (
        <SceneCaption
          step={playback.currentStep}
          sites={scenario.sites}
          sources={scenario.sources}
          state={chapterSceneState}
          onPrev={goToPrevChapterSceneBeat}
          onNext={goToNextChapterSceneBeat}
          onClose={closeChapterScene}
          onFinish={finishChapterScene}
          onSelectGuess={selectChapterSceneGuess}
          sceneProfiles={sceneBeatProfiles}
          sceneProfileOutputs={sceneProfileOutputs}
          sceneProfilesLoadState={sceneProfilesLoadState}
          sceneProfilesErrorMessage={sceneProfilesErrorMessage}
          onCaptionHeightChange={handleSceneCaptionHeightChange}
          narrationControls={{
            enabled: sceneNarration.enabled,
            autoAdvance: sceneNarration.autoAdvance,
            playbackState: sceneNarration.playbackState,
            playbackStateBeatIndex: sceneNarration.playbackStateBeatIndex,
            errorMessage: sceneNarration.errorMessage,
            onToggleNarration: sceneNarration.toggleNarration,
            onToggleAutoAdvance: sceneNarration.toggleAutoAdvance,
          }}
        />
      )}
      <section className="control-panel" aria-labelledby="atlas-title">
        <div>
          <p className="eyebrow">地形から歴史を読み解く</p>
          <h1 id="atlas-title">History in Terrain</h1>
          <p className="notice">{region?.notice.ja ?? "地域情報を読み込んでいます。"}</p>
        </div>

        {registry && selection ? (
          <RegionSwitcher
            regions={registry.regions}
            selectedRegionSlug={selection.regionSlug}
            onSelectRegion={selectRegion}
          />
        ) : (
          <p className="loading">
            {registryLoadState === "error" ? "地域情報を読み込めませんでした。" : "地域情報を読み込んでいます…"}
          </p>
        )}

        {region && <ScenarioHeading region={region} scenario={scenario} loadState={scenarioLoadState} />}
        {region && layers && (
          <LayerControls
            region={region}
            layers={layers}
            onChangeLayer={(layerId, enabled) => {
              if (layerId === "elevation-tint" && enabled) setTerrainFeedback(null);
              pauseForFreeExploration();
              applyLayerVisibility({ ...layers, [layerId]: enabled });
            }}
          />
        )}
        {region && layers?.["elevation-tint"] && <ElevationTintLegend region={region} />}
        {region && (
          <TerrainControls
            mode={terrainMode}
            exaggeration={terrainExaggeration}
            onModeChange={handleTerrainModeChange}
            onExaggerationChange={handleTerrainExaggerationChange}
          />
        )}
        {region && (
          <TerrainProfileControls
            profiles={profilesForRegion}
            radialSections={radialSectionsForRegion}
            selectedRadialSlug={activeRadialSlug}
            selectedProfileSlug={activeProfileSlug}
            selectedComparisonSlugs={activeComparisonSlugs ?? []}
            comparisonCheckedSlugs={comparisonPickerSlugs}
            comparisonPickerOpen={comparisonPickerOpen}
            onSelectProfile={selectElevationProfile}
            onToggleComparisonProfile={toggleComparisonPickerProfile}
            onComparisonPickerOpenChange={setComparisonPickerOpen}
            onCompareProfiles={selectRoadComparison}
            onClearComparison={clearRoadComparison}
            onSelectRadialSection={selectRadialSection}
          />
        )}
        {region?.layer_ids.includes("sites") && <SiteLegend sites={scenario?.sites ?? []} />}
        {region?.layer_ids.includes("historical-roads") && <RoadLegend />}

        <CommandForm
          commandText={commandText}
          microphoneState={microphoneState}
          microphoneDisabled={microphoneDisabled}
          onCommandTextChange={setCommandText}
          onStartRecognition={startRecognition}
          onSubmit={submitCommand}
        />

        <p className="feedback" role="status">
          {feedback}
        </p>
        {registryLoadState === "ready" && !mapReady && <p className="loading">地図を読み込んでいます…</p>}
      </section>

      {activeRadialSlug ? (
        <RadialSection
          radial={radialSection}
          loadState={radialSectionLoadState}
          errorMessage={radialSectionError}
          selectedAzimuthDeg={activeRadialAzimuthDeg}
          onSelectAzimuth={selectRadialAzimuth}
          onClose={() => selectRadialSection(null)}
          hasTimeline={Boolean(playback)}
        />
      ) : activeComparisonSlugs ? (
        <RoadComparison
          profiles={comparisonProfiles}
          loadState={comparisonLoadState}
          errorMessage={comparisonError}
          highlight={
            profileHighlight && activeComparisonSlugs.includes(profileHighlight.profileSlug)
              ? { profileSlug: profileHighlight.profileSlug, sampleIndex: profileHighlight.sampleIndex }
              : null
          }
          onChartHighlight={handleComparisonChartHighlight}
          onClose={clearRoadComparison}
          hasTimeline={Boolean(playback)}
        />
      ) : (
        activeProfileSlug && (
          <ElevationProfile
            profile={elevationProfile}
            loadState={elevationProfileLoadState}
            errorMessage={elevationProfileError}
            highlightedSampleIndex={highlightedProfileSampleIndex}
            onChartHighlight={handleChartProfileHighlight}
            onClose={() => selectElevationProfile(null)}
            hasTimeline={Boolean(playback)}
          />
        )
      )}
      {scenario && playback && (
        <ScenarioPanel
          key={scenario.scenario.slug}
          scenario={scenario}
          playback={playback}
          onClearSiteSelection={playbackControls.clearSiteSelection}
          onShowProfile={selectElevationProfile}
          radialSections={radialSectionsForRegion}
          onShowRadialSection={selectRadialSection}
          selectedRoadSlug={selectedRoadSlug}
          onClearRoadSelection={clearRoadSelection}
          onStartScene={startChapterScenePlayback}
        />
      )}
      {playback && (
        <Timeline
          playback={playback}
          onPlay={playbackControls.play}
          onPause={playbackControls.pause}
          onNext={playbackControls.next}
          onPrev={playbackControls.prev}
          onSelectStep={playbackControls.selectStep}
        />
      )}
    </main>
  );
}
