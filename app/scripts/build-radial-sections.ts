import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { createCurlFallbackTextFetcher } from "../lib/terrain/curlTextFetch";
import { createCachedGsiTextTileFetcher, readCachedGsiTileAccessedAt } from "../lib/terrain/demTileCache";
import { writeGeneratedJsonFilesAtomically } from "../lib/terrain/generatedFiles";
import { buildRadialSectionOutputs } from "../lib/terrain/radialBuild";
import { validateRadialDefinitions } from "../lib/terrain/radialDefinitions";
import { loadRadialMarkerCatalogFromSeedFiles } from "../lib/terrain/radialMarkers";
import { formatTerrainValidationErrors, validateTerrainDatasets } from "../lib/terrain/terrainDatasets";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const regionsPath = path.join(appRoot, "data", "regions.json");
const datasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const radialsPath = path.join(appRoot, "data", "terrain", "radials.json");
const cacheDir = path.join(appRoot, "data-src", "dem-cache");
const outputDir = path.join(appRoot, "public", "data", "terrain", "radials");
const seedDir = path.join(appRoot, "data", "seed");

function readJson(filePath: string): unknown {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

async function main(): Promise<void> {
  const regions = loadRegionRegistryFile(regionsPath);
  if (!regions.ok) {
    throw new Error(`地域レジストリの検証に失敗しました。\n${formatRegionErrors(regions.errors)}`);
  }
  const datasets = validateTerrainDatasets(readJson(datasetsPath));
  if (!datasets.ok) {
    throw new Error(`地形データセット定義の検証に失敗しました。\n${formatTerrainValidationErrors(datasets.errors)}`);
  }
  const markerScenarios = loadRadialMarkerCatalogFromSeedFiles(seedDir);
  const radials = validateRadialDefinitions(readJson(radialsPath), {
    regions: regions.data.regions,
    datasets: datasets.data.datasets,
    markerScenarios,
  });
  if (!radials.ok) {
    throw new Error(`全方位断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(radials.errors)}`);
  }
  if (radials.data.radials.length === 0) {
    console.log("skipped: no radial sections are defined");
    return;
  }

  const usedDatasetIds = new Set(radials.data.radials.map((radial) => radial.dataset_id));
  if (usedDatasetIds.size !== 1) {
    throw new Error("build-radial-sections は現時点では 1 つのデータセットに統一した全方位断面だけを生成できます");
  }
  const datasetId = [...usedDatasetIds][0];
  const dataset = datasets.data.datasets.find((candidate) => candidate.id === datasetId);
  if (!dataset) throw new Error(`dataset not found: ${datasetId}`);

  const fetchTile = createCachedGsiTextTileFetcher({ cacheDir, dataset, fetchText: createCurlFallbackTextFetcher() });
  const outputs = await buildRadialSectionOutputs({
    definitions: radials.data.radials,
    datasets: datasets.data.datasets,
    markerScenarios,
    fetchTile,
    accessedAt: new Date().toISOString().slice(0, 10),
    tileAccessedAt: (coord) => readCachedGsiTileAccessedAt(cacheDir, coord),
    concurrency: 2,
    retries: 1,
  });

  mkdirSync(outputDir, { recursive: true });
  await writeGeneratedJsonFilesAtomically(
    outputs.map((output) => ({ fileName: `${output.slug}.json`, data: output })),
    outputDir,
  );

  for (const output of outputs) {
    console.log(
      [
        `generated public/data/terrain/radials/${output.slug}.json`,
        `rays=${output.statistics.ray_count}`,
        `angle=${output.statistics.lowest_max_elevation_angle_deg ?? "-"}..${output.statistics.highest_max_elevation_angle_deg ?? "-"}deg`,
        `highest=${output.statistics.highest_max_elevation_angle_azimuth_deg ?? "-"}deg`,
        `lowest=${output.statistics.lowest_max_elevation_angle_azimuth_deg ?? "-"}deg`,
        `missing-rays=${output.statistics.missing_ray_azimuths_deg.join(",") || "-"}`,
        `markers=${output.markers.length}`,
      ].join(" "),
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
