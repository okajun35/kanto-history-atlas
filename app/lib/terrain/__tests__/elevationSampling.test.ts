import { describe, expect, it } from "vitest";

import type { DemTileGrid } from "../demTextTile";
import {
  bilinearElevationAtLonLat,
  collectRequiredTileCoords,
  globalPixelToLonLat,
  lonLatToGlobalPixel,
} from "../elevationSampling";

function grid(width: number, height: number, values: (number | null)[]): DemTileGrid {
  return { width, height, values };
}

describe("Web メルカトルの画素座標", () => {
  it("lon/lat と画素座標を往復する", () => {
    const point = lonLatToGlobalPixel(139.553, 35.318, 14, 256);
    const lonLat = globalPixelToLonLat(point.x, point.y, 14, 256);
    expect(lonLat[0]).toBeCloseTo(139.553, 10);
    expect(lonLat[1]).toBeCloseTo(35.318, 10);
  });
});

describe("bilinearElevationAtLonLat", () => {
  it("画素中心ではその画素の値を返し、中心間では双線形補間する", () => {
    const tile = grid(4, 4, [
      10, 20, 30, 40,
      110, 120, 130, 140,
      210, 220, 230, 240,
      310, 320, 330, 340,
    ]);
    const getTile = () => tile;

    const center = globalPixelToLonLat(0.5, 0.5, 0, 4);
    expect(bilinearElevationAtLonLat(center[0], center[1], 0, 4, getTile)).toBeCloseTo(10, 8);

    const halfway = globalPixelToLonLat(1.0, 1.0, 0, 4);
    expect(bilinearElevationAtLonLat(halfway[0], halfway[1], 0, 4, getTile)).toBeCloseTo((10 + 20 + 110 + 120) / 4, 8);
  });

  it("4近傍のどれかが欠損なら null を返す", () => {
    const tile = grid(2, 2, [10, null, 20, 30]);
    const point = globalPixelToLonLat(1.0, 1.0, 0, 2);
    expect(bilinearElevationAtLonLat(point[0], point[1], 0, 2, () => tile)).toBeNull();
  });

  it("タイル境界をまたぐ 4近傍では隣のタイルを使う", () => {
    const left = grid(4, 4, Array.from({ length: 16 }, () => 10));
    const right = grid(4, 4, Array.from({ length: 16 }, (_, index) => (index === 0 ? 30 : 10)));
    const tiles = new Map([
      ["1/0/0", left],
      ["1/1/0", right],
    ]);
    const getTile = (z: number, x: number, y: number) => tiles.get(`${z}/${x}/${y}`) ?? null;

    // x=3.5 は左タイルの最後の画素中心。ここではまだ左タイルだけで補間できる。
    const inside = globalPixelToLonLat(3.5, 0.5, 1, 4);
    expect(bilinearElevationAtLonLat(inside[0], inside[1], 1, 4, getTile)).toBeCloseTo(10, 8);

    // x=4.0 は左タイル画素3と右タイル画素0の中心間。上下も同じ値なので 20 になる。
    const boundary = globalPixelToLonLat(4.0, 0.5, 1, 4);
    expect(bilinearElevationAtLonLat(boundary[0], boundary[1], 1, 4, getTile)).toBeCloseTo(20, 8);
  });
});

describe("collectRequiredTileCoords", () => {
  it("補間に必要なタイルを重複なく集める", () => {
    const boundary = globalPixelToLonLat(4.0, 0.5, 1, 4);
    const coords = collectRequiredTileCoords([[boundary[0], boundary[1]]], 1, 4);
    expect(coords).toEqual(
      expect.arrayContaining([
        { z: 1, x: 0, y: 0 },
        { z: 1, x: 1, y: 0 },
      ]),
    );
    expect(new Set(coords.map((coord) => `${coord.z}/${coord.x}/${coord.y}`)).size).toBe(coords.length);
  });
});
