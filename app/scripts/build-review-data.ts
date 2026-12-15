import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { loadGeneratedRadialSectionData } from "../lib/terrain/generatedRadialData";
import { loadGeneratedTerrainProfileData } from "../lib/terrain/generatedProfileData";
import { loadRadialMarkerCatalogFromSeedFiles } from "../lib/terrain/radialMarkers";
import { loadRouteSegmentCatalogFromSeedFiles } from "../lib/terrain/seedRouteSegments";
import { matchClaimsToBriefClaims, parseKamakuraBrief } from "../lib/review/kamakuraBrief";
import { parseHakoneBrief } from "../lib/review/hakoneBrief";
import { renderScenarioReviewHtml } from "../lib/review/reviewHtml";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const regionsPath = path.join(appRoot, "data", "regions.json");
const outputDir = path.resolve(appRoot, "..", "tmp", "review");
const kamakuraBriefPath = path.resolve(appRoot, "..", "tmp", "kamakura-input", "kamakura-brief.md");
const hakoneBriefPath = path.resolve(appRoot, "..", "tmp", "hakone-input", "hakone-brief.md");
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

  const kamakuraBrief = existsSync(kamakuraBriefPath) ? parseKamakuraBrief(readFileSync(kamakuraBriefPath, "utf8")) : undefined;
  const hakoneBrief = existsSync(hakoneBriefPath) ? parseHakoneBrief(readFileSync(hakoneBriefPath, "utf8")) : undefined;
  mkdirSync(outputDir, { recursive: true });
  for (const seed of result.seeds) {
    const brief =
      seed.data.scenario.slug === "kamakura-natural-fortress"
        ? kamakuraBrief
        : seed.data.scenario.slug === "hakone-gateway-to-east"
          ? hakoneBrief
          : undefined;
    const html = renderScenarioReviewHtml(seed.data, brief ? { brief } : {});
    const outputPath = path.join(outputDir, `${seed.data.scenario.slug}.html`);
    writeFileSync(outputPath, html, "utf8");
    console.log(`generated ${path.relative(appRoot, outputPath)}`);
    if (brief) {
      const matches = matchClaimsToBriefClaims(seed.data.claims, brief.claims);
      console.log(
        `${seed.data.scenario.slug}: claims ${seed.data.claims.length}, brief claims ${brief.claims.length}, unmatched seed ${matches.unmatchedClaims.length}, unmatched brief ${matches.unmatchedBriefClaims.length}`,
      );
      if (matches.unmatchedClaims.length > 0 || matches.unmatchedBriefClaims.length > 0) process.exitCode = 1;
    }
  }
}

main();
