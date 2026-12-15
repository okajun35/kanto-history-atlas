import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { buildSeedSql } from "../lib/seed/sql";
import { terrainProfileValidationReferences } from "../lib/terrain/generatedProfiles";
import { loadRouteSegmentCatalogFromSeedFiles } from "../lib/terrain/seedRouteSegments";
import { formatTerrainValidationErrors, validateTerrainDatasets } from "../lib/terrain/terrainDatasets";
import { validateTerrainProfiles } from "../lib/terrain/terrainProfiles";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const regionsPath = path.join(appRoot, "data", "regions.json");
const outputDir = path.join(appRoot, "seeds");
const terrainDatasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const terrainProfilesPath = path.join(appRoot, "data", "terrain", "profiles.json");
const generatedTerrainProfilesDir = path.join(appRoot, "public", "data", "terrain", "profiles");

const regions = loadRegionRegistryFile(regionsPath);
if (!regions.ok) {
  console.error(`地域レジストリの検証に失敗しました。\n${formatRegionErrors(regions.errors)}`);
  process.exitCode = 1;
} else {
  const datasets = validateTerrainDatasets(JSON.parse(readFileSync(terrainDatasetsPath, "utf8")));
  const profiles = datasets.ok
    ? validateTerrainProfiles(JSON.parse(readFileSync(terrainProfilesPath, "utf8")), {
        regions: regions.data.regions,
        datasets: datasets.data.datasets,
        routeSegments: loadRouteSegmentCatalogFromSeedFiles(seedDir),
      })
    : null;
  if (!datasets.ok || !profiles?.ok) {
    const errors = !datasets.ok ? datasets.errors : profiles && !profiles.ok ? profiles.errors : [];
    console.error(`地形断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(errors)}`);
    process.exitCode = 1;
  } else {
    const result = loadSeedDataFiles(seedDir, regions.data, {
      terrainProfiles: terrainProfileValidationReferences(profiles.data.profiles, generatedTerrainProfilesDir),
    });
    if (!result.ok) {
      console.error(`シードデータの検証に失敗しました。\n${formatLoadSeedErrors(result.errors)}`);
      process.exitCode = 1;
    } else {
      mkdirSync(outputDir, { recursive: true });
      for (const seed of result.seeds) {
        const outputPath = path.join(outputDir, `${seed.data.scenario.slug}.sql`);
        writeFileSync(outputPath, buildSeedSql(seed.data), "utf8");
        console.log(`generated ${path.relative(appRoot, outputPath)}`);
      }
    }
  }
}
