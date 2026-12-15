import { describe, expect, it } from "vitest";

import {
  attributionsForLayers,
  createMapStyle,
  LAYER_IDS,
  MAP_LAYER_IDS,
} from "../layerCatalog";

describe("layerCatalog", () => {
  it("レイヤー ID のカタログを持ち、各地図レイヤーへ対応づける", () => {
    expect(LAYER_IDS).toEqual(["hillshade", "elevation-tint", "edo-coast", "edo-roads", "historical-roads", "profile-lines", "sites"]);
    expect(MAP_LAYER_IDS["edo-roads"]).toContain("edo-roads-line");
    expect(MAP_LAYER_IDS.sites).toContain("sites-hit");
    expect(MAP_LAYER_IDS["historical-roads"]).toContain("historical-roads-line-estimated");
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

  it("歴史街道レイヤーは 1 つの GeoJSON source と確実性ごとの線種レイヤーを持つ", () => {
    const style = createMapStyle(["hillshade", "historical-roads", "sites"]);
    expect(style.sources["historical-roads"]).toMatchObject({ type: "geojson" });
    const confirmed = style.layers.find((layer) => layer.id === "historical-roads-line-confirmed");
    const estimated = style.layers.find((layer) => layer.id === "historical-roads-line-estimated");
    const disputed = style.layers.find((layer) => layer.id === "historical-roads-line-disputed");
    expect(confirmed).toBeDefined();
    expect(estimated).toBeDefined();
    expect(disputed).toBeDefined();
    if (confirmed?.type !== "line" || estimated?.type !== "line" || disputed?.type !== "line") {
      throw new Error("historical road layers must be line layers");
    }
    expect(confirmed.paint?.["line-dasharray" as never]).toBeUndefined();
    expect(estimated.paint?.["line-dasharray" as never]).toBeDefined();
    expect(disputed.paint?.["line-dasharray" as never]).toBeDefined();
    expect(style.layers.some((layer) => layer.id === "historical-roads-label")).toBe(true);
  });


  it("断面の線レイヤーは細線・強調線・A/B と断面名のラベル・クリック用レイヤーを持つ", () => {
    const style = createMapStyle(["hillshade", "profile-lines", "sites"]);
    expect(style.sources["profile-lines"]).toMatchObject({ type: "geojson" });
    for (const layerId of [
      "profile-lines-hit",
      "profile-lines-line",
      "profile-lines-selected",
      "profile-lines-endpoints",
      "profile-lines-endpoint-labels",
      "profile-lines-name-labels",
    ]) {
      expect(style.layers.some((layer) => layer.id === layerId)).toBe(true);
    }
    const hit = style.layers.find((layer) => layer.id === "profile-lines-hit");
    if (hit?.type !== "line") throw new Error("profile-lines-hit must be a line layer");
    expect(hit.paint?.["line-width" as never]).toBe(18);
  });

  it("切通の記号は史跡の symbol 属性を使い、切通ラベル専用レイヤーはズーム制限を付けない", () => {
    const style = createMapStyle(["sites"]);
    const shape = style.layers.find((layer) => layer.id === "sites-shape");
    if (shape?.type !== "symbol") throw new Error("sites-shape must be a symbol layer");
    expect(shape.layout?.["text-field" as never]).toEqual(["get", "symbol"]);
    const kiridoshiLabel = style.layers.find((layer) => layer.id === "sites-kiridoshi-label");
    expect(kiridoshiLabel).toBeDefined();
    expect(kiridoshiLabel && "minzoom" in kiridoshiLabel ? kiridoshiLabel.minzoom : undefined).toBeUndefined();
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

    const historicalWithoutDataset = attributionsForLayers(["hillshade", "historical-roads", "sites"]).join(" ");
    expect(historicalWithoutDataset).not.toContain("江戸主要街道");
    const historicalWithDataset = attributionsForLayers(["hillshade", "historical-roads", "sites"], {
      includeHistoricalRoadDataset: true,
    }).join(" ");
    expect(historicalWithDataset).toContain("江戸主要街道");
  });
});
