import type { DemTileGrid } from "./demTextTile";
import { planProfileSamples, computeProfileStatistics, type ProfileStatisticSample } from "./profileComputation";
import { terrainProfileOutputSchema, type TerrainProfileOutput, type TerrainProfileRoadOutput } from "./profileOutputSchema";
import type { TerrainDataset } from "./terrainDatasets";
import type { TerrainProfileDefinition } from "./terrainProfiles";
import type { TileCoord } from "./elevationSampling";

export type TerrainProfileComputationDefinition = TerrainProfileDefinition & {
  geometry: [number, number][];
  road?: TerrainProfileRoadOutput;
};

export const PROFILE_ALGORITHM_VERSION = "profile-v1";
export const PROFILE_SLOPE_WINDOW_M = 100;

function roundTo(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round((value + Number.EPSILON) * scale) / scale;
}

export function computeTerrainProfile(
  definition: TerrainProfileComputationDefinition,
  dataset: TerrainDataset,
  sampleElevation: (lon: number, lat: number) => number | null,
  accessedAt: string,
): TerrainProfileOutput {
  const planned = planProfileSamples(definition.geometry, definition.sampling_interval_m, dataset.ellipsoid);
  const rawSamples: Array<ProfileStatisticSample & { lon: number; lat: number }> = planned.map((sample) => ({
    d_m: sample.d_m,
    lon: sample.lon,
    lat: sample.lat,
    elev_m: sampleElevation(sample.lon, sample.lat),
  }));
  const statistics = computeProfileStatistics(rawSamples, PROFILE_SLOPE_WINDOW_M);
  const output = {
    ...definition,
    dataset,
    accessed_at: accessedAt,
    algorithm_version: PROFILE_ALGORITHM_VERSION,
    interpolation: "bilinear" as const,
    smoothing: "none" as const,
    slope_window_m: PROFILE_SLOPE_WINDOW_M,
    ellipsoid: dataset.ellipsoid,
    samples: rawSamples.map((sample) => ({
      d_m: Math.round(sample.d_m),
      lon: roundTo(sample.lon, 6),
      lat: roundTo(sample.lat, 6),
      elev_m: sample.elev_m === null ? null : roundTo(sample.elev_m, 1),
    })),
    statistics,
  };
  return terrainProfileOutputSchema.parse(output);
}

export type TileGridFetcher = (coord: TileCoord) => Promise<DemTileGrid | null>;

function tileKey(coord: TileCoord): string {
  return `${coord.z}/${coord.x}/${coord.y}`;
}

export async function fetchTileGrids(
  coords: readonly TileCoord[],
  fetchTile: TileGridFetcher,
  options: { concurrency?: number; retries?: number } = {},
): Promise<Map<string, DemTileGrid | null>> {
  const concurrency = Math.max(1, Math.floor(options.concurrency ?? 2));
  const retries = Math.max(0, Math.floor(options.retries ?? 1));
  const uniqueCoords = [...new Map(coords.map((coord) => [tileKey(coord), coord])).values()];
  const results = new Map<string, DemTileGrid | null>();
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < uniqueCoords.length) {
      const coord = uniqueCoords[nextIndex];
      nextIndex += 1;
      let lastError: unknown = null;
      for (let attempt = 0; attempt <= retries; attempt += 1) {
        if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 250));
        try {
          results.set(tileKey(coord), await fetchTile(coord));
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (lastError !== null) {
        const message = lastError instanceof Error ? lastError.message : String(lastError);
        throw new Error(`failed to fetch DEM tile ${tileKey(coord)}: ${message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, uniqueCoords.length) }, () => worker()));
  return results;
}
