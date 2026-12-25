import { describe, expect, it } from "vitest";

import {
  addSceneViewshedToMap,
  removeSceneViewshedFromMap,
  startSceneViewshedOverlay,
  SCENE_VIEWSHED_IMAGE_LAYER_ID,
  SCENE_VIEWSHED_IMAGE_SOURCE_ID,
  SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID,
  SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID,
  SCENE_VIEWSHED_OBSERVER_SOURCE_ID,
  sceneViewshedJsonUrl,
  type SceneViewshedMap,
} from "../sceneViewshed";

const validViewshed = {
  slug: "kamakura-ryozen",
  title: "霊山の頂",
  observer: [139.5312381, 35.3079636],
  observer_ground_m: 83.5,
  eye_height_m: 1.5,
  target_height_m: 1.5,
  dataset_id: "gsi-dem5a",
  zoom: 15,
  pixel_size_m: 3.9,
  coordinates: [
    [139.4824219, 35.3479657],
    [139.5922852, 35.3479657],
    [139.5922852, 35.2815007],
    [139.4824219, 35.2815007],
  ],
  note: "検証用の注記",
  generated_at: "2026-12-25",
};

type Call = { method: string; args: unknown[] };

class FakeMap implements SceneViewshedMap {
  readonly calls: Call[] = [];
  readonly layers = new Set<string>(["gsi-pale-layer", "hillshade", "historical-roads-hit", "sites-hit"]);
  readonly sources = new Set<string>();

  getSource(id: string): unknown {
    return this.sources.has(id) ? { id } : undefined;
  }

  addSource(id: string, source: unknown): void {
    this.calls.push({ method: "addSource", args: [id, source] });
    this.sources.add(id);
  }

  getLayer(id: string): unknown {
    return this.layers.has(id) ? { id } : undefined;
  }

  addLayer(layer: unknown, beforeId?: string): void {
    this.calls.push({ method: "addLayer", args: [layer, beforeId] });
    const id = (layer as { id?: string }).id;
    if (id) this.layers.add(id);
  }

  removeLayer(id: string): void {
    this.calls.push({ method: "removeLayer", args: [id] });
    this.layers.delete(id);
  }

  removeSource(id: string): void {
    this.calls.push({ method: "removeSource", args: [id] });
    this.sources.delete(id);
  }

  callsFor(method: string): Call[] {
    return this.calls.filter((call) => call.method === method);
  }
}

function jsonFetcher(value: unknown = validViewshed) {
  return async (url: string) => {
    expect(url).toBe(sceneViewshedJsonUrl("kamakura-ryozen"));
    return structuredClone(value);
  };
}

