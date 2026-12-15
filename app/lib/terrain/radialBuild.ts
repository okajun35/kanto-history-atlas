import { bilinearElevationAtLonLat, collectRequiredTileCoords, type TileCoord } from "./elevationSampling";
import { oldestAccessedAtDate, type TileAccessedAtLookup } from "./profileBuild";
import { fetchTileGrids, type TileGridFetcher } from "./profileOutput";
import { buildRadialSection, planRadialRay, type RadialMarkerComputationInput } from "./radialComputation";
import { radialAzimuths, type RadialSectionDefinition } from "./radialDefinitions";
import type { RadialMarkerScenarioReference } from "./radialMarkers";
import { radialSectionOutputSchema, type RadialSectionOutput } from "./radialOutputSchema";
import type { TerrainDataset } from "./terrainDatasets";
import { elevationProviderById } from "./terrainProvider";

function tileKey(coord: TileCoord): string {
  return `${coord.z}/${coord.x}/${coord.y}`;
}

function markersForDefinition(
  definition: RadialSectionDefinition,
  markerScenarios: readonly RadialMarkerScenarioReference[],
): RadialMarkerComputationInput[] {
  if (!definition.marker_scenario_slug) return [];
  const scenario = markerScenarios.find((candidate) => candidate.scenario_slug === definition.marker_scenario_slug);
  if (!scenario) throw new Error(`放射断面 "${definition.slug}" の marker シナリオ "${definition.marker_scenario_slug}" が見つかりません`);
  const sitesBySlug = new Map(scenario.sites.map((site) => [site.site_slug, site]));
  return (definition.marker_site_slugs ?? []).map((siteSlug) => {
    const site = sitesBySlug.get(siteSlug);
    if (!site) throw new Error(`放射断面 "${definition.slug}" の marker 史跡 "${siteSlug}" が見つかりません`);
    if (!site.name || !site.site_type) throw new Error(`放射断面 "${definition.slug}" の marker 史跡 "${siteSlug}" に名称または種別がありません`);
    return {
      site_slug: site.site_slug,
      name: site.name,
      site_type: site.site_type,
      lon: site.lon,
      lat: site.lat,
      publish_status: site.publish_status,
    };
  });
}

export async function buildRadialSectionOutputs(options: {
  definitions: readonly RadialSectionDefinition[];
  datasets: readonly TerrainDataset[];
  markerScenarios: readonly RadialMarkerScenarioReference[];
  fetchTile: TileGridFetcher;
  accessedAt: string;
  tileAccessedAt?: TileAccessedAtLookup;
  concurrency?: number;
  retries?: number;
}): Promise<RadialSectionOutput[]> {
  const datasets = new Map(options.datasets.map((dataset) => [dataset.id, dataset]));
  const plans = options.definitions.map((definition) => {
    const dataset = datasets.get(definition.dataset_id);
    if (!dataset) throw new Error(`unknown terrain dataset: ${definition.dataset_id}`);
    const provider = elevationProviderById(dataset.provider);
    const positions = radialAzimuths(definition.azimuth_step_deg).flatMap((azimuthDeg) =>
      planRadialRay(definition.center, definition.radius_m, definition.sampling_interval_m, azimuthDeg, dataset.ellipsoid).map(
        (sample) => [sample.lon, sample.lat] as [number, number],
      ),
    );
    positions.push([...definition.center] as [number, number]);
    const coords = collectRequiredTileCoords(positions, dataset.text_zoom, provider.tileSizePx);
    return { definition, dataset, provider, coords, markers: markersForDefinition(definition, options.markerScenarios) };
  });

  const tileGrids = await fetchTileGrids(
    plans.flatMap((plan) => plan.coords),
    options.fetchTile,
    { concurrency: options.concurrency ?? 2, retries: options.retries ?? 1 },
  );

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
      const output = buildRadialSection({
        definition: plan.definition,
        dataset: plan.dataset,
        accessedAt: oldestAccessedAtDate(tileAccessedAts, options.accessedAt),
        sampleElevation: (lon, lat) => bilinearElevationAtLonLat(lon, lat, plan.dataset.text_zoom, plan.provider.tileSizePx, getTile),
        markers: plan.markers,
      });
      return radialSectionOutputSchema.parse(output);
    }),
  );
}
