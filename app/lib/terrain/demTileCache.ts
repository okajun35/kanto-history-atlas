import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type { TextResponseFetcher } from "./curlTextFetch";
import type { TileCoord } from "./elevationSampling";
import type { TileGridFetcher } from "./profileOutput";
import type { TerrainDataset } from "./terrainDatasets";
import { elevationProviderById } from "./terrainProvider";

function cachePaths(cacheDir: string, coord: TileCoord): { text: string; missing: string } {
  const base = `${coord.z}-${coord.x}-${coord.y}`;
  return {
    text: path.join(cacheDir, `${base}.txt`),
    missing: path.join(cacheDir, `${base}.404`),
  };
}

async function readCachedFile(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export function createCachedGsiTextTileFetcher(options: {
  cacheDir: string;
  dataset: TerrainDataset;
  fetchText?: TextResponseFetcher;
}): TileGridFetcher {
  const provider = elevationProviderById(options.dataset.provider);
  const fetchText = options.fetchText ?? (async (url: string) => fetch(url));
  return async (coord) => {
    const paths = cachePaths(options.cacheDir, coord);
    const cachedMissing = await readCachedFile(paths.missing);
    if (cachedMissing !== null) return null;
    const cachedText = await readCachedFile(paths.text);
    if (cachedText !== null) return provider.parseTextTile(cachedText);

    const url = provider.textTileUrl(options.dataset, coord.z, coord.x, coord.y);
    const response = await fetchText(url);
    await mkdir(options.cacheDir, { recursive: true });
    if (response.status === 404) {
      await writeFile(paths.missing, "missing\n", "utf8");
      return null;
    }
    if (!response.ok) {
      throw new Error(`DEM text tile request failed (${response.status}) for ${url}`);
    }
    const text = await response.text();
    const tile = provider.parseTextTile(text);
    await writeFile(paths.text, text, "utf8");
    return tile;
  };
}