describe("scene viewshed overlay", () => {
  it("viewshed のコマで image source と raster layer、見る位置の印を足し、raster-opacity を 0.6 にする（見る位置の印は一番上に出す）", async () => {
    const map = new FakeMap();

    const added = await addSceneViewshedToMap(map, "kamakura-ryozen", jsonFetcher());

    expect(added).toBe(true);
    expect(map.calls.map((call) => call.method)).toEqual([
      "addSource",
      "addLayer",
      "addSource",
      "addLayer",
      "addLayer",
    ]);

    const [imageSourceId, imageSource] = map.callsFor("addSource")[0].args as [string, Record<string, unknown>];
    expect(imageSourceId).toBe(SCENE_VIEWSHED_IMAGE_SOURCE_ID);
    expect(imageSource).toMatchObject({
      type: "image",
      url: "/data/viewshed/kamakura-ryozen.png",
      coordinates: validViewshed.coordinates,
    });

    const [imageLayer, imageBeforeId] = map.callsFor("addLayer")[0].args as [Record<string, unknown>, string];
    expect(imageLayer).toMatchObject({
      id: SCENE_VIEWSHED_IMAGE_LAYER_ID,
      type: "raster",
      source: SCENE_VIEWSHED_IMAGE_SOURCE_ID,
      paint: { "raster-opacity": 0.6 },
    });
    expect(imageBeforeId).toBe("historical-roads-hit");

    const [observerSourceId, observerSource] = map.callsFor("addSource")[1].args as [string, Record<string, unknown>];
    expect(observerSourceId).toBe(SCENE_VIEWSHED_OBSERVER_SOURCE_ID);
    expect(observerSource).toMatchObject({ type: "geojson" });
    expect(JSON.stringify(observerSource)).toContain("139.5312381");
    expect(JSON.stringify(observerSource)).toContain("35.3079636");

    const [observerCircleLayer, observerCircleBeforeId] = map.callsFor("addLayer")[1].args as [Record<string, unknown>, string];
    expect(observerCircleLayer).toMatchObject({
      id: SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID,
      type: "circle",
      source: SCENE_VIEWSHED_OBSERVER_SOURCE_ID,
    });
    expect(JSON.stringify(observerCircleLayer)).toContain("circle-color");
    expect(observerCircleBeforeId).toBeUndefined();

    const [observerLabelLayer, observerLabelBeforeId] = map.callsFor("addLayer")[2].args as [Record<string, unknown>, string];
    expect(observerLabelLayer).toMatchObject({
      id: SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID,
      type: "symbol",
      source: SCENE_VIEWSHED_OBSERVER_SOURCE_ID,
    });
    expect(JSON.stringify(observerLabelLayer)).toContain("見る位置（霊山の頂）");
    expect(observerLabelBeforeId).toBeUndefined();
  });

  it("歴史街道レイヤーが無い地図では史跡の印の下に入る", async () => {
    const map = new FakeMap();
    map.layers.delete("historical-roads-hit");

    expect(await addSceneViewshedToMap(map, "kamakura-ryozen", jsonFetcher())).toBe(true);
    expect(map.callsFor("addLayer")[0].args[1]).toBe("sites-hit");
  });

  it("viewshed を外すときは layer を先に source より先に外す", async () => {
    const map = new FakeMap();
    expect(await addSceneViewshedToMap(map, "kamakura-ryozen", jsonFetcher())).toBe(true);
    map.calls.length = 0;

    removeSceneViewshedFromMap(map);

    expect(map.calls).toEqual([
      { method: "removeLayer", args: [SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID] },
      { method: "removeLayer", args: [SCENE_VIEWSHED_OBSERVER_CIRCLE_LAYER_ID] },
      { method: "removeLayer", args: [SCENE_VIEWSHED_IMAGE_LAYER_ID] },
      { method: "removeSource", args: [SCENE_VIEWSHED_OBSERVER_SOURCE_ID] },
      { method: "removeSource", args: [SCENE_VIEWSHED_IMAGE_SOURCE_ID] },
    ]);
  });

  it("JSON の読み込みに失敗したら source と layer を足さない", async () => {
    const map = new FakeMap();

    const added = await addSceneViewshedToMap(map, "kamakura-ryozen", async () => {
      throw new Error("network failure");
    });

    expect(added).toBe(false);
    expect(map.calls).toEqual([]);
  });

  it("コマが変わったときの cleanup で overlay を外す", async () => {
    const map = new FakeMap();
    const session = startSceneViewshedOverlay(map, "kamakura-ryozen", jsonFetcher());
    expect(await session.done).toBe(true);
    map.calls.length = 0;

    session.cancel();

    expect(map.calls.map((call) => call.method)).toEqual([
      "removeLayer",
      "removeLayer",
      "removeLayer",
      "removeSource",
      "removeSource",
    ]);
    expect(map.sources.has(SCENE_VIEWSHED_IMAGE_SOURCE_ID)).toBe(false);
    expect(map.layers.has(SCENE_VIEWSHED_IMAGE_LAYER_ID)).toBe(false);
  });

  it("シーンを閉じたときの cleanup でも overlay を外す", async () => {
    const map = new FakeMap();
    const session = startSceneViewshedOverlay(map, "kamakura-ryozen", jsonFetcher());
    expect(await session.done).toBe(true);

    session.cancel();

    expect(map.sources.has(SCENE_VIEWSHED_IMAGE_SOURCE_ID)).toBe(false);
    expect(map.sources.has(SCENE_VIEWSHED_OBSERVER_SOURCE_ID)).toBe(false);
    expect(map.layers.has(SCENE_VIEWSHED_OBSERVER_LABEL_LAYER_ID)).toBe(false);
  });

  it("古い読み込みが後から終わっても新しい overlay を消さない", async () => {
    const map = new FakeMap();
    let resolveOldFetch!: (value: unknown) => void;
    const oldSession = startSceneViewshedOverlay(
      map,
      "kamakura-ryozen",
      () => new Promise((resolve) => {
        resolveOldFetch = resolve;
      }),
    );
    oldSession.cancel();
    const newSession = startSceneViewshedOverlay(map, "kamakura-ryozen", jsonFetcher());
    expect(await newSession.done).toBe(true);
    const callsAfterNewOverlay = map.calls.length;

    resolveOldFetch(structuredClone(validViewshed));
    expect(await oldSession.done).toBe(false);

    expect(map.calls).toHaveLength(callsAfterNewOverlay);
    expect(map.sources.has(SCENE_VIEWSHED_IMAGE_SOURCE_ID)).toBe(true);
    expect(map.layers.has(SCENE_VIEWSHED_IMAGE_LAYER_ID)).toBe(true);
    newSession.cancel();
  });

  it("スキーマに合わない JSON や slug の違う JSON では source と layer を足さない", async () => {
    const invalidMap = new FakeMap();
    expect(await addSceneViewshedToMap(invalidMap, "kamakura-ryozen", jsonFetcher({ ...validViewshed, eye_height_m: 0 }))).toBe(false);
    expect(invalidMap.calls).toEqual([]);

    const mismatchMap = new FakeMap();
    expect(await addSceneViewshedToMap(mismatchMap, "kamakura-ryozen", jsonFetcher({ ...validViewshed, slug: "other-slug" }))).toBe(false);
    expect(mismatchMap.calls).toEqual([]);
  });
});
