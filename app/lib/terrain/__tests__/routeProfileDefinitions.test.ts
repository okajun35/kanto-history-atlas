import { describe, expect, it } from "vitest";

import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../../history/regions";
import type { RouteSegmentCatalogEntry } from "../routeSegments";
import { validateTerrainDatasets } from "../terrainDatasets";
import { routeCatalogEntry, routeProfileInput } from "./routeFixtures";
import { validateTerrainProfiles } from "../terrainProfiles";

const regionValidation = validateRegionRegistry(regionsJson);
if (!regionValidation.ok) throw new Error("regions.json must be valid for route profile tests");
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

function crossSectionInput(overrides: Record<string, unknown> = {}) {
  return {
    slug: "test-cross-section",
    region_slug: "hakone",
    mode: "cross_section",
    road_slug: null,
    name: { ja: "テスト用の直線断面", en: "Test cross section" },
    description: { ja: "検証用の直線断面です。", en: "A test cross section." },
    keywords: ["テスト断面"],
    geometry: [
      [139.1, 35.2],
      [139.12, 35.2],
    ],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 20,
    ...overrides,
  };
}

function validateProfiles(profiles: unknown[], routeSegments: RouteSegmentCatalogEntry[] = [routeCatalogEntry()]) {
  const datasets = validateTerrainDatasets(datasetInput());
  expect(datasets.ok).toBe(true);
  if (!datasets.ok) throw new Error("dataset fixture must be valid");
  return validateTerrainProfiles(
    { profiles },
    { regions: validRegions, datasets: datasets.data.datasets, routeSegments },
  );
}

function expectError(result: ReturnType<typeof validateProfiles>, pathPart: string, messagePart: string) {
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(
      result.errors.some((error) => error.path.includes(pathPart) && error.message.includes(messagePart)),
      JSON.stringify(result.errors),
    ).toBe(true);
  }
}

describe("validateTerrainProfiles route definitions", () => {
  it("区間参照・reverse・endpoints を持つ route 定義を受理する", () => {
    expect(validateProfiles([routeProfileInput()])).toMatchObject({ ok: true, errors: [] });
  });

  it("route に geometry を書いたら拒否する", () => {
    const result = validateProfiles([
      routeProfileInput({
        geometry: [
          [139.1, 35.2],
          [139.12, 35.2],
        ],
      }),
    ]);
    expectError(result, "geometry", "route");
  });

  it.each(["scenario_slug", "segment_id", "endpoints"] as const)("route の必須項目 %s が無ければ拒否する", (key) => {
    const input = routeProfileInput();
    delete (input as Record<string, unknown>)[key];
    const result = validateProfiles([input]);
    expectError(result, key, "route");
  });

  it("route の road_slug は null にできない", () => {
    const result = validateProfiles([routeProfileInput({ road_slug: null })]);
    expectError(result, "road_slug", "route");
  });
  it("route の road_slug が無ければ日本語の必須エラーを返す", () => {
    const input = routeProfileInput();
    delete (input as Record<string, unknown>).road_slug;
    const result = validateProfiles([input]);
    expectError(result, "road_slug", "必須項目");
  });


  it("cross_section では route 用の項目を書けない", () => {
    for (const [key, value] of [
      ["scenario_slug", "test-scenario"],
      ["segment_id", "main-segment"],
      ["reverse", true],
      ["endpoints", { start: { ja: "始", en: "start" }, end: { ja: "終", en: "end" } }],
      ["road_slug", "test-road"],
    ] as const) {
      const result = validateProfiles([crossSectionInput({ [key]: value })]);
      expectError(result, key, "cross_section");
    }
  });

  it("シナリオ・道・区間の参照が無ければ拒否する", () => {
    expectError(validateProfiles([routeProfileInput({ scenario_slug: "missing-scenario" })]), "scenario_slug", "存在しません");
    expectError(validateProfiles([routeProfileInput({ road_slug: "missing-road" })]), "road_slug", "存在しません");
    expectError(validateProfiles([routeProfileInput({ segment_id: "missing-segment" })]), "segment_id", "存在しません");
  });

  it("道のシナリオの地域と region_slug が違えば拒否する", () => {
    const result = validateProfiles(
      [routeProfileInput()],
      [routeCatalogEntry({ scenario_region_slug: "kamakura" })],
    );
    expectError(result, "region_slug", "地域");
  });

  it("区間座標が地域の max_bounds 外なら拒否する", () => {
    const result = validateProfiles(
      [routeProfileInput()],
      [
        routeCatalogEntry({
          coordinates: [
            [139.1, 35.2],
            [140.0, 36.0],
          ],
        }),
      ],
    );
    expectError(result, "coordinates", "max_bounds");
  });

  it("シナリオや道が draft でも定義の検証は通す", () => {
    const result = validateProfiles(
      [routeProfileInput()],
      [routeCatalogEntry({ scenario_publish_status: "draft", road_publish_status: "draft" })],
    );
    expect(result).toMatchObject({ ok: true, errors: [] });
  });
});
