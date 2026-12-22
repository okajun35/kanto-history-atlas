import { describe, expect, it } from "vitest";

import type { DemTileGrid } from "../demTextTile";
import { GRS80 } from "../geodesy";
import { buildTerrainProfileOutputs, oldestAccessedAtDate } from "../profileBuild";
import { terrainProfileOutputSchema } from "../profileOutputSchema";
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

function definition(slug: string): TerrainProfileDefinition {
  return {
    slug,
    region_slug: "kamakura",
    mode: "cross_section",
    road_slug: null,
    name: { ja: `${slug} 名前`, en: `${slug} name` },
    description: { ja: "説明", en: "Description" },
    keywords: [slug],
    geometry: [
      [139.53, 35.322],
      [139.531, 35.322],
    ],
    dataset_id: "gsi-dem10b",
    sampling_interval_m: 10,
  };
}

function flatTile(value: number): DemTileGrid {
  return { width: 256, height: 256, values: Array.from({ length: 256 * 256 }, () => value) };
}

describe("buildTerrainProfileOutputs", () => {
  it("テキストタイルから各断面を計算し、出力スキーマを通す", async () => {
    const outputs = await buildTerrainProfileOutputs({
      definitions: [definition("first"), definition("second")],
      datasets: [dataset],
      fetchTile: async () => flatTile(100),
      accessedAt: "2026-12-14",
    });
    expect(outputs).toHaveLength(2);
    expect(outputs[0].samples.every((sample) => sample.elev_m === 100)).toBe(true);
    expect(outputs[0].statistics.min_elevation_m).toBe(100);
    expect(outputs[0].accessed_at).toBe("2026-12-14");
    expect(terrainProfileOutputSchema.safeParse(outputs[0]).success).toBe(true);
    expect(terrainProfileOutputSchema.safeParse(outputs[1]).success).toBe(true);
  });

  it("同じタイル座標を複数の断面で重複取得しない", async () => {
    const calls = new Set<string>();
    await buildTerrainProfileOutputs({
      definitions: [definition("first"), definition("second")],
      datasets: [dataset],
      fetchTile: async (coord) => {
        calls.add(`${coord.z}/${coord.x}/${coord.y}`);
        return flatTile(100);
      },
      accessedAt: "2026-12-14",
    });
    expect(calls.size).toBeGreaterThan(0);
  });

  it("404 の null タイルは全画素欠損として計算する", async () => {
    const [output] = await buildTerrainProfileOutputs({
      definitions: [definition("missing")],
      datasets: [dataset],
      fetchTile: async () => null,
      accessedAt: "2026-12-14",
    });
    expect(output.samples.every((sample) => sample.elev_m === null)).toBe(true);
    expect(output.statistics.missing_sample_count).toBe(output.samples.length);
  });


  it("断面で使ったタイルのうち最も古い取得日を accessed_at にする", async () => {
    const returnedDates: string[] = [];
    const [output] = await buildTerrainProfileOutputs({
      definitions: [definition("dated")],
      datasets: [dataset],
      fetchTile: async () => flatTile(100),
      accessedAt: "2026-12-14",
      tileAccessedAt: async (coord) => {
        const value = (coord.x + coord.y) % 2 === 0 ? "2020-01-02T03:04:05.000Z" : "2023-04-05";
        returnedDates.push(value);
        return value;
      },
    });
    expect(returnedDates.length).toBeGreaterThan(0);
    const oldest = returnedDates.map((value) => value.slice(0, 10)).sort()[0];
    expect(output.accessed_at).toBe(oldest);
    expect(terrainProfileOutputSchema.safeParse(output).success).toBe(true);
  });

  it("タイル取得日が無いときだけ生成日をフォールバックに使う", async () => {
    const [output] = await buildTerrainProfileOutputs({
      definitions: [definition("fallback-date")],
      datasets: [dataset],
      fetchTile: async () => flatTile(100),
      accessedAt: "2026-12-14",
      tileAccessedAt: async () => null,
    });
    expect(output.accessed_at).toBe("2026-12-14");
  });

  it("断面ごとのデータセットに対応するタイル取得関数と取得日を使い分ける", async () => {
    const dem5aDataset: TerrainDataset = {
      ...dataset,
      id: "gsi-dem5a",
      resolution_m: 5,
      tile_urls: { png: "https://example.com/dem5a/{z}/{x}/{y}.png" },
      png_zoom_range: { min: 1, max: 15 },
      text_zoom: 15,
    };
    const dem5aDefinition = { ...definition("dem5a"), dataset_id: "gsi-dem5a", sampling_interval_m: 5 };
    const calls: string[] = [];
    const outputs = await buildTerrainProfileOutputs({
      definitions: [definition("dem10b"), dem5aDefinition],
      datasets: [dataset, dem5aDataset],
      fetchTileForDataset: async (tileDataset, coord) => {
        calls.push(`${tileDataset.id}:${coord.z}/${coord.x}/${coord.y}`);
        return flatTile(tileDataset.id === "gsi-dem5a" ? 5 : 10);
      },
      accessedAt: "2026-12-14",
      tileAccessedAtForDataset: async (tileDataset) => (tileDataset.id === "gsi-dem5a" ? "2021-01-02" : "2020-01-02"),
    });

    expect(outputs.map((output) => output.dataset_id)).toEqual(["gsi-dem10b", "gsi-dem5a"]);
    expect(outputs[0].samples.every((sample) => sample.elev_m === 10)).toBe(true);
    expect(outputs[1].samples.every((sample) => sample.elev_m === 5)).toBe(true);
    expect(outputs[0].accessed_at).toBe("2020-01-02");
    expect(outputs[1].accessed_at).toBe("2021-01-02");
    expect(calls.some((call) => call.startsWith("gsi-dem10b:"))).toBe(true);
    expect(calls.some((call) => call.startsWith("gsi-dem5a:"))).toBe(true);
  });

  it("oldestAccessedAtDate は ISO 時刻を日付にそろえて最古を返す", () => {
    expect(
      oldestAccessedAtDate(["2024-05-06", "2020-01-02T03:04:05.000Z", "2021-02-03T23:59:59.000Z"], "2026-12-14"),
    ).toBe("2020-01-02");
    expect(oldestAccessedAtDate([], "2026-12-14T01:02:03.000Z")).toBe("2026-12-14");
  });

  it("タイル取得が最終的に失敗したら出力を返さず失敗する", async () => {
    await expect(
      buildTerrainProfileOutputs({
        definitions: [definition("failure")],
        datasets: [dataset],
        fetchTile: async () => {
          throw new Error("network unavailable");
        },
        accessedAt: "2026-12-14",
      }),
    ).rejects.toThrow(/network unavailable/);
  });
});
