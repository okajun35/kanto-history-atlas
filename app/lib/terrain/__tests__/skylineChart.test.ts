import { describe, expect, it } from "vitest";

import { buildSkylineChartGeometry, summarizeRadialSection } from "../skylineChart";
import type { RadialSectionOutput } from "../radialOutputSchema";

function ray(azimuth: number, angle: number | null) {
  return {
    azimuth_deg: azimuth,
    samples: [],
    statistics: {
      max_elevation_m: angle === null ? null : 100,
      max_elevation_d_m: angle === null ? null : 1000,
      max_elevation_angle_deg: angle,
      max_elevation_angle_d_m: angle === null ? null : 1000,
      missing_sample_count: angle === null ? 10 : 0,
    },
  };
}

function radialFixture(): RadialSectionOutput {
  return {
    slug: "test-radial",
    region_slug: "kamakura",
    name: { ja: "試験用全方位", en: "Test radial" },
    description: { ja: "説明", en: "description" },
    center: [139.555, 35.324],
    center_label: { ja: "中心", en: "center" },
    azimuth_step_deg: 90,
    radius_m: 3000,
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 20,
    dataset: {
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
      ellipsoid: { name: "GRS80", semi_major_axis_m: 6378137, inverse_flattening: 298.257222101 },
    },
    accessed_at: "2026-12-15",
    algorithm_version: "radial-v1",
    ellipsoid: { name: "GRS80", semi_major_axis_m: 6378137, inverse_flattening: 298.257222101 },
    interpolation: "bilinear",
    smoothing: "none",
    center_elevation_m: 20,
    rays: [ray(0, 4), ray(90, 1), ray(180, null), ray(270, 2)],
    markers: [
      { site_slug: "a", name: "切通A", site_type: "kiridoshi", lon: 139.5, lat: 35.3, azimuth_deg: 10, distance_m: 1200 },
      { site_slug: "b", name: "切通B", site_type: "kiridoshi", lon: 139.5, lat: 35.3, azimuth_deg: 14, distance_m: 1400 },
      { site_slug: "c", name: "切通C", site_type: "kiridoshi", lon: 139.5, lat: 35.3, azimuth_deg: 18, distance_m: 1500 },
      { site_slug: "d", name: "切通D", site_type: "kiridoshi", lon: 139.5, lat: 35.3, azimuth_deg: 22, distance_m: 1600 },
    ],
    statistics: {
      ray_count: 4,
      highest_max_elevation_angle_deg: 4,
      highest_max_elevation_angle_azimuth_deg: 0,
      lowest_max_elevation_angle_deg: 1,
      lowest_max_elevation_angle_azimuth_deg: 90,
      missing_ray_azimuths_deg: [180],
    },
    geometry_hash: "abc",
  };
}

describe("skyline chart geometry", () => {
  it("横軸を北 0 度から北 360 度にし、欠損方位で線を切る", () => {
    const chart = buildSkylineChartGeometry(radialFixture().rays, 640, 240);
    expect(chart.xForAzimuth(0)).toBeCloseTo(chart.plotLeft, 5);
    expect(chart.xForAzimuth(360)).toBeCloseTo(chart.plotRight, 5);
    expect(chart.xForAzimuth(90)).toBeGreaterThan(chart.xForAzimuth(0));
    expect(chart.xForAzimuth(180)).toBeGreaterThan(chart.xForAzimuth(90));
    expect(chart.linePaths.length).toBeGreaterThanOrEqual(2);
    expect(chart.zeroY).toBeGreaterThan(chart.plotTop);
    expect(chart.zeroY).toBeLessThan(chart.plotBottom);
  });

  it("近い方位の marker 名を別の段に配置する", () => {
    const chart = buildSkylineChartGeometry(radialFixture().rays, 640, 240, radialFixture().markers);
    const a = chart.markers.find((marker) => marker.site_slug === "a");
    const b = chart.markers.find((marker) => marker.site_slug === "b");
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(a?.lane).not.toBe(b?.lane);
    expect(a?.symbol).toBe("∧");
    for (const marker of chart.markers) {
      expect(10 + marker.lane * 12 + 5).toBeLessThanOrEqual(chart.plotTop);
    }
  });
});

describe("radial accessible summary", () => {
  it("最高・最低の方位と欠損方位を読み上げ用に要約する", () => {
    const summary = summarizeRadialSection(radialFixture());
    expect(summary).toContain("最も高く見える方位は 0度（北）で、仰角は 4.0度です");
    expect(summary).toContain("最も低く見える方位は 90度（東）で、仰角は 1.0度です");
    expect(summary).toContain("180度（南）では有効な標高データがありません");
  });

  it("一部のサンプルが欠損する方位も読み上げ要約に含める", () => {
    const summary = summarizeRadialSection({
      statistics: {
        ray_count: 2,
        highest_max_elevation_angle_deg: 10,
        highest_max_elevation_angle_azimuth_deg: 90,
        lowest_max_elevation_angle_deg: 3,
        lowest_max_elevation_angle_azimuth_deg: 270,
        missing_ray_azimuths_deg: [],
      },
      rays: [
        {
          azimuth_deg: 90,
          samples: [],
          statistics: {
            max_elevation_m: 100,
            max_elevation_d_m: 1000,
            max_elevation_angle_deg: 10,
            max_elevation_angle_d_m: 1000,
            missing_sample_count: 0,
          },
        },
        {
          azimuth_deg: 210,
          samples: [],
          statistics: {
            max_elevation_m: 20,
            max_elevation_d_m: 1000,
            max_elevation_angle_deg: 3,
            max_elevation_angle_d_m: 1000,
            missing_sample_count: 12,
          },
        },
      ],
    });
    expect(summary).toContain("210度");
    expect(summary).toContain("一部の標高データが欠損");
  });

});
