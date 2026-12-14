import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import type { TextResponseFetcher } from "./curlTextFetch";
import type { TileCoord } from "./elevationSampling";
import type { TileGridFetcher } from "./profileOutput";
import type { TerrainDataset } from "./terrainDatasets";
import { elevationProviderById } from "./terrainProvider";

function cachePaths(cacheDir: string, coord: TileCoord): { text: string; missing: string; meta: string } {
  const base = `${coord.z}-${coord.x}-${coord.y}`;
  return {
    text: path.join(cacheDir, `${base}.txt`),
    missing: path.join(cacheDir, `${base}.404`),
    meta: path.join(cacheDir, `${base}.meta.json`),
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

function isoDateOnly(value: string): string | null {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toISOString().slice(0, 10);
}

async function writeCacheMeta(metaPath: string, accessedAt: string): Promise<void> {
  await writeFile(metaPath, `${JSON.stringify({ accessed_at: accessedAt })}\n`, "utf8");
}

export async function readCachedGsiTileAccessedAt(cacheDir: string, coord: TileCoord): Promise<string | null> {
  const paths = cachePaths(cacheDir, coord);
  const cachedMissing = await readCachedFile(paths.missing);
  const cachedText = await readCachedFile(paths.text);
  const artifactPath = cachedMissing !== null ? paths.missing : cachedText !== null ? paths.text : null;
  if (artifactPath === null) return null;

  const metaText = await readCachedFile(paths.meta);
  if (metaText !== null) {
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(metaText);
    } catch {
      parsed = null;
    }
    if (typeof parsed === "object" && parsed !== null && "accessed_at" in parsed) {
      const accessedAt = (parsed as { accessed_at?: unknown }).accessed_at;
      if (typeof accessedAt === "string") {
        const dateOnly = isoDateOnly(accessedAt);
        if (dateOnly !== null) return dateOnly;
      }
    }
  }

  const artifactStat = await stat(artifactPath);
  return artifactStat.mtime.toISOString().slice(0, 10);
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
      const accessedAt = new Date().toISOString();
      await writeFile(paths.missing, "missing\n", "utf8");
      await writeCacheMeta(paths.meta, accessedAt);
      return null;
    }
    if (!response.ok) {
      throw new Error(`DEM text tile request failed (${response.status}) for ${url}`);
    }
    const text = await response.text();
    const tile = provider.parseTextTile(text);
    const accessedAt = new Date().toISOString();
    await writeFile(paths.text, text, "utf8");
    await writeCacheMeta(paths.meta, accessedAt);
    return tile;
  };
}
