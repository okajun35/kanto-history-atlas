import { describe, expect, it } from "vitest";

import {
  attributionsForLayers,
  createMapStyle,
  LAYER_IDS,
  MAP_LAYER_IDS,
} from "../layerCatalog";

describe("layerCatalog", () => {
  it("レイヤー ID のカタログを持ち、各地図レイヤーへ対応づける", () => {
    expect(LAYER_IDS).toEqual(["hillshade", "elevation-tint", "edo-coast", "edo-roads", "sites"]);
    expect(MAP_LAYER_IDS["edo-roads"]).toContain("edo-roads-line");
    expect(MAP_LAYER_IDS.sites).toContain("sites-hit");
  });

  it("江戸のレイヤーがない地域では江戸の GeoJSON source をスタイルに含めず、DEM 段彩も初期スタイルへ含めない", () => {
    const style = createMapStyle(["hillshade", "elevation-tint", "sites"]);
    expect(style.sources["gsi-pale"]).toBeDefined();
    expect(style.sources["gsi-hillshade"]).toBeDefined();
    expect(style.sources["gsi-relief"]).toBeUndefined();
    expect(style.sources["gsi-dem-relief"]).toBeUndefined();
    expect(style.sources.sites).toBeDefined();
    expect(style.sources["edo-coast"]).toBeUndefined();
    expect(style.sources["edo-roads"]).toBeUndefined();
    expect(style.layers.some((layer) => layer.id === "edo-coast-line")).toBe(false);
    expect(style.layers.some((layer) => layer.id === "elevation-tint")).toBe(false);
  });

  it("江戸湾向けには江戸の海岸線と街道を含める", () => {
    const style = createMapStyle(["hillshade", "edo-coast", "edo-roads", "sites"]);
    expect(style.sources["edo-coast"]).toMatchObject({ type: "geojson" });
    expect(style.sources["edo-roads"]).toMatchObject({ type: "geojson" });
    expect(style.layers.some((layer) => layer.id === "edo-coast-line")).toBe(true);
    expect(style.layers.some((layer) => layer.id === "edo-roads-line")).toBe(true);
  });

  it("地域で使うレイヤーの出典だけを返し、地理院タイルは常に含める", () => {
    const local = attributionsForLayers(["hillshade", "elevation-tint", "sites"]).join(" ");
    expect(local).toContain("地理院タイル");
    expect(local).not.toContain("江戸末期海岸線");
    expect(local).not.toContain("江戸主要街道");
    expect(local).not.toContain("加工して作成");

    const dem = attributionsForLayers(["hillshade", "elevation-tint", "sites"], { includeDem: true }).join(" ");
    expect(dem).toContain("国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成");

    const edo = attributionsForLayers(["hillshade", "edo-coast", "edo-roads", "sites"]).join(" ");
    expect(edo).toContain("地理院タイル");
    expect(edo).toContain("江戸末期海岸線");
    expect(edo).toContain("江戸主要街道");
  });
});
