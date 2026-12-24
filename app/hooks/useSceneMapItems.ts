"use client";

import { useEffect, type RefObject } from "react";
import type { FeatureCollection } from "geojson";
import { Marker, type GeoJSONSource, type Map as MapLibreMap } from "maplibre-gl";

import { currentSceneBeat, type ChapterSceneState } from "@/lib/chapterScene";
import {
  buildMovementArrowFeatureCollection,
  buildMovementLabelFeatureCollection,
  buildMovementLineFeatureCollection,
  unitBadgeParts,
} from "@/lib/sceneMapItems";
import type { ScenarioPlaybackState } from "@/lib/scenarioPlayer";
import type { SceneMapBattle, SceneMapMovement, SceneMapUnit } from "@/lib/seed/schema";

const EMPTY_MOVEMENTS: readonly SceneMapMovement[] = [];
const MOVEMENT_LINE_SOURCE_ID = "scene-movement-lines";
const MOVEMENT_ARROW_SOURCE_ID = "scene-movement-arrows";
const MOVEMENT_LABEL_SOURCE_ID = "scene-movement-labels";
const MOVEMENT_ANIMATION_MS = 1500;

const ATTACKER_COLOR = "#b63226";
const DEFENDER_COLOR = "#285b8f";

function emptyFeatureCollection(): FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function addLayerBeforeSites(map: MapLibreMap, layer: Parameters<MapLibreMap["addLayer"]>[0]): void {
  map.addLayer(layer, map.getLayer("sites-hit") ? "sites-hit" : undefined);
}

function ensureSceneMapItemLayers(map: MapLibreMap): void {
  if (!map.getSource(MOVEMENT_LINE_SOURCE_ID)) {
    map.addSource(MOVEMENT_LINE_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }
  if (!map.getSource(MOVEMENT_ARROW_SOURCE_ID)) {
    map.addSource(MOVEMENT_ARROW_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }
  if (!map.getSource(MOVEMENT_LABEL_SOURCE_ID)) {
    map.addSource(MOVEMENT_LABEL_SOURCE_ID, { type: "geojson", data: emptyFeatureCollection() });
  }

  if (!map.getLayer("scene-movement-line-casing")) {
    addLayerBeforeSites(map, {
      id: "scene-movement-line-casing",
      type: "line",
      source: MOVEMENT_LINE_SOURCE_ID,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": "#fffefa",
        "line-width": 6.4,
        "line-opacity": 0.78,
      },
    });
  }
  if (!map.getLayer("scene-movement-line-attacker")) {
    addLayerBeforeSites(map, {
      id: "scene-movement-line-attacker",
      type: "line",
      source: MOVEMENT_LINE_SOURCE_ID,
      filter: ["==", ["get", "side"], "attacker"],
      layout: { "line-cap": "butt", "line-join": "round" },
      paint: {
        "line-color": ATTACKER_COLOR,
        "line-width": 3.4,
        "line-opacity": 0.92,
        "line-dasharray": [2.2, 1.1],
      },
    });
  }
  if (!map.getLayer("scene-movement-line-defender")) {
    addLayerBeforeSites(map, {
      id: "scene-movement-line-defender",
      type: "line",
      source: MOVEMENT_LINE_SOURCE_ID,
      filter: ["==", ["get", "side"], "defender"],
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": DEFENDER_COLOR,
        "line-width": 2.5,
        "line-opacity": 0.94,
        "line-dasharray": [0.55, 1.35],
      },
    });
  }
  if (!map.getLayer("scene-movement-arrows")) {
    addLayerBeforeSites(map, {
      id: "scene-movement-arrows",
      type: "fill",
      source: MOVEMENT_ARROW_SOURCE_ID,
      paint: {
        "fill-color": ["match", ["get", "side"], "attacker", ATTACKER_COLOR, DEFENDER_COLOR],
        "fill-opacity": 0.94,
        "fill-outline-color": "#fffefa",
      },
    });
  }
  if (!map.getLayer("scene-movement-labels")) {
    addLayerBeforeSites(map, {
      id: "scene-movement-labels",
      type: "symbol",
      source: MOVEMENT_LABEL_SOURCE_ID,
      layout: {
        "text-field": ["get", "display_label"],
        "text-font": ["NotoSansCJKjp-Regular"],
        "text-size": 11.5,
        "text-offset": [0, -0.9],
        "text-anchor": "bottom",
        "text-max-width": 12,
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": ["match", ["get", "side"], "attacker", ATTACKER_COLOR, DEFENDER_COLOR],
        "text-halo-color": "#fffefa",
        "text-halo-width": 1.8,
      },
    });
  }
}

function setMovementData(map: MapLibreMap, movements: Parameters<typeof buildMovementLineFeatureCollection>[0], progress: number): void {
  (map.getSource(MOVEMENT_LINE_SOURCE_ID) as GeoJSONSource | undefined)?.setData(buildMovementLineFeatureCollection(movements, progress));
  (map.getSource(MOVEMENT_ARROW_SOURCE_ID) as GeoJSONSource | undefined)?.setData(buildMovementArrowFeatureCollection(movements, progress));
  (map.getSource(MOVEMENT_LABEL_SOURCE_ID) as GeoJSONSource | undefined)?.setData(buildMovementLabelFeatureCollection(movements, progress));
}

