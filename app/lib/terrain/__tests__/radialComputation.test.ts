import { describe, expect, it } from "vitest";

import { GRS80, vincentyDirect, vincentyInverse } from "../geodesy";
import { buildRadialSection, computeRadialRayStatistics, planRadialRay, radialSampleDistances } from "../radialComputation";
import { radialGeometryHash } from "../radialGeometryHash";
import { radialSectionOutputSchema } from "../radialOutputSchema";
import type { RadialSectionDefinition } from "../radialDefinitions";
import type { TerrainDataset } from "../terrainDatasets";

const dataset: TerrainDataset = {
  id: "gsi-dem10b",
  provider: "gsi",
  name: { ja: "DEM", en: "DEM" },
  resolution_m: 10,
  survey_period: { ja: "現代", en: "modern" },
  attribution: "国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成",
  license_url: "https://example.com/license",
  tile_urls: { png: "https://example.com/{z}/{x}/{y}.png", text: "https://example.com/{z}/{x}/{y}.txt" },
  png_zoom_range: { min: 14, max: 14 },
  text_zoom: 14,
  ellipsoid: GRS80,
};

function definition(overrides: Partial<RadialSectionDefinition> = {}): RadialSectionDefinition {
  return {
    slug: "test-radial",
    region_slug: "kamakura",
    name: { ja: "試験用全方位", en: "Test radial" },
    description: { ja: "試験用の説明", en: "Test description" },
    center: [139.555, 35.324],
    center_label: { ja: "中心", en: "Center" },
    azimuth_step_deg: 180,
    radius_m: 100,
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 50,
    marker_scenario_slug: "kamakura-natural-fortress",
    marker_site_slugs: ["marker-a"],
    ...overrides,
  };
}

describe("radial ray sampling", () => {
  it("中心から radius_m まで sampling_interval_m ごとに端点を含めて計画する", () => {
    expect(radialSampleDistances(100, 50)).toEqual([0, 50, 100]);
    expect(radialSampleDistances(110, 50)).toEqual([0, 50, 100, 110]);

    const ray = planRadialRay([139.555, 35.324], 100, 50, 90, GRS80);
    expect(ray).toHaveLength(3);
    expect(ray[0]).toMatchObject({ d_m: 0, lon: 139.555, lat: 35.324 });
    expect(ray[2].d_m).toBe(100);
    const inverse = vincentyInverse([139.555, 35.324], [ray[2].lon, ray[2].lat], GRS80);
    expect(inverse.distance_m).toBeCloseTo(100, 5);
    expect(inverse.initial_bearing_deg).toBeCloseTo(90, 5);
  });

  it("既知の 2 点について Vincenty の方位角と距離を計算する", () => {
    const flinders: [number, number] = [144 + 25 / 60 + 29.5244 / 3600, -(37 + 57 / 60 + 3.7203 / 3600)];
    const buninyong: [number, number] = [143 + 55 / 60 + 35.3839 / 3600, -(37 + 39 / 60 + 10.1561 / 3600)];
    const inverse = vincentyInverse(flinders, buninyong, GRS80);
    expect(inverse.distance_m).toBeCloseTo(54972.271, 2);
    expect(inverse.initial_bearing_deg).toBeCloseTo(306 + 52 / 60 + 5.37 / 3600, 4);
    const direct = vincentyDirect(flinders, inverse.distance_m, inverse.initial_bearing_deg, GRS80);
    expect(direct.lon).toBeCloseTo(buninyong[0], 7);
    expect(direct.lat).toBeCloseTo(buninyong[1], 7);
  });
});

describe("maximum elevation angle", () => {
  it("平地では最大仰角が 0 度になる", () => {
    const stats = computeRadialRayStatistics(
      [
        { d_m: 0, elev_m: 10 },
        { d_m: 50, elev_m: 10 },
        { d_m: 100, elev_m: 10 },
      ],
      10,
    );
    expect(stats.max_elevation_angle_deg).toBeCloseTo(0, 8);
    expect(stats.max_elevation_m).toBe(10);
  });

  it("一定の高さの壁では atan((h-h0)/d) を度で返す", () => {
    const stats = computeRadialRayStatistics(
      [
        { d_m: 0, elev_m: 10 },
        { d_m: 100, elev_m: 110 },
        { d_m: 200, elev_m: 110 },
      ],
      10,
    );
    expect(stats.max_elevation_angle_deg).toBeCloseTo((Math.atan(100 / 100) * 180) / Math.PI, 6);
    expect(stats.max_elevation_angle_d_m).toBe(100);
  });

  it("欠損を 0m とみなさず、有効な標高がなければ仰角は null にする", () => {
    const stats = computeRadialRayStatistics(
      [
        { d_m: 0, elev_m: 10 },
        { d_m: 50, elev_m: null },
        { d_m: 100, elev_m: null },
      ],
      10,
    );
    expect(stats.missing_sample_count).toBe(2);
    expect(stats.max_elevation_angle_deg).toBeNull();
    expect(stats.max_elevation_m).toBe(10);

    const allMissing = computeRadialRayStatistics(
      [
        { d_m: 0, elev_m: null },
        { d_m: 50, elev_m: null },
      ],
      10,
    );
    expect(allMissing.max_elevation_m).toBeNull();
    expect(allMissing.max_elevation_angle_deg).toBeNull();
  });
});

describe("buildRadialSection", () => {
  it("光線・marker の方位と距離・メタデータを zod 検証に通る形式で出力する", () => {
    const markerPoint = vincentyDirect([139.555, 35.324], 1000, 45, GRS80);
    const output = buildRadialSection({
      definition: definition(),
      dataset,
      accessedAt: "2026-12-15",
      sampleElevation: () => 20,
      markers: [
        {
          site_slug: "marker-a",
          name: "印A",
          site_type: "kiridoshi",
          lon: markerPoint.lon,
          lat: markerPoint.lat,
          publish_status: "draft",
        },
      ],
    });

    expect(output.rays).toHaveLength(2);
    expect(output.rays.map((ray) => ray.azimuth_deg)).toEqual([0, 180]);
    expect(output.rays[0].samples.map((sample) => sample.d_m)).toEqual([0, 50, 100]);
    expect(output.center_elevation_m).toBe(20);
    expect(output.algorithm_version).toBe("radial-v1");
    expect(output.interpolation).toBe("bilinear");
    expect(output.smoothing).toBe("none");
    expect(output.accessed_at).toBe("2026-12-15");
    expect(output.markers[0].azimuth_deg).toBeCloseTo(45, 3);
    expect(output.markers[0].distance_m).toBeCloseTo(1000, 3);
    expect(radialSectionOutputSchema.safeParse(output).success).toBe(true);
  });

  it("中心の標高が欠損なら生成エラーにする", () => {
    expect(() =>
      buildRadialSection({
        definition: definition(),
        dataset,
        accessedAt: "2026-12-15",
        sampleElevation: () => null,
        markers: [],
      }),
    ).toThrow(/中心.*標高|center.*elevation/i);
  });
});

describe("radial geometry hash", () => {
  it("定義と marker のシード座標から決定的なハッシュを作り、座標変更で変わる", () => {
    const markers = [{ site_slug: "marker-a", lon: 139.56, lat: 35.33 }];
    const first = radialGeometryHash(definition(), markers);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(radialGeometryHash(definition(), markers)).toBe(first);
    expect(radialGeometryHash(definition(), [{ site_slug: "marker-a", lon: 139.561, lat: 35.33 }])).not.toBe(first);
  });
});
