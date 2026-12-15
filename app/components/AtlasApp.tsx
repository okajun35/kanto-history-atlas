"use client";

import { useCallback, useMemo, useRef, useState } from "react";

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
import RoadComparison from "@/components/RoadComparison";
import ScenarioPanel from "@/components/ScenarioPanel";
import Timeline from "@/components/Timeline";
import { useAtlasCommands } from "@/hooks/useAtlasCommands";
import { useAtlasMap } from "@/hooks/useAtlasMap";
import { useChapterDisplay } from "@/hooks/useChapterDisplay";
import { useAtlasRegistry } from "@/hooks/useAtlasRegistry";
import { useElevationProfile, useElevationProfiles } from "@/hooks/useElevationProfile";
import { useProfileMapSync, type ProfileHighlightState } from "@/hooks/useProfileMapSync";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useComparisonMapSync } from "@/hooks/useComparisonMapSync";
import { useScenarioMapSync } from "@/hooks/useScenarioMapSync";
import { useScenarioPlayer } from "@/hooks/useScenarioPlayer";
import { useTerrainMapSync } from "@/hooks/useTerrainMapSync";
import { shouldPauseForFreeExploration } from "@/lib/chapterDisplay";
import { defaultLayerVisibility, type LayerVisibility } from "@/lib/map/layerState";
import { roadsForDisplay, usesRoisEdoRoadDataset } from "@/lib/roadGeojson";
import type { TerrainMode } from "@/lib/mapCommands";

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
  const [terrainExaggeration, setTerrainExaggeration] = useState(1.5);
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
  const [profileSelection, setProfileSelection] = useState<{ regionSlug: string; profileSlug: string } | null>(null);
  const [comparisonSelection, setComparisonSelection] = useState<{ regionSlug: string; profileSlugs: string[] } | null>(null);
  const [comparisonPickerSelection, setComparisonPickerSelection] = useState<{ regionSlug: string; profileSlugs: string[] } | null>(null);
  const [comparisonPickerOpen, setComparisonPickerOpen] = useState(false);
  const requestedProfileSlug = profileSelection && region && profileSelection.regionSlug === region.slug ? profileSelection.profileSlug : null;
  const activeProfileSlug = profilesForRegion.some((profile) => profile.slug === requestedProfileSlug)
    ? requestedProfileSlug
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

  const applyElevationProfileSelection = useCallback(
    (profileSlug: string | null) => {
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
    terrainMode === "3d" || layers?.["elevation-tint"] === true || activeProfileSlug !== null || activeComparisonSlugs !== null;
  const includeHistoricalRoadDatasetAttribution = layers?.["historical-roads"] === true && usesRoisEdoRoadDataset(visibleRoads);

  const { mapRef, mapReady } = useAtlasMap({
    containerRef,
    region,
    reducedMotion,
    includeDemAttribution,
    includeHistoricalRoadDatasetAttribution,
  });

  useScenarioMapSync({
    mapRef,
    mapReady,
    region,
    layers,
    scenario,
    playback,
    playerRef,
    selectedRoadSlug,
    onSelectRoad: selectRoad,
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

  const applyChapterDisplay = useChapterDisplay({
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
  });

  const {
    profile: elevationProfile,
    loadState: elevationProfileLoadState,
    errorMessage: elevationProfileError,
  } = useElevationProfile(activeProfileSlug);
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
    onMapHighlight: handleMapProfileHighlight,
  });

  useComparisonMapSync({
    mapRef,
    mapReady,
    profiles: activeComparisonSlugs && comparisonLoadState === "ready" ? comparisonProfiles : [],
    highlight: profileHighlight,
    onMapHighlight: handleMapProfileHighlight,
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

  return (
    <main className="atlas-shell">
      {selection?.draftData === true && (
        <div className="draft-banner" role="status">
          下書きを表示しています（公開前）
        </div>
      )}
      <div ref={containerRef} className="map-container" aria-label={`${region?.name.ja ?? "地域"}の歴史地図`} />
      <TerrainModeBadge mode={terrainMode} exaggeration={terrainExaggeration} />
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
            onExaggerationChange={setTerrainExaggeration}
          />
        )}
        {region && (
          <TerrainProfileControls
            profiles={profilesForRegion}
            selectedProfileSlug={activeProfileSlug}
            selectedComparisonSlugs={activeComparisonSlugs ?? []}
            comparisonCheckedSlugs={comparisonPickerSlugs}
            comparisonPickerOpen={comparisonPickerOpen}
            onSelectProfile={selectElevationProfile}
            onToggleComparisonProfile={toggleComparisonPickerProfile}
            onComparisonPickerOpenChange={setComparisonPickerOpen}
            onCompareProfiles={selectRoadComparison}
            onClearComparison={clearRoadComparison}
          />
        )}
        {region?.layer_ids.includes("sites") && <SiteLegend />}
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

      {activeComparisonSlugs ? (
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
          scenario={scenario}
          playback={playback}
          onClearSiteSelection={playbackControls.clearSiteSelection}
          onShowProfile={selectElevationProfile}
          selectedRoadSlug={selectedRoadSlug}
          onClearRoadSelection={clearRoadSelection}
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
