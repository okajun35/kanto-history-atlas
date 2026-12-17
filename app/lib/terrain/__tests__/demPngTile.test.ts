import { deflateSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { parseGsiDemPngTile } from "../demPngTile";

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  return Buffer.concat([length, Buffer.from(type, "ascii"), data, Buffer.alloc(4)]);
}

function pngBuffer(width: number, height: number, rows: Buffer[]): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}


function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const distances = [Math.abs(estimate - left), Math.abs(estimate - up), Math.abs(estimate - upLeft)];
  if (distances[0] <= distances[1] && distances[0] <= distances[2]) return left;
  return distances[1] <= distances[2] ? up : upLeft;
}

function filteredRow(filterType: number, raw: Buffer, previousRaw: Buffer | null): Buffer {
  const encoded = Buffer.alloc(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    const left = index >= 3 ? raw[index - 3] : 0;
    const up = previousRaw?.[index] ?? 0;
    const upLeft = previousRaw && index >= 3 ? previousRaw[index - 3] : 0;
    let predictor = 0;
    if (filterType === 1) predictor = left;
    if (filterType === 2) predictor = up;
    if (filterType === 3) predictor = Math.floor((left + up) / 2);
    if (filterType === 4) predictor = paeth(left, up, upLeft);
    encoded[index] = (raw[index] - predictor + 256) % 256;
  }
  return Buffer.concat([Buffer.from([filterType]), encoded]);
}

function rawRow(pixels: Array<[number, number, number]>): Buffer {
  return Buffer.concat([Buffer.from([0]), Buffer.from(pixels.flat())]);
}

function subFilteredRow(pixels: Array<[number, number, number]>): Buffer {
  const raw = Buffer.from(pixels.flat());
  const encoded = Buffer.alloc(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    const left = index >= 3 ? raw[index - 3] : 0;
    encoded[index] = (raw[index] - left + 256) % 256;
  }
  return Buffer.concat([Buffer.from([1]), encoded]);
}

describe("parseGsiDemPngTile", () => {
  it("RGB PNG タイルの正・負・無効値を標高へ復号する", () => {
    const png = pngBuffer(2, 2, [
      rawRow([
        [0, 3, 255],
        [128, 0, 0],
      ]),
      rawRow([
        [255, 255, 255],
        [0, 0, 0],
      ]),
    ]);
    const tile = parseGsiDemPngTile(png, 2);
    expect(tile.width).toBe(2);
    expect(tile.height).toBe(2);
    expect(tile.values).toEqual([10.23, null, -0.01, 0]);
  });

  it("Sub フィルターの行を復元する", () => {
    const row = subFilteredRow([
      [0, 0, 100],
      [0, 0, 150],
      [0, 1, 44],
    ]);
    const png = pngBuffer(3, 3, [row, row, row]);
    expect(parseGsiDemPngTile(png, 3).values).toEqual(Array.from({ length: 9 }, (_, index) => [1, 1.5, 3][index % 3]));
  });


  it("Up・Average・Paeth を含む 5 種類のフィルターを復元する", () => {
    const width = 5;
    const height = 5;
    const sourcePixels = Array.from({ length: width * height }, (_, index) => {
      const encoded = (index * 173 + 41) % 12000;
      return [Math.floor(encoded / 65536) % 256, Math.floor(encoded / 256) % 256, encoded % 256];
    });
    const rawRows = Array.from({ length: height }, (_, row) => Buffer.from(sourcePixels.slice(row * width, (row + 1) * width).flat()));
    const rows = rawRows.map((raw, row) => filteredRow(row, raw, row === 0 ? null : rawRows[row - 1]));
    const tile = parseGsiDemPngTile(pngBuffer(width, height, rows), width);
    const expected = sourcePixels.map(([r, g, b]) => (r * 65536 + g * 256 + b) * 0.01);
    expect(tile.values).toEqual(expected);
  });

  it("PNG 署名や色形式が合わない入力を拒否する", () => {
    expect(() => parseGsiDemPngTile(Buffer.from("not png"), 2)).toThrow(/PNG/);
    const row = rawRow([[0, 0, 0], [0, 0, 0]]);
    const png = pngBuffer(2, 2, [row, row]);
    png[25] = 6;
    expect(() => parseGsiDemPngTile(png, 2)).toThrow(/RGB/);
  });
});
