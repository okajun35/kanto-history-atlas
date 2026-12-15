import { describe, expect, it } from "vitest";

import { GRS80 } from "../geodesy";
import { buildRadialSectionOutputs } from "../radialBuild";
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

const definition: RadialSectionDefinition = {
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
  marker_scenario_slug: "scenario",
  marker_site_slugs: [],
};

describe("buildRadialSectionOutputs", () => {
  it("ネットワークに依存しない差し替えタイルで光線を生成し、最も古いタイル取得日を使う", async () => {
    const fetched: string[] = [];
    const outputs = await buildRadialSectionOutputs({
      definitions: [definition],
      datasets: [dataset],
      markerScenarios: [
        { scenario_slug: "scenario", region_slug: "kamakura", publish_status: "draft", sites: [] },
      ],
      fetchTile: async (coord) => {
        fetched.push(`${coord.z}/${coord.x}/${coord.y}`);
        return { width: 256, height: 256, values: Array.from({ length: 256 * 256 }, () => 20) };
      },
      accessedAt: "2026-12-15",
      tileAccessedAt: (() => {
        let call = 0;
        return async () => {
          call += 1;
          return call === 1 ? "2026-12-14" : "2026-12-15";
        };
      })(),
      concurrency: 2,
    });

    expect(outputs).toHaveLength(1);
    expect(fetched.length).toBeGreaterThan(0);
    expect(fetched.every((key) => key.startsWith("14/"))).toBe(true);
    expect(outputs[0].accessed_at).toBe("2026-12-14");
    expect(outputs[0].rays).toHaveLength(2);
    expect(outputs[0].rays[0].statistics.max_elevation_angle_deg).toBeCloseTo(0, 5);
    expect(outputs[0].statistics.missing_ray_azimuths_deg).toEqual([]);
  });
});
