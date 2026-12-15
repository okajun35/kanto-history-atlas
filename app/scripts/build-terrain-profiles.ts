import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { createCurlFallbackTextFetcher } from "../lib/terrain/curlTextFetch";
import { createCachedGsiTextTileFetcher, readCachedGsiTileAccessedAt } from "../lib/terrain/demTileCache";
import { writeGeneratedJsonFilesAtomically } from "../lib/terrain/generatedFiles";
import { buildTerrainProfileOutputs } from "../lib/terrain/profileBuild";
import { loadRouteSegmentCatalogFromSeedFiles } from "../lib/terrain/seedRouteSegments";
import { formatTerrainValidationErrors, validateTerrainDatasets } from "../lib/terrain/terrainDatasets";
import { validateTerrainProfiles } from "../lib/terrain/terrainProfiles";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const regionsPath = path.join(appRoot, "data", "regions.json");
const datasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const profilesPath = path.join(appRoot, "data", "terrain", "profiles.json");
const cacheDir = path.join(appRoot, "data-src", "dem-cache");
const outputDir = path.join(appRoot, "public", "data", "terrain", "profiles");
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
  const routeSegments = loadRouteSegmentCatalogFromSeedFiles(seedDir);
  const profiles = validateTerrainProfiles(readJson(profilesPath), {
    regions: regions.data.regions,
    datasets: datasets.data.datasets,
    routeSegments,
  });
  if (!profiles.ok) {
    throw new Error(`地形断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(profiles.errors)}`);
  }

  const usedDatasetIds = new Set(profiles.data.profiles.map((profile) => profile.dataset_id));
  if (usedDatasetIds.size !== 1) {
    throw new Error("build-terrain-profiles は現時点では 1 つのデータセットに統一した断面だけを生成できます");
  }
  const datasetId = [...usedDatasetIds][0];
  const dataset = datasets.data.datasets.find((candidate) => candidate.id === datasetId);
  if (!dataset) throw new Error(`dataset not found: ${datasetId}`);

  const fetchTile = createCachedGsiTextTileFetcher({ cacheDir, dataset, fetchText: createCurlFallbackTextFetcher() });
  const accessedAt = new Date().toISOString().slice(0, 10);
  const outputs = await buildTerrainProfileOutputs({
    definitions: profiles.data.profiles,
    datasets: datasets.data.datasets,
    fetchTile,
    accessedAt,
    tileAccessedAt: (coord) => readCachedGsiTileAccessedAt(cacheDir, coord),
    concurrency: 2,
    retries: 1,
    routeSegments,
  });

  mkdirSync(outputDir, { recursive: true });
  await writeGeneratedJsonFilesAtomically(
    outputs.map((output) => ({ fileName: `${output.slug}.json`, data: output })),
    outputDir,
  );

  for (const output of outputs) {
    console.log(
      [
        `generated public/data/terrain/profiles/${output.slug}.json`,
        `length=${output.statistics.total_length_m}m`,
        `elev=${output.statistics.min_elevation_m ?? "-"}..${output.statistics.max_elevation_m ?? "-"}m`,
        `ascent=${output.statistics.cumulative_ascent_m ?? "-"}m`,
        `descent=${output.statistics.cumulative_descent_m ?? "-"}m`,
        `missing=${output.statistics.missing_sample_count}/${output.samples.length}`,
      ].join(" "),
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
