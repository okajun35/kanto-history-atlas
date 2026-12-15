import { describe, expect, it } from "vitest";

import type { DemTileGrid } from "../demTextTile";
import { GRS80, vincentyInverse } from "../geodesy";
import { buildTerrainProfileOutputs } from "../profileBuild";
import { terrainProfileOutputSchema } from "../profileOutputSchema";
import { roadSegmentGeometryHash } from "../geometryHash";
import { routeCatalogEntry, routeProfileInput } from "./routeFixtures";
import type { TerrainDataset } from "../terrainDatasets";
import type { TerrainProfileDefinition } from "../terrainProfiles";

const dataset: TerrainDataset = {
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
  ellipsoid: GRS80,
};

function flatTile(value: number): DemTileGrid {
  return { width: 256, height: 256, values: Array.from({ length: 256 * 256 }, () => value) };
}

function crossSectionDefinition(): TerrainProfileDefinition {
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
      [139.101, 35.2],
    ],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 20,
  };
}

describe("buildTerrainProfileOutputs route profiles", () => {
  it("折れ線の全区間に沿って距離を累積し、頂点と端点を含む", async () => {
    const entry = routeCatalogEntry();
    const [output] = await buildTerrainProfileOutputs({
      definitions: [routeProfileInput() as TerrainProfileDefinition],
      datasets: [dataset],
      routeSegments: [entry],
      fetchTile: async () => flatTile(100),
      accessedAt: "2026-12-15",
    });

    const firstLength = vincentyInverse(entry.coordinates[0], entry.coordinates[1], GRS80).distance_m;
    const secondLength = vincentyInverse(entry.coordinates[1], entry.coordinates[2], GRS80).distance_m;
    expect(output.statistics.total_length_m).toBe(Math.round(firstLength + secondLength));
    expect(output.samples[0]).toMatchObject({ d_m: 0, lon: 139.1, lat: 35.2 });
    expect(output.samples.at(-1)?.d_m).toBe(output.statistics.total_length_m);
    expect(output.samples.at(-1)?.lon).toBeCloseTo(entry.coordinates[2][0], 5);
    expect(output.samples.at(-1)?.lat).toBeCloseTo(entry.coordinates[2][1], 5);
    const vertexSample = output.samples.find(
      (sample) => Math.abs(sample.lon - entry.coordinates[1][0]) < 0.000005 && Math.abs(sample.lat - entry.coordinates[1][1]) < 0.000005,
    );
    expect(vertexSample).toBeDefined();
    expect(vertexSample?.d_m).toBe(Math.round(firstLength));
    const firstIntervalAfterVertex = Math.ceil((firstLength + 1e-7) / 20) * 20;
    if (firstIntervalAfterVertex < firstLength + secondLength) {
      expect(output.samples.some((sample) => Math.abs(sample.d_m - firstIntervalAfterVertex) < 1)).toBe(true);
    }
    expect(new Set(output.samples.map((sample) => sample.d_m)).size).toBe(output.samples.length);
  });

  it("reverse が true のとき区間座標を逆順に使う", async () => {
    const entry = routeCatalogEntry();
    const [output] = await buildTerrainProfileOutputs({
      definitions: [routeProfileInput({ reverse: true }) as TerrainProfileDefinition],
      datasets: [dataset],
      routeSegments: [entry],
      fetchTile: async () => flatTile(100),
      accessedAt: "2026-12-15",
    });
    expect(output.geometry[0]).toEqual(entry.coordinates.at(-1));
    expect(output.geometry.at(-1)).toEqual(entry.coordinates[0]);
    expect(output.samples[0].lon).toBeCloseTo(entry.coordinates.at(-1)?.[0] ?? 0, 5);
  });

  it("route の出力に道の根拠・時代・確実性・endpoints・geometry_hash を入れる", async () => {
    const entry = routeCatalogEntry({
      origin: { kind: "dataset_extract", dataset: "rois-edo-road-v4", feature: "東海道(R001)", vertex_range: [10, 15] },
      segment_certainty: "estimated",
    });
    const [output] = await buildTerrainProfileOutputs({
      definitions: [routeProfileInput() as TerrainProfileDefinition],
      datasets: [dataset],
      routeSegments: [entry],
      fetchTile: async () => flatTile(100),
      accessedAt: "2026-12-15",
    });

    expect(output.road).toMatchObject({
      scenario_slug: "test-scenario",
      road_slug: "test-road",
      segment_id: "main-segment",
      road_name: "テスト用の街道",
      road_type: "medieval_road",
      period_label: "検証用の時代",
      segment_certainty: "estimated",
      origin: entry.origin,
      reverse: false,
      geometry_hash: roadSegmentGeometryHash(entry.coordinates),
    });
    expect(output.endpoints).toEqual(routeProfileInput().endpoints);
    expect(terrainProfileOutputSchema.safeParse(output).success).toBe(true);
  });

  it("cross_section の出力には route 用の項目を追加しない", async () => {
    const [output] = await buildTerrainProfileOutputs({
      definitions: [crossSectionDefinition()],
      datasets: [dataset],
      fetchTile: async () => flatTile(100),
      accessedAt: "2026-12-15",
    });
    expect(output).not.toHaveProperty("road");
    expect(output).not.toHaveProperty("endpoints");
    expect(output).not.toHaveProperty("scenario_slug");
    expect(output).not.toHaveProperty("segment_id");
    expect(output).not.toHaveProperty("reverse");
    expect(terrainProfileOutputSchema.safeParse(output).success).toBe(true);
  });
});
