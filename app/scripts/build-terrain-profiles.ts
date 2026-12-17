import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { createCurlFallbackBinaryFetcher } from "../lib/terrain/curlBinaryFetch";
import { createCurlFallbackTextFetcher } from "../lib/terrain/curlTextFetch";
import { createCachedGsiDemTileFetcher, readCachedGsiTileAccessedAt } from "../lib/terrain/demTileCache";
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
  const usedDatasets = datasets.data.datasets.filter((dataset) => usedDatasetIds.has(dataset.id));
  if (usedDatasets.length !== usedDatasetIds.size) throw new Error("断面が参照する地形データセットが見つかりません");
  const cacheDirForDataset = (datasetId: string) => (datasetId === "gsi-dem10b" ? cacheDir : path.join(cacheDir, datasetId));
  const fetchText = createCurlFallbackTextFetcher();
  const fetchBinary = createCurlFallbackBinaryFetcher();
  const fetchers = new Map(
    usedDatasets.map((dataset) => [
      dataset.id,
      createCachedGsiDemTileFetcher({ cacheDir: cacheDirForDataset(dataset.id), dataset, fetchText, fetchBinary }),
    ]),
  );
  const accessedAt = new Date().toISOString().slice(0, 10);
  const outputs = await buildTerrainProfileOutputs({
    definitions: profiles.data.profiles,
    datasets: datasets.data.datasets,
    fetchTileForDataset: (dataset, coord) => {
      const fetcher = fetchers.get(dataset.id);
      if (!fetcher) throw new Error(`dataset not found: ${dataset.id}`);
      return fetcher(coord);
    },
    accessedAt,
    tileAccessedAtForDataset: (dataset, coord) => readCachedGsiTileAccessedAt(cacheDirForDataset(dataset.id), coord),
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
