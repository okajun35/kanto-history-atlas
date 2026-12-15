import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { buildSeedSql } from "../lib/seed/sql";
import { terrainProfileValidationReferences } from "../lib/terrain/generatedProfiles";
import { validateRadialDefinitions } from "../lib/terrain/radialDefinitions";
import { loadRadialMarkerCatalogFromSeedFiles } from "../lib/terrain/radialMarkers";
import { loadRouteSegmentCatalogFromSeedFiles } from "../lib/terrain/seedRouteSegments";
import { formatTerrainValidationErrors, validateTerrainDatasets } from "../lib/terrain/terrainDatasets";
import { validateTerrainProfiles } from "../lib/terrain/terrainProfiles";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const regionsPath = path.join(appRoot, "data", "regions.json");
const outputDir = path.join(appRoot, "seeds");
const terrainDatasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const terrainProfilesPath = path.join(appRoot, "data", "terrain", "profiles.json");
const terrainRadialsPath = path.join(appRoot, "data", "terrain", "radials.json");
const generatedTerrainProfilesDir = path.join(appRoot, "public", "data", "terrain", "profiles");

function readJson(filePath: string): unknown {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function main(): void {
  const regions = loadRegionRegistryFile(regionsPath);
  if (!regions.ok) {
    console.error(`地域レジストリの検証に失敗しました。\n${formatRegionErrors(regions.errors)}`);
    process.exitCode = 1;
    return;
  }

  const datasets = validateTerrainDatasets(readJson(terrainDatasetsPath));
  if (!datasets.ok) {
    console.error(`地形データセット定義の検証に失敗しました。\n${formatTerrainValidationErrors(datasets.errors)}`);
    process.exitCode = 1;
    return;
  }
  const profiles = validateTerrainProfiles(readJson(terrainProfilesPath), {
    regions: regions.data.regions,
    datasets: datasets.data.datasets,
    routeSegments: loadRouteSegmentCatalogFromSeedFiles(seedDir),
  });
  if (!profiles.ok) {
    console.error(`地形断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(profiles.errors)}`);
    process.exitCode = 1;
    return;
  }

  const markerScenarios = loadRadialMarkerCatalogFromSeedFiles(seedDir);
  const radials = validateRadialDefinitions(readJson(terrainRadialsPath), {
    regions: regions.data.regions,
    datasets: datasets.data.datasets,
    markerScenarios,
  });
  if (!radials.ok) {
    console.error(`全方位断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(radials.errors)}`);
    process.exitCode = 1;
    return;
  }

  const result = loadSeedDataFiles(seedDir, regions.data, {
    terrainProfiles: terrainProfileValidationReferences(profiles.data.profiles, generatedTerrainProfilesDir),
    radialSections: radials.data.radials.map((radial) => ({ slug: radial.slug, region_slug: radial.region_slug })),
  });
  if (!result.ok) {
    console.error(`シードデータの検証に失敗しました。\n${formatLoadSeedErrors(result.errors)}`);
    process.exitCode = 1;
    return;
  }

  mkdirSync(outputDir, { recursive: true });
  for (const seed of result.seeds) {
    const outputPath = path.join(outputDir, `${seed.data.scenario.slug}.sql`);
    writeFileSync(outputPath, buildSeedSql(seed.data), "utf8");
    console.log(`generated ${path.relative(appRoot, outputPath)}`);
  }
}

main();
