import { describe, expect, it } from "vitest";

import { GRS80 } from "../geodesy";
import { terrainDatasetDetailRows } from "../datasetMetadata";
import type { TerrainDataset } from "../terrainDatasets";

const baseDataset: TerrainDataset = {
  id: "gsi-dem10b",
  provider: "gsi",
  name: { ja: "DEM10B", en: "DEM10B" },
  resolution_m: 10,
  survey_period: { ja: "地域により異なります", en: "Varies by area" },
  attribution: "国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成",
  license_url: "https://maps.gsi.go.jp/development/ichiran.html",
  tile_urls: {
    png: "https://example.com/{z}/{x}/{y}.png",
    text: "https://example.com/{z}/{x}/{y}.txt",
  },
  png_zoom_range: { min: 1, max: 14 },
  text_zoom: 14,
  ellipsoid: GRS80,
};

describe("terrainDatasetDetailRows", () => {
  it("DEM 名・解像度・測量時期を返し、任意の計測方法と高さ精度はある時だけ返す", () => {
    expect(terrainDatasetDetailRows(baseDataset, "gsi-dem10b")).toEqual([
      { label: "DEM", value: "DEM10B（ID: gsi-dem10b）" },
      { label: "解像度", value: "10 m" },
      { label: "測量時期", value: "地域により異なります" },
    ]);

    const dem5a: TerrainDataset = {
      ...baseDataset,
      id: "gsi-dem5a",
      name: { ja: "DEM5A", en: "DEM5A" },
      resolution_m: 5,
      measurement_method: { ja: "航空レーザ測量", en: "Airborne laser survey" },
      vertical_accuracy: { ja: "標準偏差0.3 m以内（格子内に航空レーザ計測点がない場合は2.0 m以内）", en: "standard deviation within 0.3 m / 2.0 m" },
    };
    expect(terrainDatasetDetailRows(dem5a, "gsi-dem5a")).toEqual([
      { label: "DEM", value: "DEM5A（ID: gsi-dem5a）" },
      { label: "解像度", value: "5 m" },
      { label: "測量時期", value: "地域により異なります" },
      { label: "計測方法", value: "航空レーザ測量" },
      { label: "高さ精度", value: "標準偏差0.3 m以内（格子内に航空レーザ計測点がない場合は2.0 m以内）" },
    ]);
  });
});
