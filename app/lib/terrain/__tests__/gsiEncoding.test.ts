import { describe, expect, it } from "vitest";

import {
  convertGsiDemRgbaToTerrariumRgba,
  createFlatTerrariumRgba,
  decodeGsiDemPixel,
  encodeTerrariumElevation,
  TERRAIN_MISSING_ELEVATION_M,
  TINT_MISSING_ELEVATION_M,
} from "../gsiEncoding";

function rgb(value: number): [number, number, number] {
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

function unpackTerrarium(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

describe("decodeGsiDemPixel", () => {
  it("正の標高を国土地理院の24bit符号から復号する", () => {
    expect(decodeGsiDemPixel(...rgb(12345))).toBeCloseTo(123.45, 10);
    expect(decodeGsiDemPixel(...rgb(0))).toBe(0);
  });

  it("負の標高を復号する", () => {
    expect(decodeGsiDemPixel(...rgb(2 ** 24 - 1))).toBeCloseTo(-0.01, 10);
    expect(decodeGsiDemPixel(...rgb(2 ** 24 - 1234))).toBeCloseTo(-12.34, 10);
  });

  it("欠損値 2^23 を null として返し、両側の境界値は標高として返す", () => {
    expect(decodeGsiDemPixel(...rgb(2 ** 23))).toBeNull();
    expect(decodeGsiDemPixel(...rgb(2 ** 23 - 1))).toBeCloseTo(83886.07, 2);
    expect(decodeGsiDemPixel(...rgb(2 ** 23 + 1))).toBeCloseTo(-83886.07, 2);
  });
});

describe("encodeTerrariumElevation", () => {
  it.each([0, 123.5, -10.25, 1400])("terrarium 形式に往復変換できる: %sm", (elevation) => {
    const encoded = encodeTerrariumElevation(elevation);
    expect(unpackTerrarium(encoded.r, encoded.g, encoded.b)).toBeCloseTo(elevation, 3);
  });

  it("段彩の番兵値 -10000m を往復変換できる", () => {
    const encoded = encodeTerrariumElevation(TINT_MISSING_ELEVATION_M);
    expect(unpackTerrarium(encoded.r, encoded.g, encoded.b)).toBeCloseTo(TINT_MISSING_ELEVATION_M, 3);
  });
});

describe("convertGsiDemRgbaToTerrariumRgba", () => {
  it("有効値を terrarium に変換し、3D 用の欠損は 0m にする", () => {
    const source = new Uint8ClampedArray([...rgb(12345), 255, ...rgb(2 ** 23), 255]);
    const converted = convertGsiDemRgbaToTerrariumRgba(source, 2, 1, TERRAIN_MISSING_ELEVATION_M);
    const first = encodeTerrariumElevation(123.45);
    const second = encodeTerrariumElevation(0);
    expect([converted[0], converted[1], converted[2]]).toEqual([first.r, first.g, first.b]);
    expect([converted[4], converted[5], converted[6]]).toEqual([second.r, second.g, second.b]);
    expect(converted[3]).toBe(255);
    expect(converted[7]).toBe(255);
  });

  it("段彩用の欠損は低い番兵値にする", () => {
    const source = new Uint8ClampedArray([...rgb(2 ** 23), 255]);
    const converted = convertGsiDemRgbaToTerrariumRgba(source, 1, 1, TINT_MISSING_ELEVATION_M);
    const encoded = encodeTerrariumElevation(TINT_MISSING_ELEVATION_M);
    expect([converted[0], converted[1], converted[2]]).toEqual([encoded.r, encoded.g, encoded.b]);
  });

  it("入力サイズが合わない場合はエラーにする", () => {
    expect(() => convertGsiDemRgbaToTerrariumRgba(new Uint8ClampedArray(3), 1, 1, 0)).toThrow(/size/i);
  });
});

describe("createFlatTerrariumRgba", () => {
  it("全画素同じ標高の RGBA を作る", () => {
    const flat = createFlatTerrariumRgba(2, 2, 0);
    const encoded = encodeTerrariumElevation(0);
    expect(flat).toHaveLength(16);
    for (let index = 0; index < 4; index += 1) {
      expect([flat[index * 4], flat[index * 4 + 1], flat[index * 4 + 2], flat[index * 4 + 3]]).toEqual([
        encoded.r,
        encoded.g,
        encoded.b,
        255,
      ]);
    }
  });
});
