import { bilinearElevationAtLonLat, collectRequiredTileCoords, type TileCoord } from "./elevationSampling";
import { planProfileSamples } from "./profileComputation";
import { computeTerrainProfile, fetchTileGrids, type TileGridFetcher } from "./profileOutput";
import type { TerrainProfileOutput } from "./profileOutputSchema";
import type { TerrainDataset } from "./terrainDatasets";
import { elevationProviderById } from "./terrainProvider";
import type { TerrainProfileDefinition } from "./terrainProfiles";

function tileKey(coord: TileCoord): string {
  return `${coord.z}/${coord.x}/${coord.y}`;
}

export type TileAccessedAtLookup = (coord: TileCoord) => Promise<string | null>;

function dateOnly(value: string): string | null {
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  return new Date(time).toISOString().slice(0, 10);
}

export function oldestAccessedAtDate(accessedAts: readonly string[], fallbackAccessedAt: string): string {
  const dates = accessedAts.flatMap((value) => {
    const normalized = dateOnly(value);
    return normalized === null ? [] : [normalized];
  });
  if (dates.length > 0) return dates.reduce((oldest, value) => (value < oldest ? value : oldest));
  const fallback = dateOnly(fallbackAccessedAt);
  return fallback ?? fallbackAccessedAt.slice(0, 10);
}

export async function buildTerrainProfileOutputs(options: {
  definitions: readonly TerrainProfileDefinition[];
  datasets: readonly TerrainDataset[];
  fetchTile: TileGridFetcher;
  accessedAt: string;
  tileAccessedAt?: TileAccessedAtLookup;
  concurrency?: number;
  retries?: number;
}): Promise<TerrainProfileOutput[]> {
  const datasets = new Map(options.datasets.map((dataset) => [dataset.id, dataset]));
  const plans = options.definitions.map((definition) => {
    const dataset = datasets.get(definition.dataset_id);
    if (!dataset) throw new Error(`unknown terrain dataset: ${definition.dataset_id}`);
    const provider = elevationProviderById(dataset.provider);
    const positions = planProfileSamples(definition.geometry, definition.sampling_interval_m, dataset.ellipsoid).map(
      (sample) => [sample.lon, sample.lat] as [number, number],
    );
    const coords = collectRequiredTileCoords(positions, dataset.text_zoom, provider.tileSizePx);
    return { definition, dataset, provider, coords };
  });

  const allCoords = plans.flatMap((plan) => plan.coords);
  const tileGrids = await fetchTileGrids(allCoords, options.fetchTile, {
    concurrency: options.concurrency ?? 2,
    retries: options.retries ?? 1,
  });

  return Promise.all(
    plans.map(async (plan) => {
      const getTile = (z: number, x: number, y: number) => {
        const key = tileKey({ z, x, y });
        return tileGrids.has(key) ? (tileGrids.get(key) ?? null) : null;
      };
      const uniqueCoords = [...new Map(plan.coords.map((coord) => [tileKey(coord), coord])).values()];
      const tileAccessedAts = options.tileAccessedAt
        ? (await Promise.all(uniqueCoords.map((coord) => options.tileAccessedAt?.(coord)))).flatMap((value) =>
            value ? [value] : [],
          )
        : [];
      const accessedAt = oldestAccessedAtDate(tileAccessedAts, options.accessedAt);
      return computeTerrainProfile(
        plan.definition,
        plan.dataset,
        (lon, lat) => bilinearElevationAtLonLat(lon, lat, plan.dataset.text_zoom, plan.provider.tileSizePx, getTile),
        accessedAt,
      );
    }),
  );
}
