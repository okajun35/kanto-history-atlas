import { describe, expect, it } from "vitest";

import { buildRadialMapFeatureCollection } from "../radialMapData";
import type { RadialSectionOutput } from "../radialOutputSchema";

function radialFixture(): RadialSectionOutput {
  return {
    slug: "test-radial",
    region_slug: "kamakura",
    name: { ja: "試験用全方位", en: "Test radial" },
    description: { ja: "説明", en: "description" },
    center: [139.555, 35.324],
    center_label: { ja: "中心", en: "center" },
    azimuth_step_deg: 180,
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
        azimuth_deg: 0,
        samples: [
          { d_m: 0, lon: 139.555, lat: 35.324, elev_m: 20 },
          { d_m: 100, lon: 139.555, lat: 35.325, elev_m: 30 },
        ],
        statistics: {
          max_elevation_m: 30,
          max_elevation_d_m: 100,
          max_elevation_angle_deg: 5,
          max_elevation_angle_d_m: 100,
          missing_sample_count: 0,
        },
      },
      {
        azimuth_deg: 180,
        samples: [
          { d_m: 0, lon: 139.555, lat: 35.324, elev_m: 20 },
          { d_m: 100, lon: 139.555, lat: 35.323, elev_m: null },
        ],
        statistics: {
          max_elevation_m: 20,
          max_elevation_d_m: 0,
          max_elevation_angle_deg: null,
          max_elevation_angle_d_m: null,
          missing_sample_count: 1,
        },
      },
    ],
    markers: [
      { site_slug: "kiridoshi-a", name: "切通A", site_type: "kiridoshi", lon: 139.55, lat: 35.32, azimuth_deg: 200, distance_m: 1000 },
    ],
    statistics: {
      ray_count: 2,
      highest_max_elevation_angle_deg: 5,
      highest_max_elevation_angle_azimuth_deg: 0,
      lowest_max_elevation_angle_deg: 5,
      lowest_max_elevation_angle_azimuth_deg: 0,
      missing_ray_azimuths_deg: [180],
    },
    geometry_hash: "abc",
  };
}

describe("radial map features", () => {
  it("中心点・全方位の光線・marker への点線を作り、選択方位を強調用に標識する", () => {
    const collection = buildRadialMapFeatureCollection(radialFixture(), 180);
    const kinds = collection.features.map((feature) => feature.properties.kind);
    expect(kinds).toEqual(expect.arrayContaining(["center", "ray", "ray", "marker"]));
    const rays = collection.features.filter((feature) => feature.properties.kind === "ray");
    expect(rays.find((feature) => feature.properties.azimuth_deg === 180)?.properties.selected).toBe(true);
    expect(rays.find((feature) => feature.properties.azimuth_deg === 0)?.properties.selected).toBe(false);
    const marker = collection.features.find((feature) => feature.properties.kind === "marker");
    expect(marker?.geometry.type).toBe("LineString");
    expect(marker?.properties).toMatchObject({ site_slug: "kiridoshi-a", name: "切通A", azimuth_deg: 200 });
  });
});
