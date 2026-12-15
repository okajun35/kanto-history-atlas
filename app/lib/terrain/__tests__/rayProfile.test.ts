import { describe, expect, it } from "vitest";

import { terrainProfileForRadialRay } from "../rayProfile";
import { terrainProfileOutputSchema } from "../profileOutputSchema";
import type { RadialSectionOutput } from "../radialOutputSchema";

function radialFixture(): RadialSectionOutput {
  return {
    slug: "test-radial",
    region_slug: "kamakura",
    name: { ja: "試験用全方位", en: "Test radial" },
    description: { ja: "説明", en: "description" },
    center: [139.555, 35.324],
    center_label: { ja: "中心", en: "center" },
    azimuth_step_deg: 90,
    radius_m: 100,
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 50,
    dataset: {
      id: "gsi-dem10b",
      provider: "gsi",
      name: { ja: "DEM", en: "DEM" },
      resolution_m: 10,
      survey_period: { ja: "現代", en: "modern" },
      attribution: "attribution",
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
    rays: [
      {
        azimuth_deg: 90,
        samples: [
          { d_m: 0, lon: 139.555, lat: 35.324, elev_m: 20 },
          { d_m: 50, lon: 139.556, lat: 35.324, elev_m: 30 },
          { d_m: 100, lon: 139.557, lat: 35.324, elev_m: null },
        ],
        statistics: {
          max_elevation_m: 30,
          max_elevation_d_m: 50,
          max_elevation_angle_deg: 11.309932,
          max_elevation_angle_d_m: 50,
          missing_sample_count: 1,
        },
      },
    ],
    markers: [],
    statistics: {
      ray_count: 1,
      highest_max_elevation_angle_deg: 11.309932,
      highest_max_elevation_angle_azimuth_deg: 90,
      lowest_max_elevation_angle_deg: 11.309932,
      lowest_max_elevation_angle_azimuth_deg: 90,
      missing_ray_azimuths_deg: [],
    },
    geometry_hash: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
  };
}

describe("terrainProfileForRadialRay", () => {
  it("光線 1 本を既存の断面出力と同じ検証に通る形式へ変換する", () => {
    const profile = terrainProfileForRadialRay(radialFixture(), 90);
    expect(profile).not.toBeNull();
    expect(profile?.mode).toBe("cross_section");
    expect(profile?.slug).toBe("test-radial-ray-90");
    expect(profile?.samples).toHaveLength(3);
    expect(profile?.statistics.missing_sample_count).toBe(1);
    expect(profile?.geometry).toEqual([
      [139.555, 35.324],
      [139.557, 35.324],
    ]);
    expect(terrainProfileOutputSchema.safeParse(profile).success).toBe(true);
  });

  it("未登録の方位では null を返す", () => {
    expect(terrainProfileForRadialRay(radialFixture(), 180)).toBeNull();
  });
});
