import type { FeatureCollection, Point } from "geojson";

import { viewshedDataSchema, type ViewshedData } from "./terrain/viewshedSchema";

export const SCENE_VIEWSHED_IMAGE_SOURCE_ID = "scene-viewshed-image";
export const SCENE_VIEWSHED_IMAGE_LAYER_ID = "scene-viewshed-image";
export const SCENE_VIEWSHED_OBSERVER_SOURCE_ID = "scene-viewshed-observer";
export const SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID = "scene-viewshed-observer-circle";
export const SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID = "scene-viewshed-observer-label";

const OBSERVER_BLUE = "#2563eb";

const BEFORE_LAYER_CANDIDATES = [
  "edo-coast-line",
  "edo-roads-line",
  "edo-roads-label",
  "historical-roads-hit",
  "profile-lines-hit",
  "scene-movement-line-casing",
  "sites-hit",
] as const;

export interface SceneViewshedMap {
  getSource(id: string): unknown;
  addSource(id: string, source: unknown): void;
  getLayer(id: string): unknown;
  addLayer(layer: unknown, beforeId?: string): void;
  removeLayer(id: string): void;
  removeSource(id: string): void;
}

export type SceneViewshedFetchJson = (url: string) => Promise<unknown>;

export function sceneViewshedJsonUrl(slug: string): string {
  return `/data/viewshed/${slug}.json`;
}

export function sceneViewshedImageUrl(slug: string): string {
  return `/data/viewshed/${slug}.png`;
}

export async function fetchSceneViewshedData(slug: string, fetchJson: SceneViewshedFetchJson): Promise<ViewshedData | null> {
  try {
    const parsed = viewshedDataSchema.safeParse(await fetchJson(sceneViewshedJsonUrl(slug)));
    if (!parsed.success || parsed.data.slug !== slug) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function sceneViewshedBeforeLayerId(map: SceneViewshedMap): string | undefined {
  return BEFORE_LAYER_CANDIDATES.find((layerId) => map.getLayer(layerId));
}

function observerFeatureCollection(data: ViewshedData): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: { type: "Point", coordinates: [...data.observer] },
        properties: {},
      },
    ],
  };
}

export function addSceneViewshedLayers(map: SceneViewshedMap, data: ViewshedData): void {
  const beforeId = sceneViewshedBeforeLayerId(map);
  if (!map.getSource(SCENE_VIEWSHED_IMAGE_SOURCE_ID)) {
    map.addSource(SCENE_VIEWSHED_IMAGE_SOURCE_ID, {
      type: "image",
      url: sceneViewshedImageUrl(data.slug),
      coordinates: data.coordinates,
    });
  }
  if (!map.getLayer(SCENE_VIEWSHED_IMAGE_LAYER_ID)) {
    map.addLayer(
      {
        id: SCENE_VIEWSHED_IMAGE_LAYER_ID,
        type: "raster",
        source: SCENE_VIEWSHED_IMAGE_SOURCE_ID,
        paint: { "raster-opacity": 0.6 },
      },
      beforeId,
    );
  }

  if (!map.getSource(SCENE_VIEWSHED_OBSERVER_SOURCE_ID)) {
    map.addSource(SCENE_VIEWSHED_OBSERVER_SOURCE_ID, {
      type: "geojson",
      data: observerFeatureCollection(data),
    });
  }
  // 見る位置はこのコマの主役なので、断面の端点や史跡の印より上に出す（beforeId を付けない）。
  if (!map.getLayer(SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID)) {
    map.addLayer({
      id: SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID,
      type: "circle",
      source: SCENE_VIEWSHED_OBSERVER_SOURCE_ID,
      paint: {
        "circle-radius": 6,
        "circle-color": OBSERVER_BLUE,
        "circle-stroke-color": "#fffefa",
        "circle-stroke-width": 2,
        "circle-opacity": 0.95,
      },
    });
  }
  if (!map.getLayer(SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID)) {
    map.addLayer({
      id: SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID,
      type: "symbol",
      source: SCENE_VIEWSHED_OBSERVER_SOURCE_ID,
      layout: {
        "text-field": `見る位置（${data.title}）`,
        "text-font": ["NotoSansCJKjp-Regular"],
        "text-size": 13,
        "text-max-width": 20,
        "text-offset": [-0.6, -0.6],
        "text-anchor": "bottom-right",
        "text-allow-overlap": true,
      },
      paint: {
        "text-color": OBSERVER_BLUE,
        "text-halo-color": "#fffefa",
        "text-halo-width": 2,
      },
    });
  }
}

export async function addSceneViewshedToMap(
  map: SceneViewshedMap,
  slug: string,
  fetchJson: SceneViewshedFetchJson,
): Promise<boolean> {
  const data = await fetchSceneViewshedData(slug, fetchJson);
  if (!data) return false;
  addSceneViewshedLayers(map, data);
  return true;
}

export function removeSceneViewshedFromMap(map: SceneViewshedMap): void {
  if (map.getLayer(SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID)) map.removeLayer(SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID);
  if (map.getLayer(SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID)) map.removeLayer(SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID);
  if (map.getLayer(SCENE_VIEWSHED_IMAGE_LAYER_ID)) map.removeLayer(SCENE_VIEWSHED_IMAGE_LAYER_ID);
  if (map.getSource(SCENE_VIEWSHED_OBSERVER_SOURCE_ID)) map.removeSource(SCENE_VIEWSHED_OBSERVER_SOURCE_ID);
  if (map.getSource(SCENE_VIEWSHED_IMAGE_SOURCE_ID)) map.removeSource(SCENE_VIEWSHED_IMAGE_SOURCE_ID);
}

const overlayOwners = new WeakMap<SceneViewshedMap, symbol>();

export interface SceneViewshedOverlaySession {
  done: Promise<boolean>;
  cancel(): void;
}

export function startSceneViewshedOverlay(
  map: SceneViewshedMap,
  slug: string,
  fetchJson: SceneViewshedFetchJson,
  onFailure?: () => void,
): SceneViewshedOverlaySession {
  const owner = Symbol(slug);
  overlayOwners.set(map, owner);
  removeSceneViewshedFromMap(map);
  let cancelled = false;

  const done = (async () => {
    const data = await fetchSceneViewshedData(slug, fetchJson);
    if (!data) {
      if (!cancelled && overlayOwners.get(map) === owner) onFailure?.();
      return false;
    }
    if (cancelled || overlayOwners.get(map) !== owner) return false;
    addSceneViewshedLayers(map, data);
    return true;
  })();

  return {
    done,
    cancel() {
      cancelled = true;
      if (overlayOwners.get(map) !== owner) return;
      overlayOwners.delete(map);
      removeSceneViewshedFromMap(map);
    },
  };
}
