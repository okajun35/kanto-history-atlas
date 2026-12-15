import { describe, expect, it } from "vitest";

import type { TerrainProfileOutput } from "../../terrain/profileOutputSchema";
import { chapterLayerVisibility } from "../../chapterDisplay";
import { buildProfileLinesFeatureCollection, PROFILE_LINES_LAYER_ID } from "../profileLines";
import { defaultLayerVisibility } from "../layerState";
import regionsJson from "../../../data/regions.json";
import { validateRegionRegistry } from "../../history/regions";

function profileFixture(): TerrainProfileOutput {
  return {
    slug: "test-profile",
    region_slug: "tokyo-bay",
    mode: "cross_section",
    road_slug: null,
    name: { ja: "試験用東西断面", en: "Test east west profile" },
    description: { ja: "説明", en: "Description" },
    keywords: ["test"],
    geometry: [
      [139.7, 35.3],
      [139.8, 35.3],
    ],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 100,
    slope_window_m: 200,
    dataset: {
      id: "gsi-dem10b",
      provider: "gsi",
      name: { ja: "DEM", en: "DEM" },
      resolution_m: 10,
      survey_period: { ja: "現代", en: "modern" },
      attribution: "出典: 国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成",
      license_url: "https://example.com/license",
      tile_urls: { png: "https://example.com/{z}/{x}/{y}.png", text: "https://example.com/{z}/{x}/{y}.txt" },
      png_zoom_range: { min: 14, max: 14 },
      text_zoom: 14,
      ellipsoid: { name: "GRS80", semi_major_axis_m: 6378137, inverse_flattening: 298.257222101 },
    },
    algorithm_version: "profile-v1",
    ellipsoid: { name: "GRS80", semi_major_axis_m: 6378137, inverse_flattening: 298.257222101 },
    interpolation: "bilinear",
    smoothing: "none",
    accessed_at: "2026-12-15",
    samples: [
      { d_m: 0, lon: 139.7, lat: 35.3, elev_m: 10 },
      { d_m: 500, lon: 139.75, lat: 35.3, elev_m: 20 },
      { d_m: 1000, lon: 139.8, lat: 35.3, elev_m: 10 },
    ],
    statistics: {
      total_length_m: 1000,
      max_elevation_m: 20,
      max_elevation_d_m: 500,
      min_elevation_m: 10,
      min_elevation_d_m: 0,
      relief_m: 10,
      start_elevation_m: 10,
      end_elevation_m: 10,
      cumulative_ascent_m: 10,
      cumulative_descent_m: 10,
      max_slope: null,
      missing_sample_count: 0,
      missing_ranges: [],
    },
  };
}

describe("profile line features", () => {
  it("断面ごとに細線、A/B 端点、断面名ラベルを GeoJSON にする", () => {
    const collection = buildProfileLinesFeatureCollection([profileFixture()], "test-profile");
    const kinds = collection.features.map((feature) => feature.properties.kind);
    expect(kinds).toEqual(expect.arrayContaining(["line", "endpoint", "endpoint", "name"]));
    const line = collection.features.find((feature) => feature.properties.kind === "line");
    expect(line?.geometry.type).toBe("LineString");
    expect(line?.properties).toMatchObject({ profile_slug: "test-profile", name_ja: "試験用東西断面", selected: true });
    const endpoints = collection.features.filter((feature) => feature.properties.kind === "endpoint");
    expect(endpoints.map((feature) => feature.properties.endpoint_label)).toEqual(["A", "B"]);
    const name = collection.features.find((feature) => feature.properties.kind === "name");
    expect(name?.geometry.type).toBe("Point");
    expect(name?.properties.label).toBe("試験用東西断面");
  });
});

describe("profile-lines layer visibility", () => {
  const validation = validateRegionRegistry(regionsJson);
  if (!validation.ok) throw new Error("regions must be valid");
  const kamakura = validation.data.regions.find((region) => region.slug === "kamakura");
  if (!kamakura) throw new Error("kamakura region missing");

  it("鎌倉・京都・箱根の layer_ids と既定レイヤーに profile-lines を含む", () => {
    for (const slug of ["kamakura", "kyoto", "hakone"]) {
      const region = validation.data.regions.find((candidate) => candidate.slug === slug);
      expect(region?.layer_ids).toContain(PROFILE_LINES_LAYER_ID);
      expect(defaultLayerVisibility(region ?? kamakura)[PROFILE_LINES_LAYER_ID]).toBe(true);
    }
  });

  it("章が profile-lines を挙げていなくても、章移動で断面の線を消さない", () => {
    const current = { ...defaultLayerVisibility(kamakura), [PROFILE_LINES_LAYER_ID]: true };
    const next = chapterLayerVisibility(current, ["hillshade", "sites"]) ?? current;
    expect(next.hillshade).toBe(true);
    expect(next.sites).toBe(true);
    expect(next[PROFILE_LINES_LAYER_ID]).toBe(true);
  });

  it("利用者が消した断面線は章移動でも消えたままにする", () => {
    const current = { ...defaultLayerVisibility(kamakura), [PROFILE_LINES_LAYER_ID]: false };
    const next = chapterLayerVisibility(current, ["hillshade", "sites"]) ?? current;
    expect(next[PROFILE_LINES_LAYER_ID]).toBe(false);
  });
});
