import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { buildPublicRegistry, validatePublicRegistry } from "../lib/history/publicRegistry";
import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { buildDraftScenario, buildPublicScenario, isScenarioPublished } from "../lib/seed/publicScenario";
import { loadGeneratedRadialSectionData } from "../lib/terrain/generatedRadialData";
import { loadGeneratedTerrainProfileData } from "../lib/terrain/generatedProfileData";
import { loadRadialMarkerCatalogFromSeedFiles } from "../lib/terrain/radialMarkers";
import { loadRouteSegmentCatalogFromSeedFiles } from "../lib/terrain/seedRouteSegments";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const regionsPath = path.join(appRoot, "data", "regions.json");
const outputDir = path.join(appRoot, "public", "data-drafts");
const scenariosOutputDir = path.join(outputDir, "scenarios");
const registryOutputPath = path.join(outputDir, "registry.json");
const terrainDatasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const terrainProfilesPath = path.join(appRoot, "data", "terrain", "profiles.json");
const generatedTerrainProfilesDir = path.join(appRoot, "public", "data", "terrain", "profiles");
const terrainRadialsPath = path.join(appRoot, "data", "terrain", "radials.json");
const generatedTerrainRadialsDir = path.join(appRoot, "public", "data", "terrain", "radials");

function main(): void {
  const regions = loadRegionRegistryFile(regionsPath);
  if (!regions.ok) {
    console.error(`地域レジストリの検証に失敗しました。\n${formatRegionErrors(regions.errors)}`);
    process.exitCode = 1;
    return;
  }

  const terrainProfiles = loadGeneratedTerrainProfileData({
    regions: regions.data.regions,
    terrainDatasetsPath,
    terrainProfilesPath,
    generatedTerrainProfilesDir,
    routeSegments: loadRouteSegmentCatalogFromSeedFiles(seedDir),
    includeDraftProfiles: true,
  });
  if (!terrainProfiles.ok) {
    console.error(terrainProfiles.message);
    process.exitCode = 1;
    return;
  }

  const markerScenarios = loadRadialMarkerCatalogFromSeedFiles(seedDir);
  const radialSections = loadGeneratedRadialSectionData({
    regions: regions.data.regions,
    terrainDatasetsPath,
    terrainRadialsPath,
    generatedTerrainRadialsDir,
    markerScenarios,
    includeDraftDependencies: true,
  });
  if (!radialSections.ok) {
    console.error(radialSections.message);
    process.exitCode = 1;
    return;
  }

  const result = loadSeedDataFiles(seedDir, regions.data, {
    terrainProfiles: terrainProfiles.data.references,
    radialSections: radialSections.data.references,
  });
  if (!result.ok) {
    console.error(`シードデータの検証に失敗しました。\n${formatLoadSeedErrors(result.errors)}`);
    process.exitCode = 1;
    return;
  }

  const draftScenarios = result.seeds.map((seed) => ({
    slug: seed.data.scenario.slug,
    data: isScenarioPublished(seed.data) ? buildPublicScenario(seed.data) : buildDraftScenario(seed.data),
  }));
  const registry = buildPublicRegistry(
    regions.data.regions,
    draftScenarios.map((scenario) => scenario.data),
    terrainProfiles.data.summaries,
    radialSections.data.summaries,
  );
  const registryValidation = validatePublicRegistry(registry);
  if (!registryValidation.ok) {
    console.error(`下書きレジストリの検証に失敗しました。\n${formatRegionErrors(registryValidation.errors)}`);
    process.exitCode = 1;
    return;
  }

  mkdirSync(scenariosOutputDir, { recursive: true });
  for (const scenario of draftScenarios) {
    const outputPath = path.join(scenariosOutputDir, `${scenario.slug}.json`);
    writeFileSync(outputPath, `${JSON.stringify(scenario.data, null, 2)}\n`, "utf8");
    console.log(`generated ${path.relative(appRoot, outputPath)}`);
  }
  writeFileSync(registryOutputPath, `${JSON.stringify(registryValidation.data, null, 2)}\n`, "utf8");
  console.log(`generated ${path.relative(appRoot, registryOutputPath)}`);
}

main();
