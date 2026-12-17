import { bilinearElevationAtLonLat, collectRequiredTileCoords, type TileCoord } from "./elevationSampling";
import { planProfileSamples } from "./profileComputation";
import { roadSegmentGeometryHash } from "./geometryHash";
import { computeTerrainProfile, fetchTileGrids, type TerrainProfileComputationDefinition, type TileGridFetcher } from "./profileOutput";
import type { TerrainProfileOutput } from "./profileOutputSchema";
import { coordinatesWithDirection, findRouteSegmentCatalogEntry, type RouteSegmentCatalogEntry } from "./routeSegments";
import type { TerrainDataset } from "./terrainDatasets";
import { elevationProviderById } from "./terrainProvider";
import type { TerrainProfileDefinition } from "./terrainProfiles";

function tileKey(coord: TileCoord): string {
  return `${coord.z}/${coord.x}/${coord.y}`;
}


function resolveComputationDefinition(
  definition: TerrainProfileDefinition,
  routeSegments: readonly RouteSegmentCatalogEntry[] | undefined,
): TerrainProfileComputationDefinition {
  if (definition.mode === "cross_section") {
    if (!definition.geometry) throw new Error(`cross_section 断面 "${definition.slug}" に geometry がありません`);
    return definition as TerrainProfileComputationDefinition;
  }

  if (!definition.scenario_slug || !definition.road_slug || !definition.segment_id) {
    throw new Error(`route 断面 "${definition.slug}" の scenario_slug・road_slug・segment_id が不足しています`);
  }
  const segment = findRouteSegmentCatalogEntry(
    routeSegments ?? [],
    definition.scenario_slug,
    definition.road_slug,
    definition.segment_id,
  );
  if (!segment) {
    throw new Error(
      `route 断面 "${definition.slug}" が参照する区間（${definition.scenario_slug}/${definition.road_slug}/${definition.segment_id}）がシードに見つかりません`,
    );
  }
  const reverse = definition.reverse ?? false;
  return {
    ...definition,
    geometry: coordinatesWithDirection(segment.coordinates, reverse),
    road: {
      scenario_slug: segment.scenario_slug,
      road_slug: segment.road_slug,
      segment_id: segment.segment_id,
      road_name: segment.road_name,
      road_type: segment.road_type,
      period_label: segment.period_label,
      segment_certainty: segment.segment_certainty,
      origin: segment.origin,
      reverse,
      geometry_hash: roadSegmentGeometryHash(segment.coordinates),
    },
  };
}

export type TileAccessedAtLookup = (coord: TileCoord) => Promise<string | null>;
export type DatasetTileGridFetcher = (dataset: TerrainDataset, coord: TileCoord) => ReturnType<TileGridFetcher>;
export type DatasetTileAccessedAtLookup = (dataset: TerrainDataset, coord: TileCoord) => Promise<string | null>;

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
  fetchTile?: TileGridFetcher;
  fetchTileForDataset?: DatasetTileGridFetcher;
  accessedAt: string;
  tileAccessedAt?: TileAccessedAtLookup;
  tileAccessedAtForDataset?: DatasetTileAccessedAtLookup;
  concurrency?: number;
  retries?: number;
  routeSegments?: readonly RouteSegmentCatalogEntry[];
}): Promise<TerrainProfileOutput[]> {
  const datasets = new Map(options.datasets.map((dataset) => [dataset.id, dataset]));
  const plans = options.definitions.map((definition) => {
    const dataset = datasets.get(definition.dataset_id);
    if (!dataset) throw new Error(`unknown terrain dataset: ${definition.dataset_id}`);
    const provider = elevationProviderById(dataset.provider);
    const computationDefinition = resolveComputationDefinition(definition, options.routeSegments);
    const positions = planProfileSamples(computationDefinition.geometry, computationDefinition.sampling_interval_m, dataset.ellipsoid).map(
      (sample) => [sample.lon, sample.lat] as [number, number],
    );
    const coords = collectRequiredTileCoords(positions, dataset.text_zoom, provider.tileSizePx);
    return { definition: computationDefinition, dataset, provider, coords };
  });

  const plansByDataset = new Map<string, Array<{ plan: (typeof plans)[number]; index: number }>>();
  plans.forEach((plan, index) => {
    const group = plansByDataset.get(plan.dataset.id) ?? [];
    group.push({ plan, index });
    plansByDataset.set(plan.dataset.id, group);
  });

  const outputsByIndex = new Map<number, TerrainProfileOutput>();
  for (const [datasetId, datasetPlans] of plansByDataset) {
    const presentPlans = datasetPlans;
    const dataset = presentPlans[0]?.plan.dataset;
    if (!dataset) throw new Error(`dataset not found: ${datasetId}`);
    const fetchTile = options.fetchTileForDataset
      ? (coord: TileCoord) => options.fetchTileForDataset?.(dataset, coord) ?? Promise.resolve(null)
      : options.fetchTile;
    if (!fetchTile) throw new Error("fetchTile または fetchTileForDataset が必要です");
    const allCoords = presentPlans.flatMap(({ plan }) => plan.coords);
    const tileGrids = await fetchTileGrids(allCoords, fetchTile, {
      concurrency: options.concurrency ?? 2,
      retries: options.retries ?? 1,
    });

    await Promise.all(
      presentPlans.map(async ({ plan, index }) => {
        const getTile = (z: number, x: number, y: number) => {
          const key = tileKey({ z, x, y });
          return tileGrids.has(key) ? (tileGrids.get(key) ?? null) : null;
        };
        const uniqueCoords = [...new Map(plan.coords.map((coord) => [tileKey(coord), coord])).values()];
        const tileAccessedAts = options.tileAccessedAtForDataset
          ? (await Promise.all(uniqueCoords.map((coord) => options.tileAccessedAtForDataset?.(plan.dataset, coord)))).flatMap((value) =>
              value ? [value] : [],
            )
          : options.tileAccessedAt
            ? (await Promise.all(uniqueCoords.map((coord) => options.tileAccessedAt?.(coord)))).flatMap((value) =>
                value ? [value] : [],
              )
            : [];
        const accessedAt = oldestAccessedAtDate(tileAccessedAts, options.accessedAt);
        outputsByIndex.set(
          index,
          computeTerrainProfile(
            plan.definition,
            plan.dataset,
            (lon, lat) => bilinearElevationAtLonLat(lon, lat, plan.dataset.text_zoom, plan.provider.tileSizePx, getTile),
            accessedAt,
          ),
        );
      }),
    );
  }

  return plans.map((_plan, index) => {
    const output = outputsByIndex.get(index);
    if (!output) throw new Error("断面出力の生成に失敗しました");
    return output;
  });
}
