import { describe, expect, it } from "vitest";

import type { DemTileGrid } from "../demTextTile";
import { GRS80 } from "../geodesy";
import { roadSegmentGeometryHash } from "../geometryHash";
import { buildTerrainProfileOutputs } from "../profileBuild";
import { verifyGeneratedRouteProfileGeometry } from "../terrainVerify";
import { routeCatalogEntry, routeProfileInput } from "./routeFixtures";
import type { TerrainDataset } from "../terrainDatasets";
import type { TerrainProfileDefinition } from "../terrainProfiles";
import type { TerrainProfileOutput } from "../profileOutputSchema";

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

async function buildRouteOutput(entry = routeCatalogEntry()): Promise<TerrainProfileOutput> {
  const [output] = await buildTerrainProfileOutputs({
    definitions: [routeProfileInput() as TerrainProfileDefinition],
    datasets: [dataset],
    routeSegments: [entry],
    fetchTile: async () => flatTile(100),
    accessedAt: "2026-12-15",
  });
  return output;
}

describe("verifyGeneratedRouteProfileGeometry", () => {
  it("生成済み JSON の geometry_hash がシードの現在の座標と一致すれば成功する", async () => {
    const entry = routeCatalogEntry();
    const output = await buildRouteOutput(entry);
    const result = await verifyGeneratedRouteProfileGeometry({
      definitions: [routeProfileInput() as TerrainProfileDefinition],
      routeSegments: [entry],
      readOutput: async () => output,
    });
    expect(result).toMatchObject({ ok: true, checked: ["test-route-profile"], skipped: [], issues: [] });
    expect(output.road?.geometry_hash).toBe(roadSegmentGeometryHash(entry.coordinates));
  });

  it("シードの座標が変わったら不一致を返す", async () => {
    const original = routeCatalogEntry();
    const output = await buildRouteOutput(original);
    const changed = routeCatalogEntry({
      coordinates: [
        [139.1, 35.2],
        [139.121, 35.2],
        [139.121, 35.22],
      ],
    });
    const result = await verifyGeneratedRouteProfileGeometry({
      definitions: [routeProfileInput() as TerrainProfileDefinition],
      routeSegments: [changed],
      readOutput: async () => output,
    });
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.slug === "test-route-profile" && issue.message.includes("geometry_hash"))).toBe(true);
  });

  it("生成物が無い route 断面はスキップする", async () => {
    const result = await verifyGeneratedRouteProfileGeometry({
      definitions: [routeProfileInput() as TerrainProfileDefinition],
      routeSegments: [routeCatalogEntry()],
      readOutput: async () => null,
    });
    expect(result).toMatchObject({ ok: true, checked: [], skipped: ["test-route-profile"], issues: [] });
  });

  it("route 断面が無ければスキップとして成功する", async () => {
    const result = await verifyGeneratedRouteProfileGeometry({
      definitions: [],
      routeSegments: [],
      readOutput: async () => null,
    });
    expect(result).toMatchObject({ ok: true, checked: [], skipped: [], issues: [] });
  });
});
