import type { DemTileGrid } from "./demTextTile";

export interface TileCoord {
  z: number;
  x: number;
  y: number;
}

export type DemTileLookup = (z: number, x: number, y: number) => DemTileGrid | null;

export function lonLatToGlobalPixel(lon: number, lat: number, z: number, tileSize: number): { x: number; y: number } {
  const scale = 2 ** z * tileSize;
  const clampedLat = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const latRadians = (clampedLat * Math.PI) / 180;
  return {
    x: ((lon + 180) / 360) * scale,
    y: ((1 - Math.log(Math.tan(latRadians) + 1 / Math.cos(latRadians)) / Math.PI) / 2) * scale,
  };
}

export function globalPixelToLonLat(x: number, y: number, z: number, tileSize: number): [number, number] {
  const scale = 2 ** z * tileSize;
  const lon = (x / scale) * 360 - 180;
  const mercatorY = Math.PI * (1 - (2 * y) / scale);
  const lat = (Math.atan(Math.sinh(mercatorY)) * 180) / Math.PI;
  return [lon, lat];
}

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function tileGridValue(tile: DemTileGrid, x: number, y: number): number | null {
  if (x < 0 || y < 0 || x >= tile.width || y >= tile.height) return null;
  return tile.values[y * tile.width + x] ?? null;
}

function valueAtGlobalCenterPixel(globalPixelX: number, globalPixelY: number, z: number, tileSize: number, getTile: DemTileLookup): number | null {
  const tileCount = 2 ** z;
  if (globalPixelY < 0 || globalPixelY >= tileCount * tileSize) return null;
  const tileX = positiveModulo(Math.floor(globalPixelX / tileSize), tileCount);
  const tileY = Math.floor(globalPixelY / tileSize);
  const tile = getTile(z, tileX, tileY);
  if (!tile) return null;
  const localX = positiveModulo(globalPixelX, tileSize);
  const localY = globalPixelY - tileY * tileSize;
  return tileGridValue(tile, localX, localY);
}

export function bilinearElevationAtLonLat(
  lon: number,
  lat: number,
  z: number,
  tileSize: number,
  getTile: DemTileLookup,
): number | null {
  const point = lonLatToGlobalPixel(lon, lat, z, tileSize);
  // Array cells represent pixel centers, whose global coordinates are integer + 0.5.
  const centerX = point.x - 0.5;
  const centerY = point.y - 0.5;
  const x0 = Math.floor(centerX);
  const y0 = Math.floor(centerY);
  const tx = centerX - x0;
  const ty = centerY - y0;

  const z00 = valueAtGlobalCenterPixel(x0, y0, z, tileSize, getTile);
  const z10 = valueAtGlobalCenterPixel(x0 + 1, y0, z, tileSize, getTile);
  const z01 = valueAtGlobalCenterPixel(x0, y0 + 1, z, tileSize, getTile);
  const z11 = valueAtGlobalCenterPixel(x0 + 1, y0 + 1, z, tileSize, getTile);
  if (z00 === null || z10 === null || z01 === null || z11 === null) return null;
  return z00 * (1 - tx) * (1 - ty) + z10 * tx * (1 - ty) + z01 * (1 - tx) * ty + z11 * tx * ty;
}

export function collectRequiredTileCoords(positions: readonly (readonly [number, number])[], z: number, tileSize: number): TileCoord[] {
  const coords = new Map<string, TileCoord>();
  const tileCount = 2 ** z;
  for (const [lon, lat] of positions) {
    const point = lonLatToGlobalPixel(lon, lat, z, tileSize);
    const centerX = point.x - 0.5;
    const centerY = point.y - 0.5;
    const x0 = Math.floor(centerX);
    const y0 = Math.floor(centerY);
    for (const pixelX of [x0, x0 + 1]) {
      for (const pixelY of [y0, y0 + 1]) {
        if (pixelY < 0 || pixelY >= tileCount * tileSize) continue;
        const x = positiveModulo(Math.floor(pixelX / tileSize), tileCount);
        const y = Math.floor(pixelY / tileSize);
        const key = `${z}/${x}/${y}`;
        if (!coords.has(key)) coords.set(key, { z, x, y });
      }
    }
  }
  return [...coords.values()].sort((left, right) => left.z - right.z || left.x - right.x || left.y - right.y);
}
