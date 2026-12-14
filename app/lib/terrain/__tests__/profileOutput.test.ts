import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { writeGeneratedJsonFilesAtomically } from "../generatedFiles";
import { GRS80 } from "../geodesy";
import { computeTerrainProfile, fetchTileGrids, PROFILE_ALGORITHM_VERSION } from "../profileOutput";
import { terrainProfileOutputSchema } from "../profileOutputSchema";
import type { TerrainDataset } from "../terrainDatasets";
import type { TerrainProfileDefinition } from "../terrainProfiles";
import type { DemTileGrid } from "../demTextTile";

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

const definition: TerrainProfileDefinition = {
  slug: "test-profile",
  region_slug: "kamakura",
  mode: "cross_section",
  road_slug: null,
  name: { ja: "テスト断面", en: "Test profile" },
  description: { ja: "説明", en: "Description" },
  keywords: ["テスト"],
  geometry: [
    [139.53, 35.322],
    [139.531, 35.322],
  ],
  dataset_id: "gsi-dem10b",
  sampling_interval_m: 10,
};

describe("computeTerrainProfile", () => {
  it("標高・距離を丸め、統計と取得条件を出力し、スキーマを通る", () => {
    const output = computeTerrainProfile(definition, dataset, () => 100.04, "2026-12-14");
    expect(output.algorithm_version).toBe(PROFILE_ALGORITHM_VERSION);
    expect(output.interpolation).toBe("bilinear");
    expect(output.smoothing).toBe("none");
    expect(output.slope_window_m).toBe(100);
    expect(output.ellipsoid.name).toBe("GRS80");
    expect(output.samples[0].elev_m).toBe(100);
    expect(output.samples[0].d_m).toBe(0);
    expect(output.samples.at(-1)?.d_m).toBe(output.statistics.total_length_m);
    expect(output.statistics.min_elevation_m).toBe(100);
    expect(output.statistics.max_elevation_m).toBe(100);
    expect(terrainProfileOutputSchema.safeParse(output).success).toBe(true);
  });


  it("accessed_at は存在する YYYY-MM-DD 形式だけを受理する", () => {
    expect(() => computeTerrainProfile(definition, dataset, () => 100, "2026-02-30")).toThrow(/accessed_at/);
    expect(() => computeTerrainProfile(definition, dataset, () => 100, "2026-12-14T00:00:00.000Z")).toThrow(/accessed_at/);
  });

  it("サンプラーの null を欠損として出力し、欠損数を数える", () => {
    let calls = 0;
    const output = computeTerrainProfile(
      definition,
      dataset,
      () => {
        calls += 1;
        return calls === 2 ? null : 50;
      },
      "2026-12-14",
    );
    expect(output.samples[1].elev_m).toBeNull();
    expect(output.statistics.missing_sample_count).toBe(1);
    expect(terrainProfileOutputSchema.safeParse(output).success).toBe(true);
  });
});

describe("fetchTileGrids", () => {
  const coords = [
    { z: 14, x: 0, y: 0 },
    { z: 14, x: 1, y: 0 },
    { z: 14, x: 2, y: 0 },
    { z: 14, x: 3, y: 0 },
  ];

  function grid(value: number): DemTileGrid {
    return { width: 256, height: 256, values: Array.from({ length: 256 * 256 }, () => value) };
  }

  it("同時取得は 2 件までで、各タイルを 1 回だけ取得する", async () => {
    let active = 0;
    let maxActive = 0;
    const calls: string[] = [];
    const result = await fetchTileGrids(coords, async (coord) => {
      calls.push(`${coord.z}/${coord.x}/${coord.y}`);
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return grid(1);
    });
    expect(maxActive).toBeLessThanOrEqual(2);
    expect(calls).toHaveLength(4);
    expect(result.size).toBe(4);
  });

  it("失敗した取得は 1回だけリトライする", async () => {
    const attempts = new Map<string, number>();
    const result = await fetchTileGrids([coords[0]], async (coord) => {
      const key = `${coord.z}/${coord.x}/${coord.y}`;
      const attempt = (attempts.get(key) ?? 0) + 1;
      attempts.set(key, attempt);
      if (attempt === 1) throw new Error("temporary network failure");
      return grid(2);
    });
    expect(attempts.get("14/0/0")).toBe(2);
    expect(result.get("14/0/0")?.values[0]).toBe(2);
  });

  it("リトライ後も失敗したら全体を失敗させる", async () => {
    await expect(
      fetchTileGrids([coords[0]], async () => {
        throw new Error("offline");
      }),
    ).rejects.toThrow(/offline/);
  });

  it("404 を意味する null タイルは全画素欠損として保持できる", async () => {
    const result = await fetchTileGrids([coords[0]], async () => null);
    expect(result.get("14/0/0")).toBeNull();
  });
});

describe("writeGeneratedJsonFilesAtomically", () => {
  it("成功時は整形 JSON を書き、失敗時は既存ファイルを上書きしない", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "terrain-output-test-"));
    try {
      const target = path.join(dir, "kamakura-ew.json");
      await writeFile(target, "existing", "utf8");
      const circular: { self?: unknown } = {};
      circular.self = circular;
      await expect(
        writeGeneratedJsonFilesAtomically([{ fileName: "kamakura-ew.json", data: circular }], dir),
      ).rejects.toThrow();
      await expect(readFile(target, "utf8")).resolves.toBe("existing");

      await writeGeneratedJsonFilesAtomically([{ fileName: "kamakura-ew.json", data: { ok: true } }], dir);
      await expect(readFile(target, "utf8")).resolves.toBe('{\n  "ok": true\n}\n');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
