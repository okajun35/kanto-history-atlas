import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../../history/regions";
import { loadRouteSegmentCatalogFromSeedFiles } from "../seedRouteSegments";
import { validateTerrainDatasets } from "../terrainDatasets";
import { validateTerrainProfiles } from "../terrainProfiles";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for terrain tests");
const validRegions = regionValidation.data.regions;

function datasetInput() {
  return {
    datasets: [
      {
        id: "gsi-dem10b",
        provider: "gsi",
        name: { ja: "DEM10B", en: "DEM10B" },
        resolution_m: 10,
        survey_period: { ja: "地域により異なります", en: "Varies by area" },
        attribution: "国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成",
        license_url: "https://maps.gsi.go.jp/development/ichiran.html",
        tile_urls: {
          png: "https://cyberjapandata.gsi.go.jp/xyz/dem_png/{z}/{x}/{y}.png",
          text: "https://cyberjapandata.gsi.go.jp/xyz/dem/{z}/{x}/{y}.txt",
        },
        png_zoom_range: { min: 1, max: 14 },
        text_zoom: 14,
        ellipsoid: { name: "GRS80", semi_major_axis_m: 6378137, inverse_flattening: 298.257222101 },
      },
    ],
  };
}

function profileInput(overrides: Record<string, unknown> = {}) {
  return {
    slug: "kamakura-ew",
    region_slug: "kamakura",
    mode: "cross_section",
    road_slug: null,
    name: { ja: "鎌倉 東西断面", en: "Kamakura east-west section" },
    description: { ja: "地形を見るための暫定の分析線です。", en: "A provisional analytical line." },
    keywords: ["東西", "断面"],
    geometry: [
      [139.53, 35.322],
      [139.58, 35.322],
    ],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 10,
    ...overrides,
  };
}

function validateProfiles(profiles: unknown[]) {
  const datasets = validateTerrainDatasets(datasetInput());
  expect(datasets.ok).toBe(true);
  if (!datasets.ok) throw new Error("dataset fixture must be valid");
  return validateTerrainProfiles(
    { profiles },
    { regions: validRegions, datasets: datasets.data.datasets },
  );
}

describe("validateTerrainDatasets", () => {
  it("DEM10B のデータセット定義を受理する", () => {
    expect(validateTerrainDatasets(datasetInput())).toMatchObject({ ok: true, errors: [] });
  });

  it("実データ data/terrain/datasets.json を受理する", () => {
    const input: unknown = JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/terrain/datasets.json"), "utf8"));
    expect(validateTerrainDatasets(input)).toMatchObject({ ok: true, errors: [] });
  });
});

describe("validateTerrainProfiles", () => {
  it("cross_section の定義を受理する", () => {
    expect(validateProfiles([profileInput()])).toMatchObject({ ok: true, errors: [] });
  });

  it("slug の重複を拒否する", () => {
    const result = validateProfiles([profileInput(), profileInput()]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.some((error) => error.message.includes("重複"))).toBe(true);
  });

  it("未登録の地域・データセットを拒否する", () => {
    const badRegion = validateProfiles([profileInput({ region_slug: "missing" })]);
    expect(badRegion.ok).toBe(false);
    const badDataset = validateProfiles([profileInput({ dataset_id: "missing" })]);
    expect(badDataset.ok).toBe(false);
  });

  it("地域の max_bounds 外の頂点を拒否する", () => {
    const result = validateProfiles([
      profileInput({
        geometry: [
          [139.53, 35.322],
          [139.8, 35.322],
        ],
      }),
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.some((error) => error.message.includes("max_bounds"))).toBe(true);
  });

  it("サンプリング間隔がデータセット解像度未満なら拒否する", () => {
    const result = validateProfiles([profileInput({ sampling_interval_m: 5 })]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.some((error) => error.message.includes("sampling_interval_m"))).toBe(true);
  });

  it("cross_section はちょうど 2 地点を要求し、route には geometry を書けない", () => {
    const threePointCrossSection = validateProfiles([
      profileInput({
        geometry: [
          [139.53, 35.322],
          [139.55, 35.322],
          [139.58, 35.322],
        ],
      }),
    ]);
    expect(threePointCrossSection.ok).toBe(false);

    const route = validateProfiles([
      profileInput({
        slug: "future-route",
        mode: "route",
        road_slug: "future-road",
        sampling_interval_m: 20,
      }),
    ]);
    expect(route.ok).toBe(false);
    if (!route.ok) expect(route.errors.some((error) => error.path === "profiles[0].geometry" && error.message.includes("route"))).toBe(true);
  });

  it("実データ data/terrain/profiles.json を受理する", () => {
    const datasetJson: unknown = JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/terrain/datasets.json"), "utf8"));
    const datasets = validateTerrainDatasets(datasetJson);
    expect(datasets.ok).toBe(true);
    if (!datasets.ok) return;
    const input: unknown = JSON.parse(readFileSync(path.resolve(__dirname, "../../../data/terrain/profiles.json"), "utf8"));
    expect(
      validateTerrainProfiles(input, {
        regions: validRegions,
        datasets: datasets.data.datasets,
        routeSegments: loadRouteSegmentCatalogFromSeedFiles(path.resolve(__dirname, "../../../data/seed")),
      }),
    ).toMatchObject({
      ok: true,
      errors: [],
    });
  });
});
