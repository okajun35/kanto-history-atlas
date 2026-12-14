import { mkdtemp, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { createCachedGsiTextTileFetcher, readCachedGsiTileAccessedAt } from "../demTileCache";
import { parseCurlStatusAndBody } from "../curlTextFetch";
import { GRS80 } from "../geodesy";
import type { TerrainDataset } from "../terrainDatasets";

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

function textTile(firstValue: number): string {
  const row = `${firstValue},${"0,".repeat(254)}0`;
  return `${Array.from({ length: 256 }, () => row).join("\n")}\n`;
}

function response(status: number, body: string): Response {
  return new Response(body, { status, statusText: status === 200 ? "OK" : "Not Found" });
}

describe("createCachedGsiTextTileFetcher", () => {
  it("成功したタイルをキャッシュし、2回目はネットワークを使わない", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "dem-cache-test-"));
    try {
      let fetches = 0;
      const fetchText = async (url: string) => {
        fetches += 1;
        expect(url).toBe("https://cyberjapandata.gsi.go.jp/xyz/dem/14/10/20.txt");
        return response(200, textTile(12.5));
      };
      const fetcher = createCachedGsiTextTileFetcher({ cacheDir: dir, dataset, fetchText });
      const first = await fetcher({ z: 14, x: 10, y: 20 });
      const second = await fetcher({ z: 14, x: 10, y: 20 });
      expect(first?.values[0]).toBe(12.5);
      expect(second?.values[0]).toBe(12.5);
      expect(fetches).toBe(1);
      await expect(readFile(path.join(dir, "14-10-20.txt"), "utf8")).resolves.toContain("12.5");
      const meta = JSON.parse(await readFile(path.join(dir, "14-10-20.meta.json"), "utf8")) as { accessed_at: string };
      expect(meta.accessed_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      await expect(readCachedGsiTileAccessedAt(dir, { z: 14, x: 10, y: 20 })).resolves.toBe(meta.accessed_at.slice(0, 10));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("404 を全画素欠損としてキャッシュする", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "dem-cache-test-"));
    try {
      let fetches = 0;
      const fetcher = createCachedGsiTextTileFetcher({
        cacheDir: dir,
        dataset,
        fetchText: async () => {
          fetches += 1;
          return response(404, "");
        },
      });
      await expect(fetcher({ z: 14, x: 10, y: 20 })).resolves.toBeNull();
      await expect(fetcher({ z: 14, x: 10, y: 20 })).resolves.toBeNull();
      expect(fetches).toBe(1);
      await expect(readFile(path.join(dir, "14-10-20.404"), "utf8")).resolves.toBe("missing\n");
      const meta = JSON.parse(await readFile(path.join(dir, "14-10-20.meta.json"), "utf8")) as { accessed_at: string };
      await expect(readCachedGsiTileAccessedAt(dir, { z: 14, x: 10, y: 20 })).resolves.toBe(meta.accessed_at.slice(0, 10));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("既存キャッシュを読み、ネットワークを使わない", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "dem-cache-test-"));
    try {
      await writeFile(path.join(dir, "14-10-20.txt"), textTile(33.3), "utf8");
      const fetcher = createCachedGsiTextTileFetcher({
        cacheDir: dir,
        dataset,
        fetchText: async () => {
          throw new Error("network must not be used");
        },
      });
      const tile = await fetcher({ z: 14, x: 10, y: 20 });
      expect(tile?.values[0]).toBe(33.3);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("meta の無い既存キャッシュはファイル更新日時を取得日に使う", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "dem-cache-test-"));
    try {
      const tilePath = path.join(dir, "14-10-20.txt");
      await writeFile(tilePath, textTile(33.3), "utf8");
      const mtime = new Date("2020-01-02T03:04:05.000Z");
      await utimes(tilePath, mtime, mtime);
      await expect(readCachedGsiTileAccessedAt(dir, { z: 14, x: 10, y: 20 })).resolves.toBe("2020-01-02");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("壊れた meta もファイル更新日時へフォールバックする", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "dem-cache-test-"));
    try {
      const tilePath = path.join(dir, "14-10-20.txt");
      await writeFile(tilePath, textTile(33.3), "utf8");
      await writeFile(path.join(dir, "14-10-20.meta.json"), "broken", "utf8");
      const mtime = new Date("2021-02-03T04:05:06.000Z");
      await utimes(tilePath, mtime, mtime);
      await expect(readCachedGsiTileAccessedAt(dir, { z: 14, x: 10, y: 20 })).resolves.toBe("2021-02-03");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

})

describe("parseCurlStatusAndBody", () => {
  it("curl stdout の末尾 3 桁を HTTP ステータスとして分ける", () => {
    expect(parseCurlStatusAndBody("abc\n200")).toEqual({ status: 200, body: "abc\n" });
    expect(parseCurlStatusAndBody("404")).toEqual({ status: 404, body: "" });
  });

  it("末尾が 3 桁でなければエラーにする", () => {
    expect(() => parseCurlStatusAndBody("abc")).toThrow(/status/i);
  });
});
