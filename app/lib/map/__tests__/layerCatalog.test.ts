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

  it("江戸のレイヤーがない地域では江戸の GeoJSON source をスタイルに含めない", () => {
    const style = createMapStyle(["hillshade", "elevation-tint", "sites"]);
    expect(style.sources["gsi-pale"]).toBeDefined();
    expect(style.sources["gsi-hillshade"]).toBeDefined();
    expect(style.sources["gsi-relief"]).toBeDefined();
    expect(style.sources.sites).toBeDefined();
    expect(style.sources["edo-coast"]).toBeUndefined();
    expect(style.sources["edo-roads"]).toBeUndefined();
    expect(style.layers.some((layer) => layer.id === "edo-coast-line")).toBe(false);
  });

  it("標高段彩を陰影起伏の下に重ねる", () => {
    const style = createMapStyle(["hillshade", "elevation-tint", "sites"]);
    const ids = style.layers.map((layer) => layer.id);
    expect(ids.indexOf("elevation-tint")).toBeGreaterThan(ids.indexOf("gsi-pale-layer"));
    expect(ids.indexOf("elevation-tint")).toBeLessThan(ids.indexOf("hillshade"));
    const tint = style.layers.find((layer) => layer.id === "elevation-tint");
    expect(tint).toMatchObject({ type: "raster", source: "gsi-relief" });
    if (tint?.type === "raster") {
      expect(tint.paint?.["raster-opacity"]).toBeGreaterThanOrEqual(0.4);
      expect(tint.paint?.["raster-opacity"]).toBeLessThanOrEqual(0.5);
    }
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

    const edo = attributionsForLayers(["hillshade", "edo-coast", "edo-roads", "sites"]).join(" ");
    expect(edo).toContain("地理院タイル");
    expect(edo).toContain("江戸末期海岸線");
    expect(edo).toContain("江戸主要街道");
  });
});
