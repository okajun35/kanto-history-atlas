import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { formatRegionErrors, loadRegionRegistryFile } from "../lib/history/loadRegions";
import { buildPublicRegistry, validatePublicRegistry } from "../lib/history/publicRegistry";
import { formatLoadSeedErrors, loadSeedDataFiles } from "../lib/seed/load";
import { buildPublicScenario } from "../lib/seed/publicScenario";

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const seedDir = path.join(appRoot, "data", "seed");
const regionsPath = path.join(appRoot, "data", "regions.json");
const outputDir = path.join(appRoot, "public", "data", "scenarios");
const registryOutputPath = path.join(appRoot, "public", "data", "registry.json");

const regions = loadRegionRegistryFile(regionsPath);
if (!regions.ok) {
  console.error(`地域レジストリの検証に失敗しました。\n${formatRegionErrors(regions.errors)}`);
  process.exitCode = 1;
} else {
  const result = loadSeedDataFiles(seedDir, regions.data);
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
