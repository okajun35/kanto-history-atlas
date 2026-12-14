import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { buildPublicRegistry, validatePublicRegistry } from "../lib/history/publicRegistry";
import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { buildPublicScenario } from "../lib/seed/publicScenario";
import { terrainProfileValidationReferences } from "../lib/terrain/generatedProfiles";
import { terrainProfileOutputSchema } from "../lib/terrain/profileOutputSchema";
import { formatTerrainValidationErrors, validateTerrainDatasets, zodIssues } from "../lib/terrain/terrainDatasets";
import { validateTerrainProfiles } from "../lib/terrain/terrainProfiles";
import type { PublicTerrainProfileSummary } from "../lib/history/publicRegistry";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const regionsPath = path.join(appRoot, "data", "regions.json");
const outputDir = path.join(appRoot, "public", "data", "scenarios");
const registryOutputPath = path.join(appRoot, "public", "data", "registry.json");
const terrainDatasetsPath = path.join(appRoot, "data", "terrain", "datasets.json");
const terrainProfilesPath = path.join(appRoot, "data", "terrain", "profiles.json");
const generatedTerrainProfilesDir = path.join(appRoot, "public", "data", "terrain", "profiles");

type TerrainSummaryResult =
  | { ok: true; summaries: PublicTerrainProfileSummary[]; references: ReturnType<typeof terrainProfileValidationReferences> }
  | { ok: false; message: string };

function loadGeneratedTerrainProfileSummaries(regions: Parameters<typeof validateTerrainProfiles>[1]["regions"]): TerrainSummaryResult {
  const datasets = validateTerrainDatasets(JSON.parse(readFileSync(terrainDatasetsPath, "utf8")));
  if (!datasets.ok) {
    return { ok: false, message: `地形データセット定義の検証に失敗しました。\n${formatTerrainValidationErrors(datasets.errors)}` };
  }
  const profiles = validateTerrainProfiles(JSON.parse(readFileSync(terrainProfilesPath, "utf8")), {
    regions,
    datasets: datasets.data.datasets,
  });
  if (!profiles.ok) {
    return { ok: false, message: `地形断面定義の検証に失敗しました。\n${formatTerrainValidationErrors(profiles.errors)}` };
  }

  const summaries: PublicTerrainProfileSummary[] = [];
  for (const definition of profiles.data.profiles) {
    const outputPath = path.join(generatedTerrainProfilesDir, `${definition.slug}.json`);
    if (!existsSync(outputPath)) continue;
    const parsed = terrainProfileOutputSchema.safeParse(JSON.parse(readFileSync(outputPath, "utf8")));
    if (!parsed.success) {
      return {
        ok: false,
        message: `生成済み断面 ${definition.slug} の検証に失敗しました。\n${zodIssues(parsed.error)
          .map((issue) => `${issue.path}: ${issue.message}`)
          .join("\n")}`,
      };
    }
    if (parsed.data.slug !== definition.slug || parsed.data.region_slug !== definition.region_slug || parsed.data.mode !== definition.mode) {
      return { ok: false, message: `生成済み断面 ${definition.slug} の基本項目が定義と一致しません` };
    }
    summaries.push({
      slug: definition.slug,
      region_slug: definition.region_slug,
      mode: definition.mode,
      name: definition.name,
    });
  }
  return { ok: true, summaries, references: terrainProfileValidationReferences(profiles.data.profiles, generatedTerrainProfilesDir) };
}

const regions = loadRegionRegistryFile(regionsPath);
if (!regions.ok) {
  console.error(`地域レジストリの検証に失敗しました。\n${formatRegionErrors(regions.errors)}`);
  process.exitCode = 1;
} else {
  const terrainSummaries = loadGeneratedTerrainProfileSummaries(regions.data.regions);
  if (!terrainSummaries.ok) {
    console.error(terrainSummaries.message);
    process.exitCode = 1;
  } else {
    const result = loadSeedDataFiles(seedDir, regions.data, { terrainProfiles: terrainSummaries.references });
    if (!result.ok) {
      console.error(`シードデータの検証に失敗しました。\n${formatLoadSeedErrors(result.errors)}`);
      process.exitCode = 1;
    } else {
      const publicScenarios = result.seeds.map((seed) => ({
        slug: seed.data.scenario.slug,
        data: buildPublicScenario(seed.data),
      }));
      const registry = buildPublicRegistry(
        regions.data.regions,
        publicScenarios.map((scenario) => scenario.data),
        terrainSummaries.summaries,
      );
      const registryValidation = validatePublicRegistry(registry);
      if (!registryValidation.ok) {
        console.error(`公開レジストリの検証に失敗しました。\n${formatRegionErrors(registryValidation.errors)}`);
        process.exitCode = 1;
      } else {
        mkdirSync(outputDir, { recursive: true });
        for (const scenario of publicScenarios) {
          const outputPath = path.join(outputDir, `${scenario.slug}.json`);
          writeFileSync(outputPath, `${JSON.stringify(scenario.data, null, 2)}\n`, "utf8");
          console.log(`generated ${path.relative(appRoot, outputPath)}`);
        }
        writeFileSync(registryOutputPath, `${JSON.stringify(registryValidation.data, null, 2)}\n`, "utf8");
        console.log(`generated ${path.relative(appRoot, registryOutputPath)}`);
      }
    }
  }
}
