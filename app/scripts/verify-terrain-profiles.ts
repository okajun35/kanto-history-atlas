import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { loadRouteSegmentCatalogFromSeedFiles } from "../lib/terrain/seedRouteSegments";
import { formatTerrainValidationErrors, validateTerrainDatasets } from "../lib/terrain/terrainDatasets";
import { validateTerrainProfiles } from "../lib/terrain/terrainProfiles";
import { verifyGeneratedRouteProfileGeometry } from "../lib/terrain/terrainVerify";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const regionsPath = path.join(appRoot, "data", "regions.json");
const datasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const profilesPath = path.join(appRoot, "data", "terrain", "profiles.json");
const seedDir = path.join(appRoot, "data", "seed");
const generatedTerrainProfilesDir = path.join(appRoot, "public", "data", "terrain", "profiles");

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

  const result = await verifyGeneratedRouteProfileGeometry({
    definitions: profiles.data.profiles,
    routeSegments,
    readOutput: async (slug) => {
      const outputPath = path.join(generatedTerrainProfilesDir, `${slug}.json`);
      return existsSync(outputPath) ? readJson(outputPath) : null;
    },
  });

  for (const slug of result.checked) {
    console.log(`ok ${slug}: geometry_hash matches the current seed segment coordinates`);
  }
  for (const slug of result.skipped) {
    console.log(`skipped ${slug}: generated profile JSON is missing`);
  }
  if (result.checked.length === 0 && result.skipped.length === 0 && result.issues.length === 0) {
    console.log("skipped: no route terrain profiles are defined");
  }
  if (!result.ok) {
    for (const issue of result.issues) {
      console.error(`${issue.slug}: ${issue.message}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
