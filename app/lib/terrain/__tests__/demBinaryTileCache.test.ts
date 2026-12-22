import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { deflateSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { createCachedGsiDemTileFetcher, readCachedGsiTileAccessedAt } from "../demTileCache";
import { GRS80 } from "../geodesy";
import type { TerrainDataset } from "../terrainDatasets";

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  return Buffer.concat([length, Buffer.from(type, "ascii"), data, Buffer.alloc(4)]);
}

function pngTileBuffer(value: number): Buffer {
  const width = 256;
  const height = 256;
  const encoded = Math.round(value * 100);
  const pixel = [Math.floor(encoded / 65536) % 256, Math.floor(encoded / 256) % 256, encoded % 256];
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => pixel).flat())]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const dem5aDataset: TerrainDataset = {
  id: "gsi-dem5a",
  provider: "gsi",
  name: { ja: "DEM5A", en: "DEM5A" },
  resolution_m: 5,
  survey_period: { ja: "地域により異なります", en: "Varies by area" },
  measurement_method: { ja: "航空レーザ測量", en: "Airborne laser survey" },
  vertical_accuracy: { ja: "標準偏差0.3 m以内（格子内に航空レーザ計測点がない場合は2.0 m以内）", en: "Standard deviation within 0.3 m (within 2.0 m without laser points in the cell)" },
  attribution: "国土地理院「地理院タイル（標高タイル（基盤地図情報数値標高モデル））」を加工して作成",
  license_url: "https://maps.gsi.go.jp/development/ichiran.html",
  tile_urls: {
    png: "https://cyberjapandata.gsi.go.jp/xyz/dem5a_png/{z}/{x}/{y}.png",
  },
  png_zoom_range: { min: 1, max: 15 },
  text_zoom: 15,
  ellipsoid: GRS80,
};

describe("createCachedGsiDemTileFetcher with a PNG-only dataset", () => {
  it("PNG タイルを取得してキャッシュし、無効値を null にする", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "dem-png-cache-test-"));
    try {
      const urls: string[] = [];
      const fetcher = createCachedGsiDemTileFetcher({
        cacheDir: dir,
        dataset: dem5aDataset,
        fetchBinary: async (url) => {
          urls.push(url);
          return {
            status: 200,
            ok: true,
            arrayBuffer: async () => {
              const png = pngTileBuffer(12.34);
              return png.buffer.slice(png.byteOffset, png.byteOffset + png.byteLength) as ArrayBuffer;
            },
          };
        },
      });

      const first = await fetcher({ z: 15, x: 10, y: 20 });
      expect(first?.values[0]).toBeCloseTo(12.34);
      expect(urls).toEqual(["https://cyberjapandata.gsi.go.jp/xyz/dem5a_png/15/10/20.png"]);
      await readFile(path.join(dir, "15-10-20.png"));
      const second = await fetcher({ z: 15, x: 10, y: 20 });
      expect(second?.values[0]).toBeCloseTo(12.34);
      expect(urls).toHaveLength(1);
      await expect(readCachedGsiTileAccessedAt(dir, { z: 15, x: 10, y: 20 })).resolves.toMatch(/^\d{4}-\d{2}-\d{2}$/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("PNG キャッシュの無効画素を 0 m にしない", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "dem-png-cache-test-"));
    try {
      const width = 256;
      const height = 256;
      const missingPixel = [128, 0, 0];
      const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: width }, () => missingPixel).flat())]);
      const ihdr = Buffer.alloc(13);
      ihdr.writeUInt32BE(width, 0);
      ihdr.writeUInt32BE(height, 4);
      ihdr[8] = 8;
      ihdr[9] = 2;
      const png = Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk("IHDR", ihdr),
        chunk("IDAT", deflateSync(Buffer.concat(Array.from({ length: height }, () => row)))),
        chunk("IEND", Buffer.alloc(0)),
      ]);
      await writeFile(path.join(dir, "15-10-20.png"), png);
      const fetcher = createCachedGsiDemTileFetcher({
        cacheDir: dir,
        dataset: dem5aDataset,
        fetchBinary: async () => {
          throw new Error("network must not be used");
        },
      });
      const tile = await fetcher({ z: 15, x: 10, y: 20 });
      expect(tile?.values.every((value) => value === null)).toBe(true);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
