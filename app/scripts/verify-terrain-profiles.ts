import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { validateRadialDefinitions } from "../lib/terrain/radialDefinitions";
import { loadRadialMarkerCatalogFromSeedFiles } from "../lib/terrain/radialMarkers";
import { loadRouteSegmentCatalogFromSeedFiles } from "../lib/terrain/seedRouteSegments";
import { formatTerrainValidationErrors, validateTerrainDatasets } from "../lib/terrain/terrainDatasets";
import { validateTerrainProfiles } from "../lib/terrain/terrainProfiles";
import { verifyGeneratedRadialGeometry, verifyGeneratedRouteProfileGeometry } from "../lib/terrain/terrainVerify";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const regionsPath = path.join(appRoot, "data", "regions.json");
const datasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const profilesPath = path.join(appRoot, "data", "terrain", "profiles.json");
const radialsPath = path.join(appRoot, "data", "terrain", "radials.json");
const seedDir = path.join(appRoot, "data", "seed");
const generatedTerrainProfilesDir = path.join(appRoot, "public", "data", "terrain", "profiles");
const generatedTerrainRadialsDir = path.join(appRoot, "public", "data", "terrain", "radials");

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

  const routeResult = await verifyGeneratedRouteProfileGeometry({
    definitions: profiles.data.profiles,
    routeSegments,
    readOutput: async (slug) => {
      const outputPath = path.join(generatedTerrainProfilesDir, `${slug}.json`);
      return existsSync(outputPath) ? readJson(outputPath) : null;
    },
  });

  for (const slug of routeResult.checked) {
    console.log(`ok ${slug}: geometry_hash matches the current seed segment coordinates`);
  }
  for (const slug of routeResult.skipped) {
    console.log(`skipped ${slug}: generated profile JSON is missing`);
  }
  if (routeResult.checked.length === 0 && routeResult.skipped.length === 0 && routeResult.issues.length === 0) {
    console.log("skipped: no route terrain profiles are defined");
  }
  for (const issue of routeResult.issues) {
    console.error(`${issue.slug}: ${issue.message}`);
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
  const radialResult = await verifyGeneratedRadialGeometry({
    definitions: radials.data.radials,
    markerScenarios,
    readOutput: async (slug) => {
      const outputPath = path.join(generatedTerrainRadialsDir, `${slug}.json`);
      return existsSync(outputPath) ? readJson(outputPath) : null;
    },
  });
  for (const slug of radialResult.checked) {
    console.log(`ok ${slug}: geometry_hash matches the current definition and marker coordinates`);
  }
  for (const slug of radialResult.skipped) {
    console.log(`skipped ${slug}: generated radial section JSON is missing`);
  }
  for (const issue of radialResult.issues) {
    console.error(`${issue.slug}: ${issue.message}`);
  }

  if (!routeResult.ok || !radialResult.ok) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
