"use client";

import { useMemo, useRef, useState } from "react";

import CommandForm from "@/components/atlas/CommandForm";
import LayerControls from "@/components/atlas/LayerControls";
import RegionSwitcher from "@/components/atlas/RegionSwitcher";
import ScenarioHeading from "@/components/atlas/ScenarioHeading";
import SiteLegend from "@/components/atlas/SiteLegend";
import ScenarioPanel from "@/components/ScenarioPanel";
import Timeline from "@/components/Timeline";
import { useAtlasCommands } from "@/hooks/useAtlasCommands";
import { useAtlasMap } from "@/hooks/useAtlasMap";
import { useAtlasRegistry } from "@/hooks/useAtlasRegistry";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScenarioMapSync } from "@/hooks/useScenarioMapSync";
import { useScenarioPlayer } from "@/hooks/useScenarioPlayer";
import { defaultLayerVisibility, type LayerVisibility } from "@/lib/map/layerState";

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

  const { mapRef, mapReady } = useAtlasMap({ containerRef, region, reducedMotion });
  const { scenario, playback, playerRef, scenarioLoadState } = useScenarioPlayer(registry, selection);

  useScenarioMapSync({
    mapRef,
    mapReady,
    region,
    layers,
    scenario,
    playback,
    playerRef,
    reducedMotion,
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
    onLayersChange(nextLayers) {
      if (region) setLayerSelection({ regionSlug: region.slug, layers: nextLayers });
    },
  });

  const feedback =
    commandFeedback ??
    (urlMessages.length > 0 ? urlMessages.join(" ") : "テキストまたは音声で地図を操作できます。");

  return (
    <main className="atlas-shell">
      <div ref={containerRef} className="map-container" aria-label={`${region?.name.ja ?? "地域"}の歴史地図`} />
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
        {region && layers && <LayerControls region={region} layers={layers} onChangeLayer={(layerId, enabled) => {
          setLayerSelection({ regionSlug: region.slug, layers: { ...layers, [layerId]: enabled } });
        }} />}
        {region?.layer_ids.includes("sites") && <SiteLegend />}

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

      {scenario && playback && (
        <ScenarioPanel
          scenario={scenario}
          playback={playback}
          onClearSiteSelection={playbackControls.clearSiteSelection}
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