function createUnitMarkerElement(unit: SceneMapUnit): HTMLElement {
  const element = document.createElement("div");
  element.className = `scene-unit-marker scene-unit-${unit.side} scene-unit-state-${unit.state}`;
  element.setAttribute("aria-hidden", "true");

  const content = document.createElement("div");
  content.className = "scene-unit-content";
  const parts = unitBadgeParts(unit);

  const symbol = document.createElement("span");
  symbol.className = "scene-unit-state-symbol";
  symbol.textContent = parts.stateSymbol;
  content.append(symbol);

  const side = document.createElement("span");
  side.className = "scene-unit-side";
  side.textContent = parts.sideLabel;
  content.append(side);

  const name = document.createElement("strong");
  name.className = "scene-unit-name";
  name.textContent = parts.name;
  content.append(name);

  if (parts.strength !== undefined) {
    const strength = document.createElement("span");
    strength.className = "scene-unit-strength";
    strength.textContent = parts.strength;
    content.append(strength);
  }

  const state = document.createElement("span");
  state.className = "scene-unit-state";
  state.textContent = parts.stateLabel;
  content.append(state);

  element.append(content);
  return element;
}

function appendSvgLine(svg: SVGSVGElement, x1: number, y1: number, x2: number, y2: number, className: string): void {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", String(x1));
  line.setAttribute("y1", String(y1));
  line.setAttribute("x2", String(x2));
  line.setAttribute("y2", String(y2));
  line.setAttribute("class", className);
  svg.append(line);
}

function createBattleMarkerElement(battle: SceneMapBattle): HTMLElement {
  const element = document.createElement("div");
  element.className = "scene-battle-marker";
  element.setAttribute("aria-hidden", "true");

  const content = document.createElement("div");
  content.className = "scene-battle-content";

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("class", "scene-battle-icon");
  appendSvgLine(svg, 5, 4, 18, 17, "scene-battle-blade");
  appendSvgLine(svg, 19, 4, 6, 17, "scene-battle-blade");
  appendSvgLine(svg, 4, 7, 8, 3.8, "scene-battle-guard");
  appendSvgLine(svg, 20, 7, 16, 3.8, "scene-battle-guard");
  appendSvgLine(svg, 3.5, 2.5, 5.8, 4.8, "scene-battle-hilt");
  appendSvgLine(svg, 20.5, 2.5, 18.2, 4.8, "scene-battle-hilt");
  content.append(svg);

  if (battle.label !== undefined) {
    const label = document.createElement("span");
    label.className = "scene-battle-label";
    label.textContent = battle.label;
    content.append(label);
  }

  element.append(content);
  return element;
}

interface UseSceneMapItemsOptions {
  mapRef: RefObject<MapLibreMap | null>;
  mapReady: boolean;
  playback: ScenarioPlaybackState | null;
  sceneState: ChapterSceneState | null;
  reducedMotion: boolean;
}

export function useSceneMapItems({ mapRef, mapReady, playback, sceneState, reducedMotion }: UseSceneMapItemsOptions): void {
  const currentStep = playback?.currentStep ?? null;
  const beat = currentStep && sceneState ? currentSceneBeat(currentStep, sceneState) : null;
  const movements = beat?.map_items?.movements ?? EMPTY_MOVEMENTS;

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map) return;
    if (movements.length === 0) {
      if (map.getSource(MOVEMENT_LINE_SOURCE_ID)) setMovementData(map, [], 1);
      return;
    }

    ensureSceneMapItemLayers(map);
    if (reducedMotion) {
      setMovementData(map, movements, 1);
      return;
    }

    let animationFrame = 0;
    const startedAt = performance.now();
    const draw = () => {
      const progress = Math.min(1, (performance.now() - startedAt) / MOVEMENT_ANIMATION_MS);
      setMovementData(map, movements, progress);
      if (progress < 1) animationFrame = requestAnimationFrame(draw);
    };
    animationFrame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animationFrame);
  }, [mapReady, mapRef, movements, reducedMotion]);

  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !beat?.map_items) return;

    const markers: Marker[] = [];
    for (const unit of beat.map_items.units ?? []) {
      markers.push(
        new Marker({
          element: createUnitMarkerElement(unit),
          anchor: "bottom",
          offset: [0, -8],
          pitchAlignment: "viewport",
          rotationAlignment: "viewport",
          subpixelPositioning: true,
          opacity: unit.state === "defeated" ? 0.46 : 1,
          opacityWhenCovered: 0.28,
        })
          .setLngLat(unit.coordinates)
          .addTo(map),
      );
    }
    for (const battle of beat.map_items.battles ?? []) {
      markers.push(
        new Marker({
          element: createBattleMarkerElement(battle),
          anchor: "center",
          pitchAlignment: "viewport",
          rotationAlignment: "viewport",
          subpixelPositioning: true,
          opacityWhenCovered: 0.24,
        })
          .setLngLat(battle.coordinates)
          .addTo(map),
      );
    }

    return () => {
      for (const marker of markers) marker.remove();
    };
  }, [beat, mapReady, mapRef]);
}
